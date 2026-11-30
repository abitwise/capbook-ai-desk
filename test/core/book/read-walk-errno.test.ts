// CAP-008 fix round, gap 1 (Tech Lead amendment 78ba28ac, T1-A; ADR-0004
// gf-arch24 item 2): an entry whose lstat fails with an errno other than ENOENT
// is reported, never dropped. walkBook yields it with kind "other" and the
// errno; readBookFile and hashBookFile give "unreadable" with the errno. node:fs
// is wrapped: a test can make the lstat of one exact path throw. Fixtures are
// synthetic temp dirs; every chmod is restored in afterEach.
import { chmodSync, mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

type RealFs = typeof import("node:fs");

const rec = vi.hoisted(() => ({
  /** The lstat of exactly `path` throws `error`. */
  fault: undefined as { path: string; error: unknown } | undefined,
}));

vi.mock("node:fs", async (importOriginal) => {
  const real = await importOriginal<RealFs>();
  const wrapped = {
    ...real,
    lstatSync: ((p: string, ...rest: unknown[]) => {
      if (rec.fault !== undefined && String(p) === rec.fault.path) {
        throw rec.fault.error;
      }
      return real.lstatSync(p, ...(rest as []));
    }) as RealFs["lstatSync"],
  };
  return { ...wrapped, default: wrapped };
});

const { hashBookFile, readBookFile, walkBook } =
  await import("../../../src/core/book/read.js");
const { tempDir } = await import("../../helpers/book.js");

const isRoot = process.getuid?.() === 0;
const LF = "\n";
const FORGED = `a${LF}capdesk: OK: forged`;
const WALK = {
  skip: [".git", ".capdesk/scratch"],
  listOnly: [".capdesk/lock"],
};

/** Directories whose mode a test changed; restored to 0700 after each test. */
const chmodded: string[] = [];

beforeEach(() => {
  rec.fault = undefined;
});

// Registered after the helper's afterEach, so it runs first (hooks stack) and
// the temp dirs can be removed.
afterEach(() => {
  for (const dir of chmodded.splice(0)) chmodSync(dir, 0o700);
});

function write(root: string, rel: string, data: string): void {
  mkdirSync(path.dirname(path.join(root, rel)), { recursive: true });
  writeFileSync(path.join(root, rel), data);
}

function chmodDir(dir: string, mode: number): void {
  chmodSync(dir, mode);
  chmodded.push(dir);
}

const errorWith = (code: unknown) =>
  Object.assign(new Error(FORGED), { code }) as Error;

/** A book with notes/secret.txt and notes at mode 0644: listable, not searchable. */
function unsearchable(): string {
  const root = tempDir();
  write(root, "notes/secret.txt", "s\n");
  chmodDir(path.join(root, "notes"), 0o644);
  return root;
}

describe("walkBook reports an entry whose lstat fails (gap 1, T1-A)", () => {
  it.skipIf(isRoot)(
    "yields notes (a dir, no errno) and notes/secret.txt as kind other with EACCES in a 0644 directory",
    () => {
      const root = unsearchable();
      expect(walkBook(root, WALK)).toEqual([
        {
          path: "notes",
          raw: Buffer.from("notes"),
          utf8: true,
          kind: "dir",
        },
        {
          path: "notes/secret.txt",
          raw: Buffer.from("notes/secret.txt"),
          utf8: true,
          kind: "other",
          errno: "EACCES",
        },
      ]);
    },
  );

  it("yields u.txt as kind other with EIO, drops it on ENOENT, and gives UNKNOWN for a code that is not an ASCII errno", () => {
    const root = tempDir();
    write(root, "u.txt", "u\n");
    const at = path.join(root, "u.txt");
    rec.fault = { path: at, error: errorWith("EIO") };
    const eio = walkBook(root, WALK);
    expect(eio).toEqual([
      {
        path: "u.txt",
        raw: Buffer.from("u.txt"),
        utf8: true,
        kind: "other",
        errno: "EIO",
      },
    ]);
    rec.fault = { path: at, error: errorWith("ENOENT") };
    expect(walkBook(root, WALK)).toEqual([]);
    rec.fault = { path: at, error: errorWith(`E${LF}X`) };
    const unknown = walkBook(root, WALK);
    expect(unknown.map((e) => [e.path, e.kind, e.errno])).toEqual([
      ["u.txt", "other", "UNKNOWN"],
    ]);
    expect(JSON.stringify([eio, unknown])).not.toContain("forged");
  });
});

describe("readBookFile and hashBookFile give unreadable on a failed lstat (gap 1, T1-A)", () => {
  it.skipIf(isRoot)(
    "gives unreadable EACCES for notes/secret.txt in a 0644 directory",
    () => {
      const root = unsearchable();
      const want = { ok: false, reason: "unreadable", errno: "EACCES" };
      expect(hashBookFile(root, "notes/secret.txt")).toEqual(want);
      expect(readBookFile(root, "notes/secret.txt")).toEqual(want);
    },
  );

  it("gives unreadable EIO for an lstat EIO, and missing for an lstat ENOENT", () => {
    const root = tempDir();
    write(root, "notes/secret.txt", "s\n");
    const at = path.join(root, "notes", "secret.txt");
    rec.fault = { path: at, error: errorWith("EIO") };
    const eio = { ok: false, reason: "unreadable", errno: "EIO" };
    expect(hashBookFile(root, "notes/secret.txt")).toEqual(eio);
    expect(readBookFile(root, "notes/secret.txt")).toEqual(eio);
    rec.fault = { path: at, error: errorWith("ENOENT") };
    expect(hashBookFile(root, "notes/secret.txt")).toEqual({
      ok: false,
      reason: "missing",
    });
    expect(readBookFile(root, "notes/secret.txt")).toEqual({
      ok: false,
      reason: "missing",
    });
  });
});
