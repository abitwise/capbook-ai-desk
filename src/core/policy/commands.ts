// `policy validate`, `policy show` and `policy set` as library functions returning
// the CLI result (CAP-010 T4, ADR-0007 parity). The head is read only from
// `.capdesk/state.yaml` and the version only through readVersion (ADR-0006
// gf-arch22 item 4); `policy.yaml` is never read. `policy set` builds its change
// set under the writer lock: group 4 (the approval) runs in the writer before the
// build, then the check, the heads, the version, the write cap, the self-read, the
// same-id16 lookup and NO_CHANGE last (ADR-0026 gf-arch22 item 4, gf-arch25,
// gf-arch39).
import type { ApprovalInput } from "../book/approval.js";
import { readInputFile } from "../book/input-file.js";
import { bareSha256 } from "../book/ledger.js";
import { VERSION_FILE_MAX_BYTES } from "../book/read.js";
import {
  nextNumber,
  readHeads,
  readVersion,
  STATE_YAML,
  stateYaml,
} from "../book/versions.js";
import {
  applyChangesOrUnchanged,
  NO_CHANGE,
  type ChangeSet,
  type WriteContext,
} from "../book/writer.js";
import type { WarningCode } from "../codes.js";
import { PARSE_WORK_MAX, parseWork } from "../model/yaml.js";
import {
  fail,
  succeed,
  type CliResult,
  type Errors,
  type Problem,
} from "../result.js";
import { builtBytes, dryRun } from "../run/proposals.js";
import {
  checkPolicyFile,
  checkRules,
  excessWarnings,
  type CheckFailure,
  type Draft,
  type InputPath,
} from "./check.js";
import { policyVersion, readStoredPolicy, type Policy } from "./schema.js";

/** The failure data of the capped policy check (ADR-0007 gf-arch18, gf-arch25 C4). */
function checkData(f: CheckFailure): Record<string, unknown> {
  return f.sleevesInUse.length === 0
    ? { errors_total: f.total }
    : { errors_total: f.total, sleeves_in_use: f.sleevesInUse };
}

type Head =
  | { ok: true; id: string; file: string; policy: Policy }
  | { ok: false; errors: Errors; data: Record<string, unknown> };

/** The head check, the version read and R1 (`policy show`, `policy validate` without a file). */
function readHead(root: string): Head {
  const heads = readHeads(root);
  if (!heads.ok) return { ok: false, errors: heads.errors, data: {} };
  if (heads.policy === null) {
    return {
      ok: false,
      errors: [
        {
          code: "POLICY_HEAD_NONE",
          message: "the book has no policy head",
          hint: "set a policy with capdesk policy set <file> --approval <text>",
        },
      ],
      data: {},
    };
  }
  const read = readVersion(root, "policy", heads.policy, "policy");
  if (!read.ok)
    return { ok: false, errors: read.errors, data: read.data ?? {} };
  const stored = readStoredPolicy(read.bytes, read.file);
  if (!stored.ok) return { ok: false, errors: [stored.error], data: {} };
  // NFR-15: the bytes are not kept; only the parsed policy leaves here.
  return { ok: true, id: read.id, file: read.file, policy: stored.policy };
}

/**
 * `policy validate [<file>] [--instruments <draft>]`: the named file (no head
 * read), or the head version; with a draft, against the master merged with it
 * (ADR-0009, CAP-011).
 */
export function validatePolicy(
  root: string,
  asOf: string,
  input?: InputPath,
  instruments?: InputPath,
): CliResult {
  const command = "policy validate";
  if (input !== undefined) {
    const checked = checkPolicyFile(
      root,
      input.given,
      input.absPath,
      instruments,
    );
    if (!checked.ok)
      return fail(command, asOf, checked.errors, checkData(checked));
    return succeed(
      command,
      asOf,
      { defaults_applied: checked.defaultsApplied },
      checked.warnings,
    );
  }
  const head = readHead(root);
  if (!head.ok) return fail(command, asOf, head.errors, head.data);
  let draft: Draft | undefined;
  if (instruments !== undefined) {
    // The head read takes S1's place (gf-arch25 item 8); the draft is read next.
    const read = readInputFile(instruments.absPath, instruments.given);
    if (!read.ok) {
      return fail(command, asOf, [read.error], { errors_total: 1 });
    }
    draft = { given: instruments.given, bytes: read.bytes };
  }
  const refused = checkRules(root, head.policy, head.file, draft);
  if (refused !== undefined) {
    return fail(command, asOf, refused.errors, checkData(refused));
  }
  return succeed(
    command,
    asOf,
    { defaults_applied: [] },
    excessWarnings(head.policy, head.file),
  );
}

/** `policy show`: the head version, re-serialised (A2), never `policy.yaml`. */
export function showPolicy(root: string, asOf: string): CliResult {
  const head = readHead(root);
  if (!head.ok) return fail("policy show", asOf, head.errors, head.data);
  return succeed("policy show", asOf, {
    head: head.id,
    file: head.file,
    policy: policyVersion(head.policy).text,
  });
}

/** `warnings` are the check's (EXCESS_LABELS_UNAVAILABLE, criterion 26). */
type Plan =
  | { kind: "refused"; errors: Errors; data: Record<string, unknown> }
  | {
      kind: "unchanged";
      id: string;
      file: string;
      text: string;
      warnings: Problem<WarningCode>[];
    }
  | {
      kind: "write";
      id: string;
      file: string;
      text: string;
      changes: ChangeSet;
      warnings: Problem<WarningCode>[];
    };

/** VERSION_TOO_LARGE: no file, line, field or data (ADR-0026 gf-arch39, gf-arch50). */
function tooLarge(message: string): Plan {
  return {
    kind: "refused",
    errors: [
      {
        code: "VERSION_TOO_LARGE",
        message,
        hint: `a version holds every account's rows, or the whole policy; the limit is ${VERSION_FILE_MAX_BYTES} bytes (16 MiB)`,
      },
    ],
    data: {},
  };
}

/** Group 5 of `policy set`, shared by the apply (under the lock) and the dry run. */
function plan(
  root: string,
  given: string,
  absPath: string,
  maxVersionBytes: number,
  parseWorkBudget: number,
  instruments?: InputPath,
): Plan {
  const checked = checkPolicyFile(root, given, absPath, instruments);
  if (!checked.ok) {
    return {
      kind: "refused",
      errors: checked.errors,
      data: checkData(checked),
    };
  }
  const heads = readHeads(root);
  if (!heads.ok) return { kind: "refused", errors: heads.errors, data: {} };
  const { bytes, id, text } = policyVersion(checked.policy);
  // The write cap (ADR-0006, ADR-0026 gf-arch39): on the built bytes, before the
  // self-parse, the lookup and NO_CHANGE. The message names the real constant.
  if (bytes.length > maxVersionBytes) {
    return tooLarge(
      `the new version would be larger than ${VERSION_FILE_MAX_BYTES} bytes`,
    );
  }
  // P4 (ADR-0006, ADR-0026 gf-arch50): the core never stores a version its read
  // would refuse for parse work. After the byte check, so a version over both
  // limits gets the byte message; before the self-parse, the lookup and NO_CHANGE.
  if (parseWork(text, parseWorkBudget) > parseWorkBudget) {
    return tooLarge(
      "the new version would need more parse work than the read limit allows",
    );
  }
  // The core never writes what its own read refuses: the built bytes must read
  // back as schema 1 and rebuild themselves. Fixed text (store.ts precedent).
  const self = readStoredPolicy(bytes, "policy");
  if (!self.ok || policyVersion(self.policy).text !== text) {
    throw new TypeError(
      "setPolicy: the built version does not read back as policy schema 1",
    );
  }
  const stored = readVersion(root, "policy", id, "policy");
  if (!stored.ok && stored.errors[0].code !== "FILE_MISSING") {
    // A candidate with this id16 is not intact (ADR-0006 gf-arch42, item 2).
    return { kind: "refused", errors: stored.errors, data: {} };
  }
  let file: string;
  if (stored.ok) {
    file = stored.file;
  } else {
    // CAP-082 (S80-1): a policy/ that cannot be listed refuses; nothing is written.
    const next = nextNumber(root, "policy");
    if (typeof next !== "string") {
      return { kind: "refused", errors: next.errors, data: {} };
    }
    file = `policy/${next}-${id.slice(7, 23)}.yaml`;
  }
  const { warnings } = checked;
  if (heads.policy === id)
    return { kind: "unchanged", id, file, text, warnings };
  const changes: ChangeSet = new Map([
    ["policy.yaml", bytes],
    [
      STATE_YAML,
      new TextEncoder().encode(
        stateYaml({ policy: id, positions: heads.positions }),
      ),
    ],
  ]);
  // A stored id moves the head back: no second file (ADR-0006 gf-arch22 item 2).
  if (!stored.ok) changes.set(file, bytes);
  return { kind: "write", id, file, text, changes, warnings };
}

/**
 * `policy set <file>`. The dry run builds and checks with no lock and no writer;
 * with `run` it records its proposal in that run, a write (CAP-050).
 * The apply passes the approval to the writer on every call, also when none was
 * given, so the writer refuses with APPROVAL_REQUIRED (Security/NFR R-a).
 */
export function setPolicy(
  root: string,
  asOf: string,
  ctx: Omit<WriteContext, "approval">,
  approval: ApprovalInput | undefined,
  given: string,
  absPath: string,
  /**
   * `maxVersionBytes` and `parseWorkBudget` are for tests only; their defaults are
   * the read bound (criterion 23) and PARSE_WORK_MAX (P4), both imported.
   * `instruments` is the `--instruments <draft>` of the dry run (ADR-0021), and
   * `run` its `--run <id>` as given.
   */
  opts: {
    dryRun: boolean;
    maxVersionBytes?: number;
    parseWorkBudget?: number;
    instruments?: InputPath;
    run?: string;
  },
): CliResult {
  const command = "policy set";
  const max = opts.maxVersionBytes ?? VERSION_FILE_MAX_BYTES;
  const budget = opts.parseWorkBudget ?? PARSE_WORK_MAX;
  if (opts.instruments !== undefined && !opts.dryRun) {
    // ADR-0021 decision 1: the draft is checked, never set, by policy set.
    return fail(command, asOf, [
      {
        code: "FLAG_NOT_APPLICABLE",
        message: "--instruments applies only to policy set --dry-run",
        field: "instruments",
        hint: "check the pair with --dry-run, or set the policy without --instruments",
      },
    ]);
  }
  if (opts.dryRun) {
    const r = dryRun(
      root,
      ctx,
      opts.run,
      () => plan(root, given, absPath, max, budget, opts.instruments),
      // Not p.file: a version already stored moves the head back and has no such key.
      (p) =>
        p.kind === "write"
          ? [{ kind: "policy", bytes: builtBytes(p.changes, "policy.yaml") }]
          : [],
    );
    if (!r.ok) {
      return { ...fail(command, asOf, r.errors, r.data), warnings: r.warnings };
    }
    const p = r.plan;
    return succeed(
      command,
      asOf,
      { id: p.id, file: p.file, version: p.text, ...r.data },
      // The writer's, the check's, then NO_CHANGE last (as on the apply).
      [
        ...r.warnings,
        ...p.warnings,
        ...(p.kind === "unchanged" ? [{ ...NO_CHANGE }] : []),
      ],
    );
  }
  let last: Plan | undefined;
  const result = applyChangesOrUnchanged(
    root,
    {
      ...ctx,
      approval: {
        input: approval,
        // One item, from the change set the writer stores (ADR-0012).
        items: (changes) => [
          {
            kind: "policy",
            id: `sha256:${bareSha256(changes.get("policy.yaml") ?? new Uint8Array())}`,
          },
        ],
      },
    },
    () => {
      last = plan(root, given, absPath, max, budget);
      if (last.kind === "refused") return { errors: last.errors };
      // A fresh object per result: the exported NO_CHANGE stays untouched.
      if (last.kind === "unchanged") return { unchanged: { ...NO_CHANGE } };
      return last.changes;
    },
  );
  if (!result.ok) {
    // The plan's own data, or the writer's: the run and items of a run check.
    const data = last?.kind === "refused" ? last.data : result.data;
    return {
      ...fail(command, asOf, result.errors, data),
      warnings: result.warnings,
    };
  }
  if (last === undefined || last.kind === "refused") {
    throw new TypeError("setPolicy: the writer succeeded without a plan");
  }
  // The writer's warnings (LOCK_BROKEN), then the check's, then NO_CHANGE last
  // (criterion 26): the writer ends its list with NO_CHANGE, so it moves last.
  const warnings: Problem<WarningCode>[] = [
    ...result.warnings.filter((w) => w.code !== "NO_CHANGE"),
    ...last.warnings,
    ...(last.kind === "unchanged" ? [{ ...NO_CHANGE }] : []),
  ];
  return succeed(command, asOf, { id: last.id, file: last.file }, warnings);
}
