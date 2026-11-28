// The book lock (ADR-0004 step 2): `.capdesk/lock` created with O_EXCL, holding
// one line of canonical JSON {host, pid}. host and pid are injected by src/cli
// (ADR-0002 rule 1). The holder's host is book text and is never echoed.
import {
  closeSync,
  openSync,
  readFileSync,
  unlinkSync,
  writeSync,
} from "node:fs";
import path from "node:path";
import type { WarningCode } from "../codes.js";
import { canonicalJson } from "../model/canonical.js";
import type { Errors, Problem } from "../result.js";
import { LOCK_FILE } from "./paths.js";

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

const BROKEN: Problem<WarningCode> = {
  code: "LOCK_BROKEN",
  message: "removed a stale lock left by a process that is no longer running",
  file: LOCK_FILE,
};

/** Creates the lock file; false when it already exists. */
function create(file: string, content: string): boolean {
  let fd: number;
  try {
    fd = openSync(file, "wx");
  } catch (err) {
    if ((err as { code?: unknown }).code === "EEXIST") return false;
    throw err;
  }
  try {
    writeSync(fd, content);
  } finally {
    closeSync(fd);
  }
  return true;
}

function readLock(file: string): string | undefined {
  try {
    return readFileSync(file, "utf8");
  } catch {
    return undefined;
  }
}

/** True when the lock names a process on this host that is no longer running. */
function stale(content: string | undefined, host: string): boolean {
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

/** Takes the lock; breaks a lock whose pid is dead on this host, once, with a warning. */
export function takeLock(root: string, host: string, pid: number): LockResult {
  const file = path.join(root, LOCK_FILE);
  const content = `${canonicalJson({ host, pid })}\n`;
  const lock = { root, content };
  if (create(file, content)) return { ok: true, lock, warnings: [] };
  if (!stale(readLock(file), host)) return { ok: false, errors: LOCKED };
  unlinkSync(file);
  if (create(file, content)) return { ok: true, lock, warnings: [BROKEN] };
  return { ok: false, errors: LOCKED };
}

/** Removes the lock when it still holds our content. */
export function releaseLock(lock: Lock): void {
  const file = path.join(lock.root, LOCK_FILE);
  if (readLock(file) === lock.content) unlinkSync(file);
}
