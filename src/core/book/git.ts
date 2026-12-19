// Git auto-commit (ADR-0004 step 5). git runs through execFileSync (node:util is
// banned in src/core). Every call passes --literal-pathspecs, so a file named
// `a*` or `:(glob)x` matches only itself, and an explicit --git-dir and
// --work-tree, so an inherited GIT_DIR or GIT_WORK_TREE cannot redirect it.
// Hooks and signing are the owner's and are never bypassed. Git output is
// untrusted text and is never echoed.
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { lstatSync } from "node:fs";
import path from "node:path";
import { byCodeUnit } from "../model/order.js";
import type { Errors } from "../result.js";
import { replay, type ReplayedState } from "./chain.js";
import { bareSha256, type LedgerEntry } from "./ledger.js";
import { LEDGER_FILE } from "./paths.js";

const FALLBACK_IDENTITY = {
  "user.name": "capdesk",
  "user.email": "capdesk@localhost.invalid",
} as const;

export const GIT_FAILED: Errors = [
  {
    code: "GIT_FAILED",
    message: "git could not commit the change",
    hint: "files and ledger are consistent; the next successful write commits them",
  },
];

/**
 * The commit succeeded, but HEAD does not hold the ledgered state of every
 * scope path, or a check read failed (ADR-0004 gf-arch67 item 4).
 */
export const GIT_UNCONFIRMED: Errors = [
  {
    code: "GIT_FAILED",
    message: "git could not confirm that the commit matches the ledger",
    hint: "a file may have changed while capdesk committed it; run capdesk doctor",
  },
];

function git(root: string, args: readonly string[]): string {
  return execFileSync(
    "git",
    [
      "--literal-pathspecs",
      `--git-dir=${path.join(root, ".git")}`,
      `--work-tree=${root}`,
      ...args,
    ],
    { cwd: root, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] },
  );
}

/** Whether `git` succeeds; false on any failure (no repository: exit 128). */
function succeeds(root: string, args: readonly string[]): boolean {
  try {
    git(root, args);
    return true;
  } catch {
    return false;
  }
}

/**
 * `git init` when the book's .git is absent or not a repository (an empty
 * directory, say). init runs it before it makes .capdesk/, so a failure leaves
 * no half-made book. Any git failure is GIT_FAILED.
 */
export function gitInit(
  root: string,
): { ok: true } | { ok: false; errors: Errors } {
  // CAP-060 Gap 3: `git init -q` exits 0 on a repository whose HEAD is
  // garbage and leaves HEAD as it was, so the repository is checked after it.
  if (
    (succeeds(root, ["rev-parse", "--git-dir"]) ||
      succeeds(root, ["init", "-q"])) &&
    succeeds(root, ["rev-parse", "--git-dir"]) &&
    succeeds(root, ["symbolic-ref", "-q", "HEAD"])
  ) {
    return { ok: true };
  }
  return {
    ok: false,
    errors: [
      {
        code: "GIT_FAILED",
        message: "git could not create the repository",
        hint: "make .git a git repository or remove it, then run init again",
      },
    ],
  };
}

/**
 * Whether the book's .git is a repository with history (ADR-0026 gf-arch21,
 * QE gap 7): any ref, a HEAD that resolves, or a commit checked out in a linked
 * worktree with a detached HEAD (CAP-170), also when git still lists the
 * worktree but its directory is gone. Read-only; a .git that is not a
 * repository has no history. A ref counts when git can name it, even if its
 * object is missing: the listing reads names only, no object (CAP-148).
 */
export function hasHistory(root: string): boolean {
  try {
    if (
      git(root, ["for-each-ref", "--count=1", "--format=%(refname)"]).trim() !==
      ""
    )
      return true;
  } catch {
    // CAP-146: for-each-ref fails when the repository cannot be read, so only
    // a .git that git rejects has no history; any other falls to HEAD.
    if (!succeeds(root, ["rev-parse", "--git-dir"])) return false;
  }
  if (succeeds(root, ["rev-parse", "--verify", "-q", "HEAD"])) return true;
  // CAP-170: a detached worktree HEAD is no ref. Any HEAD line that is not all
  // zeros names a commit (the main worktree shows zeros when unborn; SHA-256
  // shows 64). A failed listing names none, so it is not history.
  try {
    return /^HEAD (?!0+$)[0-9a-f]+$/m.test(
      git(root, ["worktree", "list", "--porcelain"]),
    );
  } catch {
    return false;
  }
}

/** Like git(), but stdout as bytes, with an output limit of `maxBuffer` bytes. */
function gitBytes(
  root: string,
  args: readonly string[],
  maxBuffer: number,
): Buffer {
  return execFileSync(
    "git",
    [
      "--literal-pathspecs",
      `--git-dir=${path.join(root, ".git")}`,
      `--work-tree=${root}`,
      ...args,
    ],
    { cwd: root, stdio: ["ignore", "pipe", "pipe"], maxBuffer },
  );
}

const BLOB_SIZE = /^[0-9]+\n?$/;

/**
 * The size `cat-file -s` printed (ADR-0004 gf-arch52 rule f step 2): ASCII
 * digits and an optional LF, a safe integer; otherwise undefined.
 */
export function parseBlobSize(bytes: Uint8Array): number | undefined {
  const text = Buffer.from(bytes).toString("latin1");
  if (!BLOB_SIZE.test(text)) return undefined;
  const size = Number(text.trimEnd());
  return Number.isSafeInteger(size) ? size : undefined;
}

/**
 * The number of ledger entries in HEAD; 0 with no HEAD, no ledger blob in it, or
 * any failed read (CAP-088). `cat-file -s` gives the size N, then the blob is
 * read with an output limit of N + 1 and counted as bytes: one copy, at any size
 * (NFR-15). The commit path has no time limit (ADR-0004 gf-arch48).
 */
export function committedCount(root: string): number {
  const spec = `HEAD:${LEDGER_FILE}`;
  let blob: Buffer;
  try {
    const size = parseBlobSize(gitBytes(root, ["cat-file", "-s", spec], 64));
    if (size === undefined) return 0;
    blob = gitBytes(root, ["cat-file", "blob", spec], size + 1);
  } catch {
    return 0;
  }
  // The non-empty LF-separated segments, as split("\n") without "" would give.
  let count = 0;
  for (let start = 0; start < blob.length;) {
    let end = blob.indexOf(0x0a, start);
    if (end === -1) end = blob.length;
    if (end > start) count++;
    start = end + 1;
  }
  return count;
}

/** `-c` pairs for each identity key the owner has not configured. */
function identityArgs(root: string): string[] {
  const args: string[] = [];
  for (const [key, value] of Object.entries(FALLBACK_IDENTITY)) {
    try {
      git(root, ["config", "--get", key]);
    } catch {
      args.push("-c", `${key}=${value}`);
    }
  }
  return args;
}

function onDisk(root: string, p: string): boolean {
  try {
    lstatSync(path.join(root, p));
    return true;
  } catch {
    return false;
  }
}

function isRealDir(root: string, p: string): boolean {
  try {
    return lstatSync(path.join(root, p)).isDirectory();
  } catch {
    return false;
  }
}

/** The members of `paths` that git listed, by exact name (a dir pathspec lists its files). */
function listed(out: string, paths: string[]): Set<string> {
  const names = new Set(out.split("\u{0}"));
  return new Set(paths.filter((p) => names.has(p)));
}

function inIndex(root: string, paths: string[]): Set<string> {
  const out = git(root, ["ls-files", "-z", "--cached", "--", ...paths]);
  return listed(out, paths);
}

function inHead(root: string, paths: string[]): Set<string> {
  let out: string;
  try {
    out = git(root, [
      "ls-tree",
      "-r",
      "-z",
      "--name-only",
      "HEAD",
      "--",
      ...paths,
    ]);
  } catch {
    return new Set(); // no HEAD yet
  }
  return listed(out, paths);
}

/**
 * Commits the ledger and the paths of every entry not yet in HEAD, with message
 * `capdesk: <command>` and trailer `Capdesk-Ledger-Seq: <seq>`. A pathspec
 * commit leaves the owner's other staged changes out. Any failure is GIT_FAILED.
 * After the commit, HEAD must hold the replayed ledger state of every scope
 * path but the ledger (ADR-0004 gf-arch67): a mismatch or a failed read is
 * GIT_FAILED with its own pair, and nothing is reset or committed again.
 */
export function commitBook(
  root: string,
  command: string,
  entries: readonly LedgerEntry[],
): { ok: true } | { ok: false; errors: Errors } {
  let paths: string[];
  try {
    const committed = committedCount(root);
    const scope = new Set([LEDGER_FILE]);
    for (const entry of entries) {
      if (entry.seq <= committed) continue;
      for (const file of entry.files) scope.add(file.path);
    }
    paths = [...scope].sort(byCodeUnit);
    const seq = entries.at(-1)?.seq ?? 0;
    // CAP-060 Gap 2: a deleted path that is now a real directory on disk stays
    // out of the add and commit lists, so `add -f` never stages the owner's
    // files under it and the commit does not jam. It stays in the check's scope.
    const state = replay(entries);
    const listedPaths = paths.filter(
      (p) => !(state.get(p)?.op === "delete" && isRealDir(root, p)),
    );
    // Stage set, read before staging: on disk or in the index. The ledger is
    // always on disk. -f: no ignore rule keeps a ledgered path out (gf-arch21
    // rule d).
    const indexed = inIndex(root, listedPaths);
    const stage = listedPaths.filter((p) => onDisk(root, p) || indexed.has(p));
    git(root, ["add", "-A", "-f", "--", ...stage]);
    // Commit set, read after staging: in the index or in HEAD. A delete staged
    // by a failed run is in HEAD only; a path a failed run staged and that was
    // then deleted is in neither once `add` has dropped it.
    const known = new Set([
      ...inIndex(root, listedPaths),
      ...inHead(root, listedPaths),
    ]);
    git(root, [
      ...identityArgs(root),
      "commit",
      "-q",
      "-m",
      `capdesk: ${command}`,
      "-m",
      `Capdesk-Ledger-Seq: ${String(seq)}`,
      "--",
      ...listedPaths.filter((p) => known.has(p)),
    ]);
  } catch {
    return { ok: false, errors: GIT_FAILED };
  }
  return headMatches(root, entries, paths)
    ? { ok: true }
    : { ok: false, errors: GIT_UNCONFIRMED };
}

/**
 * Whether HEAD holds each scope path's last ledgered state: a blob whose
 * SHA-256 is the ledger's for a write, nothing for a delete (or a tree of
 * ledgered writes, headDeleteState). This is doctor's
 * UNCOMMITTED test (gf-arch24 item 5) through gitRead only, one HEAD blob at a
 * time; the first mismatch or failed read ends it, so it fails closed.
 */
function headMatches(
  root: string,
  entries: readonly LedgerEntry[],
  paths: readonly string[],
): boolean {
  const state = replay(entries);
  for (const p of paths) {
    const want = state.get(p);
    if (p === LEDGER_FILE || want === undefined) continue;
    if (want.op === "delete") {
      if (headDeleteState(root, p, state) !== "clear") return false;
      continue;
    }
    const blob = headBlob(root, p);
    if (blob.state !== "blob" || bareSha256(blob.bytes) !== want.sha256) {
      return false;
    }
  }
  return true;
}

// The read-only calls doctor makes (ADR-0004 gf-arch24 item 5; Security gf-sec1
// section 4): rev-parse, cat-file without --textconv or --filters, and ls-tree,
// through the same fixed flags as git(). Every throw is caught and nothing of it
// is kept: no message, stack, stdout or stderr reaches a result. Two more rules
// (ADR-0004 gf-arch48): each read is killed with SIGKILL after 10 s, so a config
// that blocks git (an include.path FIFO) gives a failed read, not a hang; and
// no read fetches a missing object, because the CLI entry sets
// GIT_NO_LAZY_FETCH=1 for every git child. The commit path has no time limit.
const READ_SUBCOMMANDS = new Set(["rev-parse", "cat-file", "ls-tree"]);
const BLOB_ID = /^(?:[0-9a-f]{40}|[0-9a-f]{64})$/;
/** HEAD's ledger blob and git's own output stay under 64 MiB. */
const GIT_READ_MAX_BUFFER = 67108864;
/** The most one read-only git call may take (ADR-0004 gf-arch48). */
const GIT_READ_TIMEOUT_MS = 10000;

/**
 * Runs one read-only git call; its stdout bytes, or `{ok: false}` on any
 * failure, with `timedOut` true when the 10 s limit killed it. `maxBuffer` is
 * the output limit, 64 MiB unless one call names its own (rule f step 4). A
 * subcommand outside the read list is a programming error and throws a fixed
 * TypeError before anything runs.
 */
export function gitRead(
  root: string,
  args: readonly string[],
  maxBuffer: number = GIT_READ_MAX_BUFFER,
): { ok: true; bytes: Buffer } | { ok: false; timedOut: boolean } {
  const [sub] = args;
  if (
    sub === undefined ||
    !READ_SUBCOMMANDS.has(sub) ||
    (sub === "cat-file" &&
      args.some((a) => a.startsWith("--textconv") || a.startsWith("--filters")))
  ) {
    throw new TypeError("gitRead: git subcommand not allowed");
  }
  try {
    const bytes = execFileSync(
      "git",
      [
        "--literal-pathspecs",
        `--git-dir=${path.join(root, ".git")}`,
        `--work-tree=${root}`,
        ...args,
      ],
      {
        cwd: root,
        stdio: ["ignore", "pipe", "pipe"],
        maxBuffer,
        timeout: GIT_READ_TIMEOUT_MS,
        killSignal: "SIGKILL",
      },
    );
    return { ok: true, bytes: Buffer.from(bytes) };
  } catch (err) {
    const timedOut =
      typeof err === "object" &&
      err !== null &&
      (err as { code?: unknown }).code === "ETIMEDOUT";
    return { ok: false, timedOut };
  }
}

/** Whether git can read the repository, and whether HEAD is a commit. Never throws. */
export function headState(root: string): {
  state: "failed" | "unborn" | "commit";
} {
  if (!gitRead(root, ["rev-parse", "--git-dir"]).ok) return { state: "failed" };
  // A HEAD that does not resolve is unborn. Residual (accepted, Orchestrator
  // 7702dfdf): a branch ref holding garbage reads the same, because telling
  // them apart needs a git subcommand outside the read list. A read that timed
  // out proves nothing about HEAD: failed (gf-arch48).
  const head = gitRead(root, ["rev-parse", "--verify", "-q", "HEAD"]);
  if (!head.ok) return { state: head.timedOut ? "failed" : "unborn" };
  // HEAD resolves to an id: a lost object, all zeros or a tree is failed.
  return gitRead(root, ["rev-parse", "--verify", "-q", "HEAD^{commit}"]).ok
    ? { state: "commit" }
    : { state: "failed" };
}

export type HeadBlob =
  | { state: "blob"; bytes: Buffer }
  | { state: "absent" }
  | { state: "other" }
  | { state: "failed" };

type HeadRecord =
  | { state: "blob"; id: string }
  | { state: "absent" }
  | { state: "other" }
  | { state: "failed" };

type HeadEntry =
  | { state: "record"; type: string; id: string }
  | { state: "absent" }
  | { state: "failed" };

/**
 * HEAD's one `ls-tree` record at `rel`, with its type. Only the record whose
 * path bytes equal `rel` counts. Never throws.
 */
function headEntry(root: string, rel: string): HeadEntry {
  const listed = gitRead(root, [
    "ls-tree",
    "-z",
    "--full-tree",
    "HEAD",
    "--",
    rel,
  ]);
  if (!listed.ok) return { state: "failed" };
  const want = Buffer.from(rel);
  let start = 0;
  while (start < listed.bytes.length) {
    let end = listed.bytes.indexOf(0, start);
    if (end === -1) end = listed.bytes.length;
    const record = listed.bytes.subarray(start, end);
    start = end + 1;
    const tab = record.indexOf(0x09);
    if (tab === -1 || !record.subarray(tab + 1).equals(want)) continue;
    const [, type, id, ...more] = record
      .subarray(0, tab)
      .toString("latin1")
      .split(" ");
    if (more.length > 0 || type === undefined || id === undefined) {
      return { state: "failed" };
    }
    return { state: "record", type, id };
  }
  return { state: "absent" };
}

/**
 * HEAD's record at `rel` (book-relative), by `ls-tree`. Only the record whose
 * path bytes equal `rel` counts; a tree or a submodule is "other"; an id that is
 * not hex is "failed", so it never reaches cat-file. Never throws.
 */
function headRecord(root: string, rel: string): HeadRecord {
  const entry = headEntry(root, rel);
  if (entry.state !== "record") return entry;
  if (entry.type !== "blob") return { state: "other" };
  if (!BLOB_ID.test(entry.id)) return { state: "failed" };
  return { state: "blob", id: entry.id };
}

/**
 * Whether HEAD still holds `rel`, whose replayed state in `state` is a delete
 * (ADR-0004 (cap-060-arch)): "clear" when HEAD holds nothing there, or a tree
 * whose every record under `rel` (`ls-tree -r`, read only for a tree) is a blob
 * at a path whose replayed state is a write, paths compared as bytes; "failed"
 * on a failed or timed-out read; "held" otherwise. Step 5's check and doctor's
 * UNCOMMITTED share it. Never throws.
 */
export function headDeleteState(
  root: string,
  rel: string,
  state: ReadonlyMap<string, ReplayedState>,
): "clear" | "held" | "failed" {
  const entry = headEntry(root, rel);
  if (entry.state === "absent") return "clear";
  if (entry.state === "failed") return "failed";
  if (entry.type !== "tree") return "held";
  const listed = gitRead(root, [
    "ls-tree",
    "-r",
    "-z",
    "--full-tree",
    "HEAD",
    "--",
    rel,
  ]);
  if (!listed.ok) return "failed";
  let records = 0;
  let start = 0;
  while (start < listed.bytes.length) {
    let end = listed.bytes.indexOf(0, start);
    if (end === -1) end = listed.bytes.length;
    const record = listed.bytes.subarray(start, end);
    start = end + 1;
    const tab = record.indexOf(0x09);
    if (tab === -1) return "failed";
    const type = record.subarray(0, tab).toString("latin1").split(" ")[1];
    const name = record.subarray(tab + 1);
    const text = name.toString("utf8");
    if (
      type !== "blob" ||
      state.get(text)?.op !== "write" ||
      !Buffer.from(text).equals(name)
    ) {
      return "held";
    }
    records++;
  }
  return records > 0 ? "clear" : "held";
}

/**
 * The bytes HEAD holds at `rel` (book-relative), by `ls-tree` then `cat-file
 * blob <id>`. Only the record whose path bytes equal `rel` counts; a tree or a
 * submodule is "other"; an id that is not hex never reaches cat-file. Never throws.
 */
export function headBlob(root: string, rel: string): HeadBlob {
  const record = headRecord(root, rel);
  if (record.state !== "blob") return record;
  const blob = gitRead(root, ["cat-file", "blob", record.id]);
  return blob.ok ? { state: "blob", bytes: blob.bytes } : { state: "failed" };
}

/**
 * headBlob with a bound (CAP-086, ADR-0011 gf-arch52 Q2): `cat-file -s` first,
 * and a blob over `maxBytes` is "too-large" without being read; otherwise it is
 * read with an output limit of its size + 1. Any failed or timed-out read is
 * "failed". Never throws.
 */
export function headBlobWithin(
  root: string,
  rel: string,
  maxBytes: number,
): HeadBlob | { state: "too-large" } {
  const record = headRecord(root, rel);
  if (record.state !== "blob") return record;
  const sized = gitRead(root, ["cat-file", "-s", record.id]);
  const size = sized.ok ? parseBlobSize(sized.bytes) : undefined;
  if (size === undefined) return { state: "failed" };
  if (size > maxBytes) return { state: "too-large" };
  const blob = gitRead(root, ["cat-file", "blob", record.id], size + 1);
  return blob.ok ? { state: "blob", bytes: blob.bytes } : { state: "failed" };
}

/**
 * How many bytes HEAD's ledger may be longer than the disk ledger before rule f
 * fails without reading HEAD's blob (ADR-0004 gf-arch52, step 5). Tests override
 * it through the module; no writer option exists.
 */
export const HEAD_LEDGER_SLACK_BYTES = 67108864;

export type HeadLedger =
  | { state: "absent" }
  /** HEAD's ledger is a byte prefix of the disk ledger; its bytes were not read. */
  | { state: "prefix" }
  | { state: "blob"; bytes: Buffer }
  /** HEAD's ledger is more than `slack` bytes longer than the disk ledger. */
  | { state: "too-short" }
  | { state: "other" }
  | { state: "failed" };

/**
 * Rule f's view of HEAD's ledger (ADR-0004 gf-arch52 steps 1 to 5): ls-tree;
 * `cat-file -s`; the prefix proof (the git blob id of the disk's first N bytes
 * equals HEAD's id, SHA-1 for 40 hex, SHA-256 for 64); else the blob, read with
 * an output limit of N + 1, when N is at most the disk length plus `slack`;
 * else too-short. Any failed or timed-out read is "failed". Never throws.
 */
export function headLedger(
  root: string,
  disk: Uint8Array,
  slack: number,
): HeadLedger {
  const record = headRecord(root, LEDGER_FILE);
  if (record.state !== "blob") return record;
  const sized = gitRead(root, ["cat-file", "-s", record.id]);
  const size = sized.ok ? parseBlobSize(sized.bytes) : undefined;
  if (size === undefined) return { state: "failed" };
  if (size <= disk.length) {
    const id = createHash(record.id.length === 40 ? "sha1" : "sha256")
      .update(`blob ${String(size)}\u{0}`)
      .update(disk.subarray(0, size))
      .digest("hex");
    if (id === record.id) return { state: "prefix" };
  }
  if (size > disk.length + slack) return { state: "too-short" };
  const blob = gitRead(root, ["cat-file", "blob", record.id], size + 1);
  return blob.ok ? { state: "blob", bytes: blob.bytes } : { state: "failed" };
}
