// The book read (ADR-0004 gf-arch24 item 2; CAP-015 T1). Every read of a file
// inside the book goes through here: each path component must appear byte for
// byte in its parent's listing and be a real directory by lstat, never stat; a
// file is opened with O_RDONLY|O_NONBLOCK|O_NOFOLLOW, checked with fstat and
// hashed while it is read. A link is never followed. CAP-008 adds its walk
// (walkBook) and the streamed hash of a ledgered file (hashBookFile) here;
// CAP-129 adds the hash of a walked entry with no second listing (hashListedFile).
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
  /** Kind "other" only: the entry's lstat failed with this errno. */
  errno?: string;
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
    }
  /** Larger than the caller's bound: nothing of it was hashed or kept. */
  | { ok: false; reason: "too-large" };

type Located =
  | { ok: true; path: string; kind: EntryKind }
  | { ok: false; reason: "missing" | "unreadable"; errno?: string };

const CHUNK = 65536;

/**
 * A stored version's read bound (ADR-0006 gf-arch32): the largest book read bound,
 * and readBookFile's default, so no book read is ever unbounded.
 */
export const VERSION_FILE_MAX_BYTES = 16777216;

function kindOf(st: Stats): EntryKind {
  if (st.isSymbolicLink()) return "symlink";
  if (st.isFile()) return "file";
  if (st.isDirectory()) return "dir";
  return "other";
}

export function errnoOf(err: unknown): string {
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
    } catch (err) {
      // ENOENT: listed but gone by the lstat, a concurrent delete.
      const errno = errnoOf(err);
      if (errno === "ENOENT") return { ok: false, reason: "missing" };
      return { ok: false, reason: "unreadable", errno };
    }
    if (i === parts.length - 1) return { ok: true, path, kind };
    if (kind !== "dir") return { ok: false, reason: "missing" };
    dir = path;
  }
  return { ok: true, path: root, kind: "dir" };
}

/**
 * Lists a book directory with each entry's lstat kind, sorted by code unit. An
 * entry whose lstat fails is kept as kind "other" with its errno, and dropped
 * only on ENOENT (gone by its lstat): the walkBook rule.
 */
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
    } catch (err) {
      const errno = errnoOf(err);
      if (errno === "ENOENT") continue; // listed but gone: a concurrent delete
      entries.push({ name, kind: "other", errno });
    }
  }
  entries.sort((a, b) => byCodeUnit(a.name, b.name));
  return { ok: true, entries };
}

/**
 * Reads a regular book file, never through a link. At most `maxBytes` plus 1
 * bytes are read: a larger file is "too-large" and nothing of it is hashed.
 */
export function readBookFile(
  root: string,
  rel: string,
  maxBytes: number = VERSION_FILE_MAX_BYTES,
): ReadBookFileResult {
  const at = locate(root, components(rel, false));
  if (!at.ok) return at;
  if (at.kind !== "file") return { ok: false, reason: "not-regular" };
  return readPath(at.path, maxBytes);
}

/**
 * Reads a regular book file with no directory listing (ADR-0004 step 6, gf-arch55;
 * CAP-090): the release of our own lock when a root or `.capdesk` cannot be listed.
 * Each parent must be a real directory by lstat and the last component a regular
 * file by lstat; then readPath opens it without a link, checks fstat and reads it
 * bounded, as readBookFile does. Accepted residual: a parent swapped for a link
 * between the lstat and the open (O_NOFOLLOW covers the last component only).
 */
export function readUnlistedFile(
  root: string,
  rel: string,
  maxBytes: number = VERSION_FILE_MAX_BYTES,
): ReadBookFileResult {
  const parts = components(rel, false);
  let path = root;
  for (let i = 0; i < parts.length; i++) {
    path = join(path, parts[i] as string);
    let kind: EntryKind;
    try {
      kind = kindOf(lstatSync(path));
    } catch (err) {
      const errno = errnoOf(err);
      if (errno === "ENOENT" || errno === "ENOTDIR") {
        return { ok: false, reason: "missing" };
      }
      return { ok: false, reason: "unreadable", errno };
    }
    if (kind !== (i === parts.length - 1 ? "file" : "dir")) {
      return { ok: false, reason: "not-regular" };
    }
  }
  return readPath(path, maxBytes);
}

/**
 * Reads `<dir>/<name>`, an entry listDir(root, dir) has just listed, without
 * listing any directory again (ADR-0006 gf-arch41). The name is used byte for byte
 * from that listing; the open, fstat and bound are readBookFile's. A file gone
 * since the listing is "missing".
 */
export function readListedFile(
  root: string,
  dir: string,
  name: string,
  maxBytes: number = VERSION_FILE_MAX_BYTES,
): ReadBookFileResult {
  if (components(name, false).length !== 1) {
    throw new TypeError("book read: malformed book-relative path");
  }
  return readPath(join(root, ...components(dir, false), name), maxBytes);
}

type Failure = {
  ok: false;
  reason: "missing" | "not-regular" | "unreadable";
  errno?: string;
};

function closeQuietly(fd: number): void {
  try {
    closeSync(fd);
  } catch {
    // shortcut: a failed close after the read is ignored, upgrade if a caller must know.
  }
}

/**
 * The one book-file opener: opens `path` without following a link or blocking
 * on a FIFO, then fstat checks the descriptor is a regular file. On failure the
 * descriptor is closed and a fixed reason is returned.
 */
function openRegular(path: string): { ok: true; fd: number } | Failure {
  let fd: number;
  try {
    fd = openSync(
      path,
      constants.O_RDONLY | constants.O_NONBLOCK | constants.O_NOFOLLOW,
    );
  } catch (err) {
    const errno = errnoOf(err);
    if (errno === "ENOENT") return { ok: false, reason: "missing" };
    // ELOOP: a link swapped in after the lstat. ENXIO: a socket swapped in after
    // the lstat on Linux. macOS gives a socket an errno Node cannot name
    // (UNKNOWN), so the branch below decides that case. A swapped entry is not regular.
    if (errno === "ELOOP" || errno === "ENXIO" || errno === "EOPNOTSUPP") {
      return { ok: false, reason: "not-regular" };
    }
    if (errno === "UNKNOWN") {
      // gf-arch78: ask the file system what is there; it reads and opens nothing.
      try {
        if (!lstatSync(path).isFile())
          return { ok: false, reason: "not-regular" };
      } catch {
        // shortcut: a failed second lstat keeps unreadable (UNKNOWN), upgrade if a caller must tell why.
      }
    }
    return { ok: false, reason: "unreadable", errno };
  }
  try {
    if (!fstatSync(fd).isFile()) {
      closeQuietly(fd);
      return { ok: false, reason: "not-regular" };
    }
  } catch (err) {
    closeQuietly(fd);
    return { ok: false, reason: "unreadable", errno: errnoOf(err) };
  }
  return { ok: true, fd };
}

/** Opens `path` without following a link, checks it is a regular file, reads it bounded. */
function readPath(path: string, maxBytes: number): ReadBookFileResult {
  const opened = openRegular(path);
  if (!opened.ok) return opened;
  const { fd } = opened;
  try {
    // One full-size copy (CAP-008 J7): a buffer of the fstat size plus one
    // byte, read in place; the extra byte sees growth or EOF. A file that grew
    // since the fstat gets a larger buffer, never past maxBytes + 1. Buffer.alloc
    // is zero-filled and never pooled, so no scratch memory is reachable
    // through .buffer.
    const limit = maxBytes + 1;
    let buf = Buffer.alloc(Math.min(fstatSync(fd).size + 1, limit));
    let total = 0;
    for (;;) {
      if (total === buf.length) {
        if (buf.length >= limit) break;
        const grown = Buffer.alloc(
          Math.min(limit, Math.max(2 * buf.length, buf.length + CHUNK)),
        );
        buf.copy(grown, 0, 0, total);
        buf = grown;
      }
      const n = readSync(fd, buf, total, buf.length - total, null);
      if (n === 0) break;
      total += n;
    }
    if (total > maxBytes) return { ok: false, reason: "too-large" };
    const bytes = new Uint8Array(buf.buffer, buf.byteOffset, total);
    const hash = createHash("sha256").update(bytes).digest("hex");
    return { ok: true, bytes, sha256: `sha256:${hash}` };
  } catch (err) {
    return { ok: false, reason: "unreadable", errno: errnoOf(err) };
  } finally {
    closeQuietly(fd);
  }
}

export type HashBookFileResult = { ok: true; sha256: string } | Failure;

/**
 * The SHA-256 of a regular book file, read by streaming with no bound and never
 * held whole (ADR-0004 gf-arch24 item 2). Located and opened as readBookFile
 * does. An open that fails with ENXIO or EOPNOTSUPP (a socket swapped in after
 * the lstat) is "not-regular": a swapped entry is not regular.
 */
export function hashBookFile(root: string, rel: string): HashBookFileResult {
  const at = locate(root, components(rel, false));
  if (!at.ok) return at;
  if (at.kind !== "file") return { ok: false, reason: "not-regular" };
  return hashPath(at.path);
}

/**
 * The SHA-256 of `rel`, an entry walkBook has just listed, without listing any
 * directory again (ADR-0006 gf-arch41, the readListedFile pattern; CAP-129).
 * The caller has checked the walked kind. The open, fstat and streamed hash are
 * hashBookFile's. A file gone since the listing is "missing".
 */
export function hashListedFile(root: string, rel: string): HashBookFileResult {
  return hashPath(join(root, ...components(rel, false)));
}

/** Opens `path` as openRegular does and streams its SHA-256, never held whole. */
function hashPath(path: string): HashBookFileResult {
  const opened = openRegular(path);
  if (!opened.ok) return opened;
  const { fd } = opened;
  try {
    const hash = createHash("sha256");
    const buf = Buffer.allocUnsafe(CHUNK);
    for (;;) {
      const n = readSync(fd, buf, 0, CHUNK, null);
      if (n === 0) break;
      hash.update(buf.subarray(0, n));
    }
    return { ok: true, sha256: `sha256:${hash.digest("hex")}` };
  } catch (err) {
    return { ok: false, reason: "unreadable", errno: errnoOf(err) };
  } finally {
    closeQuietly(fd);
  }
}

/** One entry of the walk: its name as listed (raw) and as shown (path). */
export interface WalkEntry {
  /** Book-relative, POSIX; each invalid UTF-8 sequence shown as U+FFFD. */
  path: string;
  /** The book-relative name, byte for byte from the listings. */
  raw: Buffer;
  /** Whether `raw` is valid UTF-8, so `path` names it exactly. */
  utf8: boolean;
  kind: EntryKind;
  /** A directory that could not be listed, or (kind other) an entry whose lstat failed. */
  errno?: string;
}

export interface WalkOptions {
  /** Book-relative paths neither yielded nor descended (exact bytes). */
  skip: readonly string[];
  /** Book-relative paths yielded with their lstat kind and never descended. */
  listOnly: readonly string[];
}

const SLASH = Buffer.from("/");
// ignoreBOM: a name starting with EF BB BF keeps its U+FEFF.
const SHOWN = new TextDecoder("utf-8", { ignoreBOM: true });
const STRICT = new TextDecoder("utf-8", { fatal: true, ignoreBOM: true });

function isUtf8(raw: Buffer): boolean {
  try {
    STRICT.decode(raw);
    return true;
  } catch {
    return false;
  }
}

/** `.git` in any letter case, compared on the raw bytes. */
function isDotGit(name: Buffer): boolean {
  return name.length === 4 && name.toString("latin1").toLowerCase() === ".git";
}

/**
 * Every entry below `root` (ADR-0004 gf-arch24 item 2): listed with raw names,
 * each inspected with lstat, never stat. Only real directories are descended. A
 * `.git` in any letter case below the root (and a root `.git` in another case)
 * is yielded and not descended. A directory that cannot be listed is yielded
 * with its errno; an entry whose lstat fails is yielded as kind other with its
 * errno, and dropped only on ENOENT (gone by its lstat). Nothing is opened, and
 * nothing throws. Sorted by `path` with byCodeUnit, ties on the raw bytes.
 */
export function walkBook(root: string, opts: WalkOptions): WalkEntry[] {
  const skip = opts.skip.map((p) => Buffer.from(p));
  const listOnly = opts.listOnly.map((p) => Buffer.from(p));
  const out: WalkEntry[] = [];
  const visit = (abs: Buffer, rel: Buffer | null): string | undefined => {
    let names: Buffer[];
    try {
      names = readdirSync(abs, { encoding: "buffer" });
    } catch (err) {
      return errnoOf(err);
    }
    for (const name of names) {
      const raw = rel === null ? name : Buffer.concat([rel, SLASH, name]);
      if (skip.some((s) => s.equals(raw))) continue;
      const childAbs = Buffer.concat([abs, SLASH, name]);
      let kind: EntryKind;
      try {
        kind = kindOf(lstatSync(childAbs));
      } catch (err) {
        const errno = errnoOf(err);
        if (errno === "ENOENT") continue; // listed but gone: a concurrent delete
        out.push({
          path: SHOWN.decode(raw),
          raw,
          utf8: isUtf8(raw),
          kind: "other",
          errno,
        });
        continue;
      }
      const entry: WalkEntry = {
        path: SHOWN.decode(raw),
        raw,
        utf8: isUtf8(raw),
        kind,
      };
      out.push(entry);
      if (kind !== "dir" || isDotGit(name)) continue;
      if (listOnly.some((s) => s.equals(raw))) continue;
      const errno = visit(childAbs, raw);
      if (errno !== undefined) entry.errno = errno;
    }
    return undefined;
  };
  visit(Buffer.from(root), null);
  return out.sort(
    (a, b) => byCodeUnit(a.path, b.path) || Buffer.compare(a.raw, b.raw),
  );
}
