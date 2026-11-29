// The guarded writer (ADR-0004 steps 1-6): the only path by which the core
// changes a book. Nothing is written before the whole change set passes its
// checks; a successful write adds exactly one ledger entry (NFR-03, NFR-10).
import {
  closeSync,
  fsyncSync,
  lstatSync,
  mkdirSync,
  openSync,
  readFileSync,
  renameSync,
  rmSync,
  writeSync,
} from "node:fs";
import path from "node:path";
import type { ErrorCode, WarningCode } from "../codes.js";
import { byCodeUnit } from "../model/order.js";
import type { Errors, Problem } from "../result.js";
import { loadConfig, type Config } from "./config.js";
import { commitBook } from "./git.js";
import {
  appendEntry,
  bareSha256,
  makeEntry,
  readLedger,
  type LedgerEntry,
  type LedgerFile,
} from "./ledger.js";
import { releaseLock, takeLock } from "./lock.js";
import { pathProblems } from "./paths.js";

/** M0 profiles; M2 adds `monitor` and the design 10.4 path table. */
export type Profile = "interactive" | "readonly";

/** Book-relative POSIX path to new bytes, or null to delete (ADR-0002 rule 3: a Map). */
export type ChangeSet = Map<string, Uint8Array | null>;

export interface WriteContext {
  command: string;
  profile: Profile;
  /** The run id; always null until runs exist (CAP-024). */
  run: null;
  /** ISO-8601 UTC from the CLI, for the entry's `at`. */
  now: string;
  pid: number;
  host: string;
}

export type WriteResult =
  | { ok: true; entry: LedgerEntry; warnings: Problem<WarningCode>[] }
  | { ok: false; errors: Errors; warnings: Problem<WarningCode>[] };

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

/** Step 4: temp file in the same dir, fsync, rename. */
function writeFile(file: string, temp: string, bytes: Uint8Array): void {
  mkdirSync(path.dirname(file), { recursive: true });
  // A leftover temp file with our name: we hold the lock, so no live writer
  // owns it. `wx` still refuses to follow a symlink planted after this.
  rmSync(temp, { force: true });
  const fd = openSync(temp, "wx");
  try {
    writeSync(fd, bytes);
    fsyncSync(fd);
  } finally {
    closeSync(fd);
  }
  renameSync(temp, file);
}

/**
 * Steps 3 to 5 on a locked book: check the change set, write each file, append
 * the ledger entry, commit when `autocommit` is on. init calls this directly on
 * the book it just created.
 */
export function writeChangeSet(
  root: string,
  ctx: WriteContext,
  changes: ChangeSet,
  autocommit: boolean,
): { ok: true; entry: LedgerEntry } | { ok: false; errors: Errors } {
  const [fault, ...faults] = checkChanges(root, changes);
  if (fault !== undefined) return { ok: false, errors: [fault, ...faults] };
  const entries = readLedger(root); // a torn ledger throws here, before any write
  const files: LedgerFile[] = [];
  let temp: string | undefined;
  try {
    for (const p of [...changes.keys()].sort(byCodeUnit)) {
      const bytes = changes.get(p) ?? null;
      const file = path.join(root, p);
      if (bytes === null) {
        rmSync(file, { force: true });
        files.push({ op: "delete", path: p, sha256: null });
      } else {
        temp = path.join(
          path.dirname(file),
          `.${path.basename(file)}.${String(ctx.pid)}.capdesk-tmp`,
        );
        writeFile(file, temp, bytes);
        temp = undefined;
        files.push({ op: "write", path: p, sha256: bareSha256(bytes) });
      }
    }
  } catch (err) {
    // Best effort: drop our temp file; the rest is doctor's (ADR-0004).
    if (temp !== undefined) rmSync(temp, { force: true });
    throw err;
  }
  const entry = makeEntry(entries.at(-1), {
    at: ctx.now,
    command: ctx.command,
    profile: ctx.profile,
    run: ctx.run,
    files,
  });
  appendEntry(root, entry);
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

/** The warning for a change equal to the head: nothing is written. CAP-010 reuses it. */
export const NO_CHANGE: Problem<WarningCode> = {
  code: "NO_CHANGE",
  message: "no change; nothing was written",
};

/**
 * Steps 1 and 2 and the config, then `step` on the locked book; the lock is
 * always released.
 */
function onLockedBook<R>(
  root: string,
  ctx: WriteContext,
  step: (config: Config, warnings: Problem<WarningCode>[]) => R,
): R | { ok: false; errors: Errors; warnings: Problem<WarningCode>[] } {
  const denied = profileDenied(ctx.profile);
  if (denied) return { ok: false, errors: denied, warnings: [] };
  const locked = takeLock(root, ctx.host, ctx.pid);
  if (!locked.ok) return { ok: false, errors: locked.errors, warnings: [] };
  const { warnings } = locked;
  try {
    // CAP-009 inserts ADR-0011 step 2a (the out-of-band scan) here.
    const loaded = loadConfig(root);
    if (!loaded.ok) return { ok: false, errors: loaded.errors, warnings };
    return step(loaded.config, warnings);
  } finally {
    releaseLock(locked.lock);
  }
}

/** Steps 3 to 5 for a built change set, or the build's own refusal. */
function writeBuilt(
  root: string,
  ctx: WriteContext,
  config: Config,
  warnings: Problem<WarningCode>[],
  changes: ChangeSet | { errors: Errors },
): WriteResult {
  if (!(changes instanceof Map)) {
    return { ok: false, errors: changes.errors, warnings };
  }
  const written = writeChangeSet(root, ctx, changes, config.git.autocommit);
  return { ...written, warnings };
}

/** Applies one command's change set to the book (ADR-0004 steps 1-6). */
export function applyChanges(
  root: string,
  ctx: WriteContext,
  build: Build,
): WriteResult {
  return onLockedBook(root, ctx, (config, warnings) =>
    writeBuilt(root, ctx, config, warnings, build(config)),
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
  return onLockedBook(root, ctx, (config, warnings) => {
    const built = build(config);
    if (!(built instanceof Map) && "unchanged" in built) {
      return {
        ok: true as const,
        entry: null,
        warnings: [...warnings, built.unchanged],
      };
    }
    return writeBuilt(root, ctx, config, warnings, built);
  });
}
