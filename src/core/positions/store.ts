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

export function storeScopedVersion(
  root: string,
  ctx: WriteContext,
  change: ScopedChange,
): StoreResult {
  let stored: { id: string; file: string } | undefined;
  let missing: { missing: Partial<Record<RefField, string>> } | undefined;
  const result = applyChangesOrUnchanged(root, ctx, () => {
    const heads = readHeads(root);
    if (!heads.ok) return { errors: heads.errors };
    let head: PositionVersion | null = null;
    if (heads.positions !== null) {
      const read = readVersion(root, "positions", heads.positions, "positions");
      if (!read.ok) {
        missing = read.data;
        return { errors: read.errors };
      }
      const parsed = parseVersion(read.bytes, read.file);
      if (!parsed.ok) return { errors: [parsed.error] };
      head = parsed.version;
    }
    const built = buildScoped(head, heads.positions, change);
    if (built.kind === "refused") return { errors: [built.error] };
    // A fresh object per result: the exported NO_CHANGE stays untouched.
    if (built.kind === "unchanged") return { unchanged: { ...NO_CHANGE } };
    const { bytes, id } = serializeVersion(built.version);
    // The write cap (ADR-0006 "The write cap"): on the built bytes, before the
    // self-parse and any write, so the store never parses above the read bound.
    if (bytes.length > VERSION_FILE_MAX_BYTES) {
      return {
        errors: [
          {
            code: "VERSION_TOO_LARGE",
            message: `the new version would be larger than ${VERSION_FILE_MAX_BYTES} bytes`,
            hint: HINT_TOO_LARGE,
          },
        ],
      };
    }
    // The P4 line of the write cap: the store never writes a version its own
    // read would refuse for parse work (ADR-0001 "YAML parse work (P4)"). After
    // the byte check, so a version over both limits gets the byte message.
    if (parseWork(new TextDecoder().decode(bytes)) > PARSE_WORK_MAX) {
      return {
        errors: [
          {
            code: "VERSION_TOO_LARGE",
            message:
              "the new version would need more parse work than the read limit allows",
            hint: HINT_TOO_LARGE,
          },
        ],
      };
    }
    // A folder that cannot be listed gives no number: refuse before any write.
    const next = nextNumber(root, "positions");
    if (typeof next !== "string") return { errors: next.errors };
    const file = `positions/${next}-${id.slice(7, 23)}.yaml`;
    // Refuse what a later read would refuse, before anything is written. The
    // message is fixed: no row value, account or path (CAP-015 T8).
    if (!parseVersion(bytes, file).ok) {
      throw new TypeError(
        "storeScopedVersion: the built version does not fit position version schema 1",
      );
    }
    stored = { id, file };
    const state = stateYaml({ policy: heads.policy, positions: id });
    return new Map([
      [file, bytes],
      [STATE_YAML, new TextEncoder().encode(state)],
    ]);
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
