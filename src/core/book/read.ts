// The book read (ADR-0004 gf-arch24 item 2; CAP-015 T1). Every read of a file
// inside the book goes through here: each path component must appear byte for
// byte in its parent's listing and be a real directory by lstat, never stat; a
// file is opened with O_RDONLY|O_NONBLOCK|O_NOFOLLOW, checked with fstat and
// hashed while it is read. A link is never followed. CAP-008 adds its walk here.
// Results carry fixed reasons and an ASCII errno: never a path or err.message.
// Accepted residual (ADR-0004 gf-arch24): a parent directory swapped for a link
// between the listing and the open is not detected; O_NOFOLLOW covers the last
// component only.
import { createHash } from "node:crypto";
import {
  closeSync,
  constants,
  fstatSync,
  lstatSync,
  openSync,
  readdirSync,
  readSync,
  type Stats,
} from "node:fs";
import { join } from "node:path";
import { byCodeUnit } from "../model/order.js";

export type EntryKind = "file" | "dir" | "symlink" | "other";

export interface DirEntry {
  name: string;
  kind: EntryKind;
}

export type ListDirResult =
  | { ok: true; entries: DirEntry[] }
  | { ok: false; reason: "missing" | "not-dir" | "unreadable"; errno?: string };

export type ReadBookFileResult =
  | { ok: true; bytes: Uint8Array; sha256: string }
  | {
      ok: false;
      reason: "missing" | "not-regular" | "unreadable";
      errno?: string;
    };

type Located =
  | { ok: true; path: string; kind: EntryKind }
  | { ok: false; reason: "missing" | "unreadable"; errno?: string };

const CHUNK = 65536;

function kindOf(st: Stats): EntryKind {
  if (st.isSymbolicLink()) return "symlink";
  if (st.isFile()) return "file";
  if (st.isDirectory()) return "dir";
  return "other";
}

function errnoOf(err: unknown): string {
  const raw = (err as { code?: unknown } | null)?.code;
  return typeof raw === "string" && /^[A-Z][A-Z0-9_]*$/.test(raw)
    ? raw
    : "UNKNOWN";
}

/** Book-relative POSIX components; a malformed path is a programming error. */
function components(rel: string, allowEmpty: boolean): string[] {
  if (rel === "" && allowEmpty) return [];
  const parts = rel.split("/");
  for (const p of parts) {
    if (p === "" || p === "." || p === ".." || p.includes("\0")) {
      throw new TypeError("book read: malformed book-relative path");
    }
  }
  return parts;
}

/**
 * Walks `parts` from `root`. Each component must be listed by its parent, and every
 * component but the last must be a real directory. Returns the last entry's lstat kind.
 */
function locate(root: string, parts: string[]): Located {
  let dir = root;
  for (let i = 0; i < parts.length; i++) {
    const part = parts[i] as string;
    let names: string[];
    try {
      names = readdirSync(dir);
    } catch (err) {
      const errno = errnoOf(err);
      if (errno === "ENOENT" || errno === "ENOTDIR") {
        return { ok: false, reason: "missing" };
      }
      return { ok: false, reason: "unreadable", errno };
    }
    if (!names.includes(part)) return { ok: false, reason: "missing" };
    const path = join(dir, part);
    let kind: EntryKind;
    try {
      kind = kindOf(lstatSync(path));
    } catch {
      // Listed but gone by the lstat: a concurrent delete.
      return { ok: false, reason: "missing" };
    }
    if (i === parts.length - 1) return { ok: true, path, kind };
    if (kind !== "dir") return { ok: false, reason: "missing" };
    dir = path;
  }
  return { ok: true, path: root, kind: "dir" };
}

/** Lists a book directory with each entry's lstat kind, sorted by code unit. */
export function listDir(root: string, rel: string): ListDirResult {
  const at = locate(root, components(rel, true));
  if (!at.ok) return at;
  if (at.kind !== "dir") return { ok: false, reason: "not-dir" };
  let names: string[];
  try {
    names = readdirSync(at.path);
  } catch (err) {
    return { ok: false, reason: "unreadable", errno: errnoOf(err) };
  }
  const entries: DirEntry[] = [];
  for (const name of names) {
    try {
      entries.push({ name, kind: kindOf(lstatSync(join(at.path, name))) });
    } catch {
      // Listed but gone by the lstat: a concurrent delete; not an entry.
    }
  }
  entries.sort((a, b) => byCodeUnit(a.name, b.name));
  return { ok: true, entries };
}

/** Reads a regular book file, never through a link, and hashes it as it reads. */
export function readBookFile(root: string, rel: string): ReadBookFileResult {
  const at = locate(root, components(rel, false));
  if (!at.ok) return at;
  if (at.kind !== "file") return { ok: false, reason: "not-regular" };
  let fd: number;
  try {
    fd = openSync(
      at.path,
      constants.O_RDONLY | constants.O_NONBLOCK | constants.O_NOFOLLOW,
    );
  } catch (err) {
    const errno = errnoOf(err);
    if (errno === "ENOENT") return { ok: false, reason: "missing" };
    // ELOOP: a link swapped in after the lstat.
    if (errno === "ELOOP") return { ok: false, reason: "not-regular" };
    return { ok: false, reason: "unreadable", errno };
  }
  try {
    if (!fstatSync(fd).isFile()) return { ok: false, reason: "not-regular" };
    const hash = createHash("sha256");
    const chunks: Buffer[] = [];
    for (;;) {
      const buf = Buffer.allocUnsafe(CHUNK);
      const n = readSync(fd, buf, 0, CHUNK, null);
      if (n === 0) break;
      const chunk = buf.subarray(0, n);
      hash.update(chunk);
      chunks.push(chunk);
    }
    // An exact-size copy, so no pooled scratch memory is reachable through .buffer.
    const bytes = new Uint8Array(Buffer.concat(chunks));
    return { ok: true, bytes, sha256: `sha256:${hash.digest("hex")}` };
  } catch (err) {
    return { ok: false, reason: "unreadable", errno: errnoOf(err) };
  } finally {
    try {
      closeSync(fd);
    } catch {
      // shortcut: a failed close after the read is ignored, upgrade if a caller must know.
    }
  }
}
