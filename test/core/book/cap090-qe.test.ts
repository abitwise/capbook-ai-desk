// CAP-090 QE (cap090-qe): breaks the release's no-listing fallback (ADR-0004
// step 6, gf-arch55). Three gaps left by cap090-release.test.ts:
// - readUnlistedFile is exported but had no direct test of its reasons (missing,
//   not-regular, unreadable with the errno, too-large) or its bound;
// - the release's compare was only probed with wholly foreign bytes, never with
//   near-miss bytes (our lock less its newline, or with a byte more), and the
//   swap rows ran at root 0300 only, never with .capdesk at 0300;
// - the ruling keeps takeLock and the stale judgment on the book read alone, but
//   no test pinned that a stale lock is NOT broken when the root cannot be listed.
// Real kernel, no fs seam. The suite refuses to run as root
// (test/helpers/no-root.ts), so the chmod cases always run; every mode is
// restored in afterEach, before the temp books are removed.
import { spawnSync } from "node:child_process";
import {
  chmodSync,
  existsSync,
  lstatSync,
  mkdirSync,
  readFileSync,
  readlinkSync,
  symlinkSync,
  unlinkSync,
  writeFileSync,
} from "node:fs";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { releaseLock, takeLock } from "../../../src/core/book/lock.js";
import { readBookFile, readUnlistedFile } from "../../../src/core/book/read.js";
import {
  applyChanges,
  type WriteContext,
} from "../../../src/core/book/writer.js";
import { HOST, makeBook, NOW, tempDir } from "../../helpers/book.js";

/** Directories and files whose mode a test changed, with the mode they had. */
const chmodded: [string, number][] = [];

// Registered after the helpers' afterEach, so it runs first and the temp books
// can be removed.
afterEach(() => {
  restoreModes();
});

function chmodTo(p: string, mode: number): void {
  chmodded.push([p, lstatSync(p).mode & 0o7777]);
  chmodSync(p, mode);
}

function restoreModes(): void {
  for (const [p, mode] of chmodded.splice(0).reverse()) chmodSync(p, mode);
}

const lockPath = (root: string) => path.join(root, ".capdesk/lock");
const guardPath = (root: string) => path.join(root, ".capdesk/lock.break");

function taken(root: string) {
  const t = takeLock(root, HOST, process.pid);
  if (!t.ok) throw new Error("takeLock refused");
  return t.lock;
}

/** The pid of a child process that has exited. */
function deadPid(): number {
  const result = spawnSync(process.execPath, ["-e", ""]);
  expect(result.pid).toBeGreaterThan(0);
  return result.pid;
}

/** A book with `.capdesk/f` holding `text`. */
function bookWith(text: string): string {
  const root = tempDir();
  mkdirSync(path.join(root, ".capdesk"));
  writeFileSync(path.join(root, ".capdesk/f"), text);
  return root;
}

describe("CAP-090 QE: readUnlistedFile, its reasons and its bound", () => {
  it("reads a regular file with the same bytes and sha256 as the book read", () => {
    const root = bookWith("hello\n");
    const listed = readBookFile(root, ".capdesk/f", 4096);
    const unlisted = readUnlistedFile(root, ".capdesk/f", 4096);
    expect(unlisted.ok).toBe(true);
    expect(unlisted).toEqual(listed);
  });

  it("reads where the book read cannot list: root 0100 and .capdesk 0300", () => {
    const root = bookWith("hello\n");
    chmodTo(root, 0o100);
    expect(readBookFile(root, ".capdesk/f", 4096)).toMatchObject({
      ok: false,
      reason: "unreadable",
      errno: "EACCES",
    });
    const atRoot = readUnlistedFile(root, ".capdesk/f", 4096);
    restoreModes();
    expect(atRoot.ok && Buffer.from(atRoot.bytes).toString("utf8")).toBe(
      "hello\n",
    );

    chmodTo(path.join(root, ".capdesk"), 0o300);
    const atCapdesk = readUnlistedFile(root, ".capdesk/f", 4096);
    restoreModes();
    expect(atCapdesk.ok && Buffer.from(atCapdesk.bytes).toString("utf8")).toBe(
      "hello\n",
    );
  });

  it("a missing file or a missing parent is missing", () => {
    const root = bookWith("x");
    expect(readUnlistedFile(root, ".capdesk/nope", 4096)).toEqual({
      ok: false,
      reason: "missing",
    });
    expect(readUnlistedFile(root, "nodir/f", 4096)).toEqual({
      ok: false,
      reason: "missing",
    });
  });

  it("a parent with no search permission is unreadable with EACCES, never missing", () => {
    const root = bookWith("x");
    chmodTo(root, 0o600);
    const got = readUnlistedFile(root, ".capdesk/f", 4096);
    restoreModes();
    expect(got).toEqual({ ok: false, reason: "unreadable", errno: "EACCES" });
  });

  it("the last component a link, a directory: not-regular; a link's target is not read", () => {
    const root = bookWith("x");
    const outside = path.join(tempDir(), "target");
    writeFileSync(outside, "secret\n");
    symlinkSync(outside, path.join(root, ".capdesk/link"));
    mkdirSync(path.join(root, ".capdesk/dir"));
    expect(readUnlistedFile(root, ".capdesk/link", 4096)).toEqual({
      ok: false,
      reason: "not-regular",
    });
    expect(readUnlistedFile(root, ".capdesk/dir", 4096)).toEqual({
      ok: false,
      reason: "not-regular",
    });
  });

  it("a parent that is a link to a real directory, or a regular file: not-regular", () => {
    const outsideDir = tempDir();
    writeFileSync(path.join(outsideDir, "f"), "through the link\n");
    const root = tempDir();
    symlinkSync(outsideDir, path.join(root, ".capdesk"));
    expect(readUnlistedFile(root, ".capdesk/f", 4096)).toEqual({
      ok: false,
      reason: "not-regular",
    });

    const root2 = tempDir();
    writeFileSync(path.join(root2, ".capdesk"), "a file, not a dir\n");
    expect(readUnlistedFile(root2, ".capdesk/f", 4096)).toEqual({
      ok: false,
      reason: "not-regular",
    });
  });

  it("keeps the caller's bound: one byte over is too-large, at the bound is read", () => {
    const root = bookWith("12345678901");
    expect(readUnlistedFile(root, ".capdesk/f", 10)).toEqual({
      ok: false,
      reason: "too-large",
    });
    const at = readUnlistedFile(root, ".capdesk/f", 11);
    expect(at.ok && at.bytes.length).toBe(11);
  });

  it("a malformed book-relative path is a programming error", () => {
    const root = bookWith("x");
    for (const rel of ["", "../x", ".capdesk/../f", "/abs", "a//b", "a\0b"]) {
      expect(() => readUnlistedFile(root, rel, 4096)).toThrow(TypeError);
    }
  });
});

const NEAR_MISSES: [string, (ours: string) => string][] = [
  ["our lock less its newline", (ours) => ours.slice(0, -1)],
  ["our lock with one more newline", (ours) => `${ours}\n`],
  ["our lock with a leading space", (ours) => ` ${ours}`],
  ["our lock with CRLF", (ours) => `${ours.slice(0, -1)}\r\n`],
  ["our pid on another host", (ours) => ours.replace(HOST, "other-host")],
];

const UNLISTABLE: [string, (root: string) => void][] = [
  ["the root at 0300", (root) => chmodTo(root, 0o300)],
  ["the root at 0100", (root) => chmodTo(root, 0o100)],
  [".capdesk at 0300", (root) => chmodTo(path.join(root, ".capdesk"), 0o300)],
];

describe("CAP-090 QE: the release removes exactly our bytes, at every unlistable mode", () => {
  for (const [mode, setMode] of UNLISTABLE) {
    it(`${mode}: our own lock is removed`, () => {
      const root = makeBook();
      const lock = taken(root);
      setMode(root);
      releaseLock(lock);
      restoreModes();
      expect(existsSync(lockPath(root))).toBe(false);
    });

    for (const [name, mutate] of NEAR_MISSES) {
      it(`${mode}: ${name} is kept, bytes unchanged`, () => {
        const root = makeBook();
        const lock = taken(root);
        const near = mutate(lock.content);
        expect(near).not.toBe(lock.content);
        writeFileSync(lockPath(root), near);
        setMode(root);
        releaseLock(lock);
        restoreModes();
        expect(readFileSync(lockPath(root), "utf8")).toBe(near);
      });
    }

    it(`${mode}: our lock made unreadable (0000) is kept`, () => {
      const root = makeBook();
      const lock = taken(root);
      chmodTo(lockPath(root), 0o000);
      setMode(root);
      releaseLock(lock);
      restoreModes();
      expect(readFileSync(lockPath(root), "utf8")).toBe(lock.content);
    });

    it(`${mode}: a lock already gone stays gone, and the release does not throw`, () => {
      const root = makeBook();
      const lock = taken(root);
      unlinkSync(lockPath(root));
      setMode(root);
      expect(() => releaseLock(lock)).not.toThrow();
      restoreModes();
      expect(existsSync(lockPath(root))).toBe(false);
    });
  }

  it(".capdesk at 0300: a lock swapped for a link to an outside file holding our exact bytes is kept, the target unchanged", () => {
    const root = makeBook();
    const lock = taken(root);
    const outside = path.join(tempDir(), "copy-of-our-lock");
    writeFileSync(outside, lock.content);
    unlinkSync(lockPath(root));
    symlinkSync(outside, lockPath(root));
    chmodTo(path.join(root, ".capdesk"), 0o300);
    releaseLock(lock);
    restoreModes();
    expect(lstatSync(lockPath(root)).isSymbolicLink()).toBe(true);
    expect(readlinkSync(lockPath(root))).toBe(outside);
    expect(readFileSync(outside, "utf8")).toBe(lock.content);
  });

  it("the root at 0300: a second release after another process took the lock keeps theirs", () => {
    const root = makeBook();
    const lock = taken(root);
    chmodTo(root, 0o300);
    releaseLock(lock);
    const theirs = '{"host":"test-host","pid":1}\n';
    writeFileSync(lockPath(root), theirs);
    releaseLock(lock);
    restoreModes();
    expect(readFileSync(lockPath(root), "utf8")).toBe(theirs);
  });
});

describe("CAP-090 QE: takeLock and the stale judgment keep the book read alone (ADR-0004)", () => {
  it("the root at 0300: a stale lock of this host is not broken (BOOK_LOCKED, no LOCK_BROKEN), bytes unchanged", () => {
    const root = makeBook();
    const stale = `{"host":"${HOST}","pid":${String(deadPid())}}\n`;
    writeFileSync(lockPath(root), stale);
    chmodTo(root, 0o300);
    const got = takeLock(root, HOST, process.pid);
    restoreModes();
    expect(got).toMatchObject({ ok: false, errors: [{ code: "BOOK_LOCKED" }] });
    expect(readFileSync(lockPath(root), "utf8")).toBe(stale);
    expect(existsSync(guardPath(root))).toBe(false);
  });

  it("the root at 0300: a write meets a stale lock with BOOK_LOCKED and leaves it", () => {
    const root = makeBook();
    const stale = `{"host":"${HOST}","pid":${String(deadPid())}}\n`;
    writeFileSync(lockPath(root), stale);
    const ctx: WriteContext = {
      command: "test cap090-qe",
      profile: "interactive",
      run: null,
      now: NOW,
      pid: process.pid,
      host: HOST,
    };
    chmodTo(root, 0o300);
    const got = applyChanges(root, ctx, () => new Map());
    restoreModes();
    expect(got.ok).toBe(false);
    if (got.ok) return;
    expect(got.errors.map((e) => e.code)).toContain("BOOK_LOCKED");
    expect(got.warnings.map((w) => w.code)).not.toContain("LOCK_BROKEN");
    expect(readFileSync(lockPath(root), "utf8")).toBe(stale);
  });

  it("the root at 0300: a lock of a live pid gives BOOK_LOCKED, bytes unchanged", () => {
    const root = makeBook();
    const live = `{"host":"${HOST}","pid":${String(process.ppid)}}\n`;
    writeFileSync(lockPath(root), live);
    chmodTo(root, 0o300);
    const got = takeLock(root, HOST, process.pid);
    restoreModes();
    expect(got).toMatchObject({ ok: false, errors: [{ code: "BOOK_LOCKED" }] });
    expect(readFileSync(lockPath(root), "utf8")).toBe(live);
  });

  it("normal modes: a stale lock is still broken with LOCK_BROKEN (control)", () => {
    const root = makeBook();
    writeFileSync(
      lockPath(root),
      `{"host":"${HOST}","pid":${String(deadPid())}}\n`,
    );
    const got = takeLock(root, HOST, process.pid);
    expect(got).toMatchObject({
      ok: true,
      warnings: [{ code: "LOCK_BROKEN" }],
    });
    if (got.ok) releaseLock(got.lock);
    expect(existsSync(lockPath(root))).toBe(false);
  });
});
