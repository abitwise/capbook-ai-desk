// The book lock (ADR-0004 step 2): `.capdesk/lock` created with O_EXCL, holding
// one line of canonical JSON {host, pid}. host and pid are injected by src/cli
// (ADR-0002 rule 1). The holder's host is book text and is never echoed.
// A stale lock is broken only under the O_EXCL break guard `.capdesk/lock.break`
// (ADR-0004 gf-arch21 item 4), and only when it still holds the stale bytes
// judged, so a breaker never removes a lock another process has just taken.
// The lock is read by the book read (readBookFile) and never through a link: a
// lock that is not a regular file, or is over the bound, is a lock that is held,
// never broken and never removed (NFR-14). The release alone has a fallback: when
// the book read cannot list the root or .capdesk (unreadable), it reads its lock
// once more with no listing and removes it only on exactly our bytes (ADR-0004
// step 6, gf-arch55; CAP-090).
import { closeSync, openSync, unlinkSync } from "node:fs";
import path from "node:path";
import type { WarningCode } from "../codes.js";
import { canonicalJson } from "../model/canonical.js";
import type { Errors, Problem } from "../result.js";
import { BREAK_FILE, LOCK_FILE } from "./paths.js";
import { readBookFile, readUnlistedFile } from "./read.js";
import { writeAll } from "./write-all.js";

export interface Lock {
  root: string;
  content: string;
}

export type LockResult =
  | { ok: true; lock: Lock; warnings: Problem<WarningCode>[] }
  | { ok: false; errors: Errors };

const LOCKED: Errors = [
  {
    code: "BOOK_LOCKED",
    message: "the book is locked by another capdesk process",
    file: LOCK_FILE,
    hint: "wait for it to finish, then run the command again",
  },
];

const GUARDED: Errors = [
  {
    code: "BOOK_LOCKED",
    message: "another capdesk process is breaking a stale lock",
    file: BREAK_FILE,
    hint: "if no capdesk process is running, remove .capdesk/lock.break and run the command again",
  },
];

const BROKEN: Problem<WarningCode> = {
  code: "LOCK_BROKEN",
  message: "removed a stale lock left by a process that is no longer running",
  file: LOCK_FILE,
};

/**
 * Creates the lock file; false when it already exists. A file this call made and
 * could not write whole is removed, and the first error is thrown; the file of an
 * EEXIST is someone else's and is never touched.
 */
function create(file: string, content: string): boolean {
  let fd: number;
  try {
    fd = openSync(file, "wx");
  } catch (err) {
    if ((err as { code?: unknown }).code === "EEXIST") return false;
    throw err;
  }
  try {
    writeAll(fd, Buffer.from(content));
    closeSync(fd);
  } catch (err) {
    try {
      closeSync(fd);
    } catch {
      // closed already, or the first error is the one that counts
    }
    try {
      unlinkSync(file);
    } catch {
      // the first error is the one thrown
    }
    throw err;
  }
  return true;
}

/**
 * The most a lock file may hold. A lock is canonicalJson({host, pid}) and a
 * newline: a host name is at most 255 bytes and JSON escaping grows a byte at
 * most 6 times, which stays under this bound.
 */
const LOCK_MAX_BYTES = 4096;

/**
 * The lock's text; undefined when the lock is gone. Any other fault (a link, a
 * FIFO, a directory, a file over the bound, an unreadable file) is null: a lock
 * that is held and not stale, so it is neither broken nor removed.
 */
function readLock(root: string): string | null | undefined {
  const read = readBookFile(root, LOCK_FILE, LOCK_MAX_BYTES);
  if (read.ok) return Buffer.from(read.bytes).toString("utf8");
  return read.reason === "missing" ? undefined : null;
}

/** True when the lock names a process on this host that is no longer running. */
function stale(content: string | null | undefined, host: string): boolean {
  let holder: unknown;
  try {
    holder = JSON.parse(content ?? "");
  } catch {
    return false;
  }
  if (typeof holder !== "object" || holder === null) return false;
  const { host: h, pid } = holder as { host?: unknown; pid?: unknown };
  if (h !== host || !Number.isSafeInteger(pid) || (pid as number) <= 0) {
    return false;
  }
  try {
    process.kill(pid as number, 0);
    return false; // alive
  } catch (err) {
    // EPERM: alive, owned by another user.
    return (err as { code?: unknown }).code === "ESRCH";
  }
}

/** Removes `file`; a file already gone is not an error. */
function unlinkIfThere(file: string): void {
  try {
    unlinkSync(file);
  } catch (err) {
    if ((err as { code?: unknown }).code !== "ENOENT") throw err;
  }
}

/** Takes the lock; breaks a lock whose pid is dead on this host, once, with a warning. */
export function takeLock(root: string, host: string, pid: number): LockResult {
  const file = path.join(root, LOCK_FILE);
  const content = `${canonicalJson({ host, pid })}\n`;
  const lock = { root, content };
  if (create(file, content)) return { ok: true, lock, warnings: [] };
  const judged = readLock(root);
  if (!stale(judged, host)) return { ok: false, errors: LOCKED };
  // The guard is never broken automatically: a crash here fails safe as BOOK_LOCKED.
  const guard = path.join(root, BREAK_FILE);
  if (!create(guard, content)) return { ok: false, errors: GUARDED };
  try {
    const now = readLock(root);
    if (now !== undefined) {
      if (now !== judged || !stale(now, host))
        return { ok: false, errors: LOCKED };
      unlinkIfThere(file);
    }
    if (!create(file, content)) return { ok: false, errors: LOCKED };
    return { ok: true, lock, warnings: now === undefined ? [] : [BROKEN] };
  } finally {
    unlinkIfThere(guard);
  }
}

/**
 * The lock's text for the release; null when it cannot be read as a regular file.
 * An unreadable book read (no listing of the root or .capdesk) gets one read with
 * no listing; every other result is as readLock's.
 */
function releaseText(root: string): string | null {
  const read = readBookFile(root, LOCK_FILE, LOCK_MAX_BYTES);
  const again =
    !read.ok && read.reason === "unreadable"
      ? readUnlistedFile(root, LOCK_FILE, LOCK_MAX_BYTES)
      : read;
  return again.ok ? Buffer.from(again.bytes).toString("utf8") : null;
}

/** Removes the lock when it still holds our content. */
export function releaseLock(lock: Lock): void {
  if (releaseText(lock.root) === lock.content) {
    unlinkIfThere(path.join(lock.root, LOCK_FILE));
  }
}
