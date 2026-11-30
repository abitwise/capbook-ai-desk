// CAP-097: the ruled remedy hints (ADR-0011 gf-arch58, verbatim), the guarded
// test write (the CAP-007 criterion 3 command, as test/cli/cap009-qe.test.ts
// registers it) and in-process CLI runners. Fixtures are synthetic temp books.
import { DEFAULT_COMMANDS, type CommandSpec } from "../../src/cli/commands.js";
import { run, type Io } from "../../src/cli/main.js";
import { applyChanges } from "../../src/core/book/writer.js";
import { fail, succeed } from "../../src/core/result.js";
import { HOST, NOW } from "./book.js";
import type { Problem } from "./doctor.js";

/** FILE_UNTRACKED under a core-managed location adopt cannot take a new file at. */
export const T1 =
  "the core manages this location and ledger adopt cannot record a new file here: move it out of the book, then run the command again";
/** FILE_UNTRACKED under a core-managed location adopt can take a new file at (strategy.md). */
export const T2 =
  "the core manages this location: record it with capdesk ledger adopt, or move it out of the book";
/** FILE_MODIFIED at .capdesk/config.yaml (the G2 text). */
export const T3 =
  "restore it from git, or fix any fault listed for the file, then record it with capdesk ledger adopt";
/** FILE_MODIFIED at every other path, except strategy.md (T7) and .capdesk/config.yaml (T3). */
export const T4 =
  "restore it from git; ledger adopt cannot record a change to this file";
/** FILE_MODIFIED at strategy.md (CAP-105 H1). */
export const T7 =
  "make it a readable regular file and run capdesk doctor again, or restore it from git, which discards any unrecorded edit";
/** FILE_MISSING at every path. */
export const T5 = "restore it from git; ledger adopt cannot record a deletion";
/** The step 2a OUT_OF_BAND_PENDING hint. */
export const T6 =
  "run capdesk doctor and follow the hint of each listed path: record an allowed edit with capdesk ledger adopt <path>, restore a changed or deleted file from git, or move a new file out of the book; then run the command again";
/** The policy row's hint. */
export const R_POLICY =
  "restore it from git, or move it out of the book if it is new; change the policy with capdesk policy set";
/** The not-regular row's hint (ADR-0011 gf-arch64). */
export const R_NOTREGULAR =
  "restore it from git, or move it out of the book if it is new, then run the command again";
/** The OWNER_EDIT hint (unchanged). */
export const OWNER_EDIT_HINT = "record the edit with capdesk ledger adopt";

/** The texts each replaced (they must be gone from docs and src). */
export const OLD_UNTRACKED_CORE_HINT =
  "the core manages this location: record it with capdesk ledger adopt, or remove it";
export const OLD_MISSING_HINT =
  "restore it from git, or record the removal with capdesk ledger adopt";
export const OLD_WARNING_HINT =
  "run capdesk doctor; record an allowed edit with capdesk ledger adopt <path>, or restore the path from git; then run the command again";
export const OLD_POLICY_HINT =
  "restore it from git; change the policy with capdesk policy set";

export const io: Io = {
  now: new Date(NOW),
  env: {},
  cwd: "/",
  host: HOST,
  pid: process.pid,
};

export const APPROVAL = "adopt the owner's edits";

/** The CAP-007 criterion 3 test write: one new file, `w.txt`. */
const writeCommand: CommandSpec = {
  name: "test write",
  summary: "Test command that writes 1 file",
  takesAsOf: false,
  opensBook: true,
  mutates: true,
  options: {},
  positionals: { min: 0, max: 0 },
  run: (args) => {
    const result = applyChanges(
      args.book,
      {
        command: "test write",
        profile: args.profile,
        run: null,
        now: args.now,
        pid: args.pid,
        host: args.host,
      },
      () => new Map([["w.txt", new TextEncoder().encode("w\n")]]),
    );
    return result.ok
      ? succeed(
          "test write",
          args.asOf,
          { seq: result.entry.seq },
          result.warnings,
        )
      : {
          ...fail("test write", args.asOf, result.errors),
          warnings: result.warnings,
        };
  },
  text: () => "written\n",
};
const REGISTRY = [...DEFAULT_COMMANDS, writeCommand];

export interface Body {
  ok: boolean;
  data: Record<string, unknown>;
  errors: Problem[];
  warnings: Problem[];
}

export interface Ran {
  code: number;
  body: Body;
  stdout: string;
  stderr: string;
}

async function runJson(argv: string[]): Promise<Ran> {
  const r = await run([...argv, "--json"], io, REGISTRY);
  return {
    code: r.code,
    body: JSON.parse(r.stdout) as Body,
    stdout: r.stdout,
    stderr: r.stderr,
  };
}

/** `capdesk doctor --json`, in process. */
export function doctorRun(root: string): Promise<Ran> {
  return runJson(["doctor", "--book", root]);
}

/** The guarded write (`test write --json`), in process. */
export function guardedWrite(root: string): Promise<Ran> {
  return runJson(["test", "write", "--book", root]);
}

/** `ledger adopt <paths> --approval ... --json`, in process; no approval when `approve` is false. */
export function adoptRun(
  root: string,
  paths: string[],
  approve = true,
): Promise<Ran> {
  return runJson([
    "ledger",
    "adopt",
    ...paths,
    ...(approve ? ["--approval", APPROVAL] : []),
    "--book",
    root,
  ]);
}

/** A NOT_ADOPTABLE error for `file` with a row's message and hint. */
export const notAdoptable = (
  file: string,
  row: { message: string; hint: string },
) => ({ code: "NOT_ADOPTABLE", message: row.message, file, hint: row.hint });
