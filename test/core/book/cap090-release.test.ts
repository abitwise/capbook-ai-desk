// CAP-090 (ADR-0004 gf-arch55, step 6): a write that cannot list the book root
// or .capdesk leaves no lock behind. When the book read of the lock is
// "unreadable", releaseLock reads it once more with no listing and removes it
// only when the bytes are exactly ours; anything else keeps the lock (NFR-14).
// Real kernel, no fs seam. The suite refuses to run as root
// (test/helpers/no-root.ts), so the chmod cases always run; every mode is
// restored in afterEach, before the temp books are removed.
import {
  chmodSync,
  cpSync,
  existsSync,
  lstatSync,
  mkdirSync,
  readFileSync,
  readlinkSync,
  renameSync,
  rmSync,
  symlinkSync,
  unlinkSync,
  writeFileSync,
} from "node:fs";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { releaseLock, takeLock } from "../../../src/core/book/lock.js";
import {
  applyChanges,
  type Build,
  type WriteContext,
} from "../../../src/core/book/writer.js";
import { HOST, makeBook, NOW, tempDir } from "../../helpers/book.js";
import { fullSnapshot } from "../../helpers/doctor.js";

const ctx: WriteContext = {
  command: "test cap090",
  profile: "interactive",
  run: null,
  now: NOW,
  pid: process.pid,
  host: HOST,
};
const writeX: Build = () =>
  new Map([["x.txt", new TextEncoder().encode("x\n")]]);

/** Directories whose mode a test changed, with the mode they had; last set first. */
const chmodded: [string, number][] = [];

// Registered after the helpers' afterEach, so it runs first and the temp books
// can be removed.
afterEach(() => {
  for (const [dir, mode] of chmodded.splice(0).reverse()) chmodSync(dir, mode);
});

function chmodDir(dir: string, mode: number): void {
  chmodded.push([dir, lstatSync(dir).mode & 0o7777]);
  chmodSync(dir, mode);
}

function restoreModes(): void {
  for (const [dir, mode] of chmodded.splice(0).reverse()) chmodSync(dir, mode);
}

const lockPath = (root: string) => path.join(root, ".capdesk/lock");

/** The full snapshot with the mtime of `.capdesk` blanked: the lock is created and removed there. */
function snap(root: string): Record<string, string> {
  const s = fullSnapshot(root);
  s[".capdesk"] = (s[".capdesk"] ?? "").replace(/mtime=\S+/, "mtime=*");
  return s;
}

function taken(root: string) {
  const t = takeLock(root, HOST, process.pid);
  if (!t.ok) throw new Error("takeLock refused");
  return t.lock;
}

const MODES: [string, (root: string) => void][] = [
  ["the root at 0100", (root) => chmodDir(root, 0o100)],
  [".capdesk at 0300", (root) => chmodDir(path.join(root, ".capdesk"), 0o300)],
];

describe("CAP-090 c1 and c2: a refused write leaves no lock, and the next write works", () => {
  for (const [name, setMode] of MODES) {
    it(`${name}: refused with EACCES, no lock left, the book unchanged, then a second write succeeds`, () => {
      const root = makeBook();
      const before = snap(root);
      setMode(root);

      const refused = applyChanges(root, ctx, writeX);
      restoreModes();

      expect(refused.ok).toBe(false);
      if (refused.ok) return;
      const codes = refused.errors.map((e) => e.code);
      expect(refused.errors.some((e) => e.message.includes("EACCES"))).toBe(
        true,
      );
      for (const code of ["BOOK_LOCKED", "LOCK_BROKEN", "INTERNAL_ERROR"]) {
        expect(codes).not.toContain(code);
      }
      expect(existsSync(lockPath(root))).toBe(false);
      expect(snap(root)).toEqual(before);

      // c2: the same process (same pid and host) writes again.
      const second = applyChanges(root, ctx, writeX);
      expect(second.ok).toBe(true);
      if (!second.ok) return;
      expect(second.warnings.map((w) => w.code)).not.toContain("LOCK_BROKEN");
      expect(existsSync(lockPath(root))).toBe(false);
    });
  }
});

describe("CAP-090 c3: at root 0300 the release removes only a lock that holds exactly our bytes, through no link", () => {
  it("guard: our own regular lock is removed", () => {
    const root = makeBook();
    const lock = taken(root);
    chmodDir(root, 0o300);
    releaseLock(lock);
    restoreModes();
    expect(existsSync(lockPath(root))).toBe(false);
  });

  it("a lock whose bytes are not ours: kept, bytes unchanged", () => {
    const root = makeBook();
    const lock = taken(root);
    const other = '{"host":"test-host","pid":1}\n';
    writeFileSync(lockPath(root), other);
    chmodDir(root, 0o300);
    releaseLock(lock);
    restoreModes();
    expect(readFileSync(lockPath(root), "utf8")).toBe(other);
  });

  it("a lock swapped for a link to an outside file holding our exact bytes: link and file kept", () => {
    const root = makeBook();
    const lock = taken(root);
    const outside = path.join(tempDir(), "copy-of-our-lock");
    writeFileSync(outside, lock.content);
    unlinkSync(lockPath(root));
    symlinkSync(outside, lockPath(root));
    chmodDir(root, 0o300);
    releaseLock(lock);
    restoreModes();
    expect(lstatSync(lockPath(root)).isSymbolicLink()).toBe(true);
    expect(readlinkSync(lockPath(root))).toBe(outside);
    expect(readFileSync(outside, "utf8")).toBe(lock.content);
  });

  it(".capdesk swapped for a link to an outside copy holding our lock: link and the outside lock kept", () => {
    const root = makeBook();
    const lock = taken(root);
    const copy = path.join(tempDir(), "capdesk-copy");
    cpSync(path.join(root, ".capdesk"), copy, { recursive: true });
    const aside = path.join(tempDir(), "capdesk-aside");
    renameSync(path.join(root, ".capdesk"), aside);
    symlinkSync(copy, path.join(root, ".capdesk"));
    const before = fullSnapshot(copy);
    chmodDir(root, 0o300);
    releaseLock(lock);
    restoreModes();
    expect(lstatSync(path.join(root, ".capdesk")).isSymbolicLink()).toBe(true);
    expect(fullSnapshot(copy)).toEqual(before);
    expect(readFileSync(path.join(copy, "lock"), "utf8")).toBe(lock.content);
    rmSync(aside, { recursive: true, force: true });
  });

  it("a lock swapped for a directory or an oversized file: kept", () => {
    const rootA = makeBook();
    const lockA = taken(rootA);
    unlinkSync(lockPath(rootA));
    mkdirSync(lockPath(rootA));
    chmodDir(rootA, 0o300);
    releaseLock(lockA);
    restoreModes();
    expect(lstatSync(lockPath(rootA)).isDirectory()).toBe(true);

    const rootB = makeBook();
    const lockB = taken(rootB);
    const big = `${lockB.content}${"x".repeat(5000)}`;
    writeFileSync(lockPath(rootB), big);
    chmodDir(rootB, 0o300);
    releaseLock(lockB);
    restoreModes();
    expect(readFileSync(lockPath(rootB), "utf8")).toBe(big);
  });
});
