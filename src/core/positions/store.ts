// Stores a position version built from the head and a change scoped to one
// account (ADR-0006, ADR-0014; CAP-015 T6). The head is read under the writer
// lock; the version file and `.capdesk/state.yaml` go through the guarded writer
// as one change set: one ledger entry and, under autocommit, one commit. A change
// equal to the head writes nothing and warns NO_CHANGE (ADR-0026 gf-arch22 item 4).
import type { WarningCode } from "../codes.js";
import { VERSION_FILE_MAX_BYTES } from "../book/read.js";
import {
  nextNumber,
  readHeads,
  readVersion,
  STATE_YAML,
  stateYaml,
  type RefField,
} from "../book/versions.js";
import {
  applyChangesOrUnchanged,
  NO_CHANGE,
  type ChangeSet,
  type WriteContext,
} from "../book/writer.js";
import { PARSE_WORK_MAX, parseWork } from "../model/yaml.js";
import type { Errors, Problem } from "../result.js";
import {
  buildScoped,
  parseVersion,
  serializeVersion,
  type PositionVersion,
  type ScopedChange,
} from "./version.js";

const HINT_TOO_LARGE = `a version holds every account's rows, or the whole policy; the limit is ${VERSION_FILE_MAX_BYTES} bytes (16 MiB)`;

export type StoreResult =
  /** `id` and `file` are absent when nothing changed (warning NO_CHANGE). */
  | {
      ok: true;
      id?: string;
      file?: string;
      warnings: Problem<WarningCode>[];
    }
  | {
      ok: false;
      errors: Errors;
      warnings: Problem<WarningCode>[];
      /** Present on FILE_MISSING for the head (Tech Lead plan). */
      data?: { missing: Partial<Record<RefField, string>> };
    };

/** What planScoped found: a refusal, nothing to change, or the change set to write. */
export type ScopedPlan =
  | {
      kind: "refused";
      errors: Errors;
      /** Present on FILE_MISSING for the head (Tech Lead plan). */
      missing?: { missing: Partial<Record<RefField, string>> };
    }
  | { kind: "unchanged"; head: PositionVersion | null; headId: string | null }
  | {
      kind: "write";
      head: PositionVersion | null;
      headId: string | null;
      version: PositionVersion;
      id: string;
      file: string;
      changes: ChangeSet;
    };

/**
 * The read and build of a scoped version, without the writer (CAP-017 T3): the
 * head read, buildScoped, the write cap, nextNumber and the self-parse, in that
 * order. storeScopedVersion runs it under the lock; the import dry run runs it
 * with no lock. It returns the head and the built version for the dry run's diff.
 */
export function planScoped(root: string, change: ScopedChange): ScopedPlan {
  const refused = (errors: Errors): ScopedPlan => ({ kind: "refused", errors });
  const heads = readHeads(root);
  if (!heads.ok) return refused(heads.errors);
  let head: PositionVersion | null = null;
  if (heads.positions !== null) {
    const read = readVersion(root, "positions", heads.positions, "positions");
    if (!read.ok) {
      return read.data === undefined
        ? refused(read.errors)
        : { kind: "refused", errors: read.errors, missing: read.data };
    }
    const parsed = parseVersion(read.bytes, read.file);
    if (!parsed.ok) return refused([parsed.error]);
    head = parsed.version;
  }
  const built = buildScoped(head, heads.positions, change);
  if (built.kind === "refused") return refused([built.error]);
  if (built.kind === "unchanged") {
    return { kind: "unchanged", head, headId: heads.positions };
  }
  const { bytes, id } = serializeVersion(built.version);
  // The write cap (ADR-0006 "The write cap"): on the built bytes, before the
  // self-parse and any write, so the store never parses above the read bound.
  if (bytes.length > VERSION_FILE_MAX_BYTES) {
    return refused([
      {
        code: "VERSION_TOO_LARGE",
        message: `the new version would be larger than ${VERSION_FILE_MAX_BYTES} bytes`,
        hint: HINT_TOO_LARGE,
      },
    ]);
  }
  // The P4 line of the write cap: the store never writes a version its own
  // read would refuse for parse work (ADR-0001 "YAML parse work (P4)"). After
  // the byte check, so a version over both limits gets the byte message.
  if (parseWork(new TextDecoder().decode(bytes)) > PARSE_WORK_MAX) {
    return refused([
      {
        code: "VERSION_TOO_LARGE",
        message:
          "the new version would need more parse work than the read limit allows",
        hint: HINT_TOO_LARGE,
      },
    ]);
  }
  // A folder that cannot be listed gives no number: refuse before any write.
  const next = nextNumber(root, "positions");
  if (typeof next !== "string") return refused(next.errors);
  const file = `positions/${next}-${id.slice(7, 23)}.yaml`;
  // Refuse what a later read would refuse, before anything is written. The
  // message is fixed: no row value, account or path (CAP-015 T8).
  if (!parseVersion(bytes, file).ok) {
    throw new TypeError(
      "storeScopedVersion: the built version does not fit position version schema 1",
    );
  }
  const state = stateYaml({ policy: heads.policy, positions: id });
  return {
    kind: "write",
    head,
    headId: heads.positions,
    version: built.version,
    id,
    file,
    changes: new Map([
      [file, bytes],
      [STATE_YAML, new TextEncoder().encode(state)],
    ]),
  };
}

export function storeScopedVersion(
  root: string,
  ctx: WriteContext,
  change: ScopedChange,
): StoreResult {
  let stored: { id: string; file: string } | undefined;
  let missing: { missing: Partial<Record<RefField, string>> } | undefined;
  const result = applyChangesOrUnchanged(root, ctx, () => {
    const plan = planScoped(root, change);
    if (plan.kind === "refused") {
      missing = plan.missing;
      return { errors: plan.errors };
    }
    // A fresh object per result: the exported NO_CHANGE stays untouched.
    if (plan.kind === "unchanged") return { unchanged: { ...NO_CHANGE } };
    stored = { id: plan.id, file: plan.file };
    return plan.changes;
  });
  if (!result.ok) {
    return missing === undefined
      ? { ok: false, errors: result.errors, warnings: result.warnings }
      : {
          ok: false,
          errors: result.errors,
          warnings: result.warnings,
          data: missing,
        };
  }
  if (result.entry === null || stored === undefined) {
    return { ok: true, warnings: result.warnings };
  }
  return { ok: true, ...stored, warnings: result.warnings };
}
