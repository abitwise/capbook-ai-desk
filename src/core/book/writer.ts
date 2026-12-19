// The guarded writer (ADR-0004 steps 1-6): the only path by which the core
// changes a book. Nothing is written before the whole change set passes its
// checks; a successful write adds exactly one ledger entry (NFR-03, NFR-10).
import {
  closeSync,
  fchmodSync,
  fchownSync,
  fstatSync,
  fsyncSync,
  lstatSync,
  mkdirSync,
  openSync,
  readFileSync,
  renameSync,
  rmSync,
  statSync,
  type Stats,
} from "node:fs";
import path from "node:path";
import type { ErrorCode, WarningCode } from "../codes.js";
import { byCodeUnit } from "../model/order.js";
import type { Errors, Problem } from "../result.js";
import {
  checkRunState,
  checkVerdicts,
  type ItemVerdicts,
} from "../run/gate.js";
import {
  buildApproval,
  readInstruction,
  type Approval,
  type ApprovalInput,
  type ApprovalItem,
} from "./approval.js";
import { checkAdoptPaths } from "./adopt.js";
import { replay } from "./chain.js";
import { readConfig, type Config } from "./config.js";
import { outOfBandScan } from "./doctor.js";
import { commitBook } from "./git.js";
import { INSTALL_FILE } from "./install.js";
import {
  appendEntry,
  bareSha256,
  entryLine,
  makeEntry,
  parseLedger,
  readLedger,
  type LedgerEntry,
  type LedgerFile,
} from "./ledger.js";
import { releaseLock, takeLock } from "./lock.js";
import { notABook } from "./open.js";
import { pathProblems } from "./paths.js";
import { stripFinding, type Finding } from "./scan.js";
import { writeAll } from "./write-all.js";

/** M0 profiles; M2 adds `monitor` and the design 10.4 path table. */
export type Profile = "interactive" | "readonly";

/** Book-relative POSIX path to new bytes, or null to delete (ADR-0002 rule 3: a Map). */
export type ChangeSet = Map<string, Uint8Array | null>;

export interface WriteContext {
  command: string;
  profile: Profile;
  /**
   * The run id on a write made in a run's name, otherwise null (ADR-0030
   * decision 9). The core sets it from an id that passed the run id form, except
   * on a gated apply: there it is the id from `--run` as given, and group 2
   * (checkRunState) checks it before anything uses it.
   */
  run: string | null;
  /** ISO-8601 UTC from the CLI, for the entry's `at`. */
  now: string;
  pid: number;
  host: string;
  /**
   * Present on a gated apply only (ADR-0012): the approval check (group 4) runs
   * after the config check and before the build, and the record goes into this
   * write's ledger entry. Contract with CommandSpec.gated (src/cli): a command
   * whose `gated` predicate is true passes this field, or the approval step 1
   * accepted is dropped silently (Security/NFR R-a). Each gated command's own
   * test shows its instruction reaches its ledger entry.
   */
  approval?: {
    /** The approval the CLI took from argv; undefined when none was given. */
    input: ApprovalInput | undefined;
    /** The items the change set approves; sorted by the writer. */
    items(changes: ChangeSet): ApprovalItem[];
  };
  /**
   * Group 3 (ADR-0026 gf-arch13, ADR-0014): the head check of a command that
   * binds its apply to a head (`--expect-head`). Runs under the lock, after the
   * config check and before the approval check; its errors refuse the write.
   */
  headCheck?(): Errors | undefined;
}

/** A refused write; `data` is set by the run checks only (run/gate.ts). */
export interface WriteRefusal {
  ok: false;
  errors: Errors;
  data?: Record<string, unknown>;
  warnings: Problem<WarningCode>[];
}

export type WriteResult =
  | { ok: true; entry: LedgerEntry; warnings: Problem<WarningCode>[] }
  | WriteRefusal;

/** Builds the change set from the loaded config, or refuses with its own errors. */
export type Build = (config: Config) => ChangeSet | { errors: Errors };

/** Step 1: `readonly` denies every write. The CLI book gate calls the same check. */
export function profileDenied(profile: Profile): Errors | undefined {
  if (profile !== "readonly") return undefined;
  return [
    {
      code: "PROFILE_DENIED",
      message: "the readonly profile denies every write",
      field: "profile",
      hint: "run the command without --profile readonly",
    },
  ];
}

// ADR-0006 content-addressed files: stored once, never rewritten or deleted.
const IMMUTABLE = [
  /^policy\/[0-9]{4,}-[0-9a-f]{16}\.yaml$/,
  /^positions\/[0-9]{4,}-[0-9a-f]{16}\.yaml$/,
  /^imports\/[0-9a-f]{16}\.[^/]+$/,
  /^runs\/[^/]+\/proposals\/[^/]+$/,
  /^runs\/[^/]+\/packs\/[^/]+$/,
];

function readIfExists(file: string): Uint8Array | undefined {
  try {
    return readFileSync(file);
  } catch (err) {
    if ((err as { code?: unknown }).code === "ENOENT") return undefined;
    throw err;
  }
}

function sameBytes(a: Uint8Array, b: Uint8Array): boolean {
  return Buffer.compare(a, b) === 0;
}

/** Is a directory, a file, or nothing at `file` (lstat; paths.ts refused symlinks). */
function kindAt(file: string): "dir" | "file" | undefined {
  try {
    return lstatSync(file).isDirectory() ? "dir" : "file";
  } catch (err) {
    if ((err as { code?: unknown }).code === "ENOENT") return undefined;
    throw err;
  }
}

/**
 * Step 3 conflicts that step 4 would otherwise hit part-way (re-plan F4,
 * ADR-0004 gf-arch21 item 3): a directory as target, a delete of nothing, and a
 * path whose parent is in the same change set.
 */
function conflict(
  root: string,
  changes: ChangeSet,
  p: string,
): string | undefined {
  const segments = p.split("/");
  for (let i = 1; i < segments.length; i++) {
    if (changes.has(segments.slice(0, i).join("/")))
      return "a parent path is in the same change set";
  }
  const kind = kindAt(path.join(root, p));
  if (kind === "dir") return "the target is a directory";
  if (kind === undefined && changes.get(p) === null)
    return "delete of a path that does not exist";
  return undefined;
}

/** Step 3: paths, conflicts, then immutability; every fault together, sorted by file. */
function checkChanges(root: string, changes: ChangeSet): Problem<ErrorCode>[] {
  const problems = pathProblems(root, changes.keys());
  const refused = new Set(problems.map((p) => p.file));
  for (const p of changes.keys()) {
    if (refused.has(p)) continue;
    const fault = conflict(root, changes, p);
    if (fault === undefined) continue;
    refused.add(p);
    problems.push({
      code: "PATH_REFUSED",
      message: `path refused: ${fault}`,
      file: p,
      hint: "pass each path once, as a file, and delete only a file that exists",
    });
  }
  for (const [p, bytes] of changes) {
    if (refused.has(p) || !IMMUTABLE.some((re) => re.test(p))) continue;
    const old = readIfExists(path.join(root, p));
    if (old !== undefined && (bytes === null || !sameBytes(old, bytes))) {
      problems.push({
        code: "FILE_IMMUTABLE",
        message: "a content-addressed file is never rewritten",
        file: p,
        hint: "store a correction as a new version",
      });
    }
  }
  return problems.sort((a, b) => byCodeUnit(a.file ?? "", b.file ?? ""));
}

/**
 * Step 4: temp file in the same dir, fsync, rename; null deletes the file. With
 * `keepMode` a file that is present keeps its permissions.
 */
function writeFile(
  root: string,
  p: string,
  bytes: Uint8Array | null,
  pid: number,
  keepMode = false,
): void {
  const file = path.join(root, p);
  if (bytes === null) {
    rmSync(file, { force: true });
    return;
  }
  const temp = path.join(
    path.dirname(file),
    `.${path.basename(file)}.${String(pid)}.capdesk-tmp`,
  );
  try {
    const old = keepMode
      ? statSync(file, { throwIfNoEntry: false })
      : undefined;
    replaceFile(file, temp, bytes, old);
  } catch (err) {
    // Best effort: drop our temp file; the rest is doctor's (ADR-0004).
    rmSync(temp, { force: true });
    throw err;
  }
}

/**
 * Gives the temp file the permissions of `old`, and its group, since the group
 * bits speak of that group. When the group cannot be given, they are dropped.
 * Set-user-ID, set-group-ID and sticky bits are never copied: the new file can
 * belong to another user than the old one did.
 */
function copyMode(fd: number, old: Stats): void {
  let mode = old.mode & 0o777;
  if (fstatSync(fd).gid !== old.gid) {
    try {
      fchownSync(fd, -1, old.gid);
    } catch {
      mode &= ~0o070;
    }
  }
  fchmodSync(fd, mode);
}

function replaceFile(
  file: string,
  temp: string,
  bytes: Uint8Array,
  old: Stats | undefined,
): void {
  mkdirSync(path.dirname(file), { recursive: true });
  // A leftover temp file with our name: we hold the lock, so no live writer
  // owns it. `wx` still refuses to follow a symlink planted after this.
  rmSync(temp, { force: true });
  // Private from the start when it replaces a file that may be private.
  const fd = openSync(temp, "wx", old === undefined ? 0o666 : 0o600);
  try {
    if (old !== undefined) copyMode(fd, old);
    writeAll(fd, bytes);
    fsyncSync(fd);
  } finally {
    closeSync(fd);
  }
  renameSync(temp, file);
}

/** True when the ledger read accepts the entry's own line. */
function readsBack(line: string): boolean {
  try {
    return parseLedger(line).length === 1;
  } catch {
    return false;
  }
}

/**
 * Steps 3 to 5 on a locked book: check the change set, write each file, append
 * the ledger entry, commit when `autocommit` is on. The entry's line is built
 * once and read back before step 4, and those exact bytes are appended, so the
 * core never writes a line its own read refuses (ADR-0001 "YAML strings", M4). init is its only direct caller; every other
 * writer goes through applyChanges or applyChangesOrUnchanged.
 */
export function writeChangeSet(
  root: string,
  ctx: WriteContext,
  changes: ChangeSet,
  autocommit: boolean,
  approval?: Approval,
): { ok: true; entry: LedgerEntry } | { ok: false; errors: Errors } {
  const [fault, ...faults] = checkChanges(root, changes);
  if (fault !== undefined) return { ok: false, errors: [fault, ...faults] };
  const entries = readLedger(root); // a torn ledger throws here, before any write
  const order = [...changes.keys()].sort(byCodeUnit);
  const files: LedgerFile[] = order.map((p) => {
    const bytes = changes.get(p) ?? null;
    return bytes === null
      ? { op: "delete", path: p, sha256: null }
      : { op: "write", path: p, sha256: bareSha256(bytes) };
  });
  const entry = makeEntry(entries.at(-1), {
    at: ctx.now,
    command: ctx.command,
    profile: ctx.profile,
    run: ctx.run,
    files,
    ...(approval === undefined ? {} : { approval }),
  });
  const line = entryLine(entry); // built once: read back here, appended below
  if (!readsBack(line)) {
    throw new TypeError(
      "writeChangeSet: the ledger entry would not read back; nothing was written",
    );
  }
  // CAP-060 N2: the IMMUTABLE paths (the versions) first, then the rest, so a
  // fault never leaves a pointer naming a version that was not written. The
  // entry's `files` keep code-unit order.
  const immutable = (p: string) => IMMUTABLE.some((re) => re.test(p));
  const writes = [
    ...order.filter(immutable),
    ...order.filter((p) => !immutable(p)),
  ];
  for (const p of writes) {
    writeFile(root, p, changes.get(p) ?? null, ctx.pid);
  }
  appendEntry(root, entry, line);
  if (autocommit) {
    const committed = commitBook(root, ctx.command, [...entries, entry]);
    if (!committed.ok) return committed;
  }
  return { ok: true, entry };
}

/** Like Build, or the change equals what the book holds (ADR-0026 gf-arch22 item 4). */
export type BuildOrUnchanged = (
  config: Config,
) => ChangeSet | { errors: Errors } | { unchanged: Problem<WarningCode> };

/** The one warning of a write refused at step 2a (ADR-0011 gf-arch52 Q1). */
export const OUT_OF_BAND_PENDING: Problem<WarningCode> = {
  code: "OUT_OF_BAND_PENDING",
  message: "nothing was written: changes made outside capdesk are pending",
  hint: "run capdesk doctor and follow the hint of each listed path: record an allowed edit with capdesk ledger adopt <path>, restore a changed or deleted file from git, or move a new file out of the book; then run the command again",
};

/** The warning for a change equal to the head: nothing is written. CAP-010 reuses it. */
export const NO_CHANGE: Problem<WarningCode> = {
  code: "NO_CHANGE",
  message: "no change; nothing was written",
};

/**
 * The book check (NOT_A_BOOK, ADR-0026 gf-arch8) and the profile check, then
 * steps 1 and 2, the config, the run state and the approval check, then `step` on
 * the locked book; the lock is always released. The book check is first, so a root
 * that is not a book (a linked `.capdesk` or ledger) is refused before the profile
 * check and before any lock, ledger or config is touched (NFR-14).
 */
function onLockedBook<R>(
  root: string,
  ctx: WriteContext,
  step: (locked: Locked) => R,
): R | WriteRefusal {
  return onLocked(root, ctx, "write", step);
}

/** What a locked step gets: the checked config and approval, and the scan. */
interface Locked {
  config: Config;
  warnings: Problem<WarningCode>[];
  /** The checked instruction; undefined when `ctx.approval` is absent. */
  instruction: string | undefined;
  /** A gated write in a run: the run's item verdicts, for group 6. Otherwise null. */
  verdicts: ItemVerdicts | null;
  /** The step 2a scan's findings (adopt and install modes: every finding, chain intact). */
  findings: Finding[];
  /** The bytes the config check read and validated. */
  configBytes: Uint8Array;
  /** Adopt and install modes: each ledgered path's bare-hex sha256, from the intact chain. */
  recorded: Map<string, string>;
}

/**
 * onLockedBook's body. "write" refuses on any blocking finding at step 2a.
 * "adopt" (ADR-0011 gf-arch52 Q3, ADR-0026 order) skips that refusal, refuses
 * on CHAIN_BROKEN alone with no OUT_OF_BAND_PENDING, always runs the approval
 * check (adopt is always gated), and hands the step every finding. "install"
 * (`adapter generate`, the ADR-0011 exemption) refuses on CHAIN_BROKEN alone in
 * the same form (D-041-1): it commits the ledger, and a changed ledger in HEAD
 * would leave rule f nothing to compare with.
 */
function onLocked<R>(
  root: string,
  ctx: WriteContext,
  mode: "write" | "adopt" | "install",
  step: (locked: Locked) => R,
): R | WriteRefusal {
  const notBook = notABook(root);
  if (notBook) return { ok: false, errors: notBook, warnings: [] };
  const denied = profileDenied(ctx.profile);
  if (denied) return { ok: false, errors: denied, warnings: [] };
  const locked = takeLock(root, ctx.host, ctx.pid);
  if (!locked.ok) return { ok: false, errors: locked.errors, warnings: [] };
  const { warnings } = locked;
  try {
    // Step 2a (ADR-0011 gf-arch24, gf-arch52 Q1): the doctor scan. Any blocking
    // finding refuses a "write", in doctor's order with no cap; a git failure
    // never refuses (rule f is skipped).
    const { findings, chain } = outOfBandScan(root);
    const [pending, ...more] = findings
      .filter((f) =>
        mode === "write" ? f.blocking : f.code === "CHAIN_BROKEN",
      )
      .map(stripFinding);
    if (pending !== undefined) {
      return {
        ok: false,
        errors: [pending, ...more],
        warnings:
          mode === "write" ? [...warnings, OUT_OF_BAND_PENDING] : warnings,
      };
    }
    const read = readConfig(root);
    if (!read.result.ok) {
      return { ok: false, errors: read.result.errors, warnings };
    }
    // Group 2 (ADR-0021 decision 5): the run state of a gated write. Adopt mode is
    // gated too, and the mode test is what exempts it (ADR-0024 decision 4).
    let verdicts: ItemVerdicts | null = null;
    if (mode === "write" && ctx.approval !== undefined) {
      const state = checkRunState(root, ctx.run);
      if (!state.ok) return { ...state, warnings };
      ({ verdicts } = state);
    }
    // Group 3: the head check, before the approval (HEAD_MOVED beats APPROVAL_REQUIRED).
    const moved = ctx.headCheck?.();
    if (moved !== undefined) return { ok: false, errors: moved, warnings };
    // Group 4 (ADR-0026 gf-arch13): the approval check, before the build. It
    // sits here so every writer on this path runs it (Security/NFR M1).
    let instruction: string | undefined;
    if (ctx.approval !== undefined || mode === "adopt") {
      const checked = readInstruction(ctx.approval?.input);
      if (!checked.ok) return { ok: false, errors: [checked.error], warnings };
      instruction = checked.instruction;
    }
    return step({
      config: read.result.config,
      warnings,
      instruction,
      verdicts,
      findings,
      configBytes: read.bytes ?? new Uint8Array(),
      recorded:
        mode === "write" ? new Map<string, string>() : recordedHashes(chain),
    });
  } finally {
    releaseLock(locked.lock);
  }
}

/** Each written path's bare-hex sha256 in the replayed chain; empty when it is broken. */
function recordedHashes(
  chain: { entries: LedgerEntry[] } | null,
): Map<string, string> {
  const hashes = new Map<string, string>();
  for (const [p, s] of chain === null ? [] : replay(chain.entries)) {
    if (s.op === "write" && s.sha256 !== null) hashes.set(p, s.sha256);
  }
  return hashes;
}

/**
 * Steps 3 to 5 for a built change set, or the build's own refusal. Group 6, the
 * verdict check, sits here because it needs the items the change set gives.
 */
function writeBuilt(
  root: string,
  ctx: WriteContext,
  { config, warnings, instruction, verdicts }: Locked,
  changes: ChangeSet | { errors: Errors },
): WriteResult {
  if (!(changes instanceof Map)) {
    return { ok: false, errors: changes.errors, warnings };
  }
  const approval =
    ctx.approval === undefined || instruction === undefined
      ? undefined
      : buildApproval(
          instruction,
          ctx.approval.items(changes),
          config.approval_mode,
        );
  if (approval !== undefined && verdicts !== null) {
    const refused = checkVerdicts(ctx.run, verdicts, approval.items);
    if (refused !== undefined) {
      // The change set's own faults are group 5, so they come first.
      const [fault, ...faults] = checkChanges(root, changes);
      return fault === undefined
        ? { ok: false, ...refused, warnings }
        : { ok: false, errors: [fault, ...faults], warnings };
    }
  }
  const written = writeChangeSet(
    root,
    ctx,
    changes,
    config.git.autocommit,
    approval,
  );
  return { ...written, warnings };
}

/** Applies one command's change set to the book (ADR-0004 steps 1-6). */
export function applyChanges(
  root: string,
  ctx: WriteContext,
  build: Build,
): WriteResult {
  return onLockedBook(root, ctx, (locked) =>
    writeBuilt(root, ctx, locked, build(locked.config)),
  );
}

/**
 * applyChanges for a build that may find nothing to change. On `unchanged` it
 * writes no file and no ledger entry, makes no git call, and returns the warning
 * after the lock's warnings (ADR-0026 gf-arch22 item 4).
 */
export function applyChangesOrUnchanged(
  root: string,
  ctx: WriteContext,
  build: BuildOrUnchanged,
): WriteResult | { ok: true; entry: null; warnings: Problem<WarningCode>[] } {
  return onLockedBook(root, ctx, (locked) => {
    const built = build(locked.config);
    if (!(built instanceof Map) && "unchanged" in built) {
      return {
        ok: true as const,
        entry: null,
        warnings: [...locked.warnings, built.unchanged],
      };
    }
    return writeBuilt(root, ctx, locked, built);
  });
}

/**
 * `ledger adopt` (ADR-0011 gf-arch52 Q3): onLockedBook in adopt mode, then the
 * path check, then steps 3 to 5 with exactly the bytes the check read and
 * validated, and one adopt item per path from those bytes (ADR-0012). The
 * caller's approval items are not used. `limits.maxBytes` (the prices read
 * bound) is for tests only.
 */
export function adoptPaths(
  root: string,
  ctx: WriteContext,
  paths: readonly string[],
  limits: { maxBytes?: number } = {},
): WriteResult {
  return onLocked(root, ctx, "adopt", (locked) => {
    const checked = checkAdoptPaths(
      root,
      paths,
      locked.findings,
      locked.configBytes,
      {
        recorded: locked.recorded,
        ...(limits.maxBytes === undefined ? {} : { maxBytes: limits.maxBytes }),
      },
    );
    if (!checked.ok) {
      return { ok: false, errors: checked.errors, warnings: locked.warnings };
    }
    return writeBuilt(
      root,
      {
        ...ctx,
        approval: { input: ctx.approval?.input, items: () => checked.items },
      },
      locked,
      checked.changes,
    );
  });
}

/** What `adapter generate` writes: the install record, and the files it lists. */
export interface Install {
  /** The bytes of `.capdesk/install.json`, the one ledgered path. */
  record: Uint8Array;
  /** The adapter files, not ledgered; null removes one. Already checked. */
  files: ChangeSet;
  /** The present paths of `files` to remove before the record is written. */
  clear: string[];
}

/**
 * `adapter generate` (ADR-0036 decision 5): onLocked in install mode, then the
 * build, which makes every check (pathProblems included) against the ledger's
 * recorded hashes. `install: null` means nothing differs, so nothing is written.
 * The order: the clear (each file to be removed or rewritten, but never a marker
 * file), the record with its ledger entry, the adapter files, the commit. So after
 * a crash at any point each path but a marker file is absent or holds the bytes
 * the record lists, and the next run finishes the work.
 */
export function applyInstall(
  root: string,
  ctx: WriteContext,
  build: (recorded: ReadonlyMap<string, string>) => {
    warnings: Problem<WarningCode>[];
  } & ({ install: Install | null } | { errors: Errors }),
):
  | { ok: true; warnings: Problem<WarningCode>[] }
  | { ok: false; errors: Errors; warnings: Problem<WarningCode>[] } {
  return onLocked(root, ctx, "install", (locked) => {
    const built = build(locked.recorded);
    const warnings = [...locked.warnings, ...built.warnings];
    if ("errors" in built) return { ok: false, errors: built.errors, warnings };
    const { install } = built;
    if (install === null) return { ok: true, warnings };
    for (const p of [...install.clear].sort(byCodeUnit)) {
      writeFile(root, p, null, ctx.pid);
    }
    const record = new Map([[INSTALL_FILE, install.record]]);
    const written = writeChangeSet(root, ctx, record, false);
    if (!written.ok) return { ...written, warnings };
    for (const p of [...install.files.keys()].sort(byCodeUnit)) {
      const bytes = install.files.get(p) ?? null;
      // Only a marker file can still be present here: the owner's, mode kept.
      if (bytes !== null) writeFile(root, p, bytes, ctx.pid, true);
    }
    if (locked.config.git.autocommit) {
      const committed = commitBook(root, ctx.command, readLedger(root));
      if (!committed.ok) return { ...committed, warnings };
    }
    return { ok: true, warnings };
  });
}
