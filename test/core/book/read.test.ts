// CAP-015 T1: the book read primitives (ADR-0004 gf-arch24 item 2). lstat only,
// O_RDONLY|O_NONBLOCK|O_NOFOLLOW then fstat; a link is never followed.
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import {
  chmodSync,
  mkdirSync,
  mkdtempSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { listDir, readBookFile } from "../../../src/core/book/read.js";

const isRoot = process.getuid?.() === 0;
let root = "";
let outside = "";

beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), "capdesk-read-"));
  outside = mkdtempSync(join(tmpdir(), "capdesk-read-out-"));
  mkdirSync(join(root, "positions"));
});
afterEach(() => {
  rmSync(root, { recursive: true, force: true });
  rmSync(outside, { recursive: true, force: true });
});

const hex = (b: Uint8Array) => createHash("sha256").update(b).digest("hex");

describe("readBookFile", () => {
  it("gives a regular file's bytes and its sha256", () => {
    const bytes = Buffer.from("schema: 1\n");
    writeFileSync(join(root, "positions", "f.yaml"), bytes);
    const r = readBookFile(root, "positions/f.yaml");
    expect(r).toEqual({
      ok: true,
      bytes: new Uint8Array(bytes),
      sha256: `sha256:${hex(bytes)}`,
    });
  });

  it("hashes a file larger than one read chunk in full", () => {
    const bytes = Buffer.alloc(300000, 7);
    bytes[299999] = 1;
    writeFileSync(join(root, "big"), bytes);
    const r = readBookFile(root, "big");
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(Buffer.from(r.bytes).equals(bytes)).toBe(true);
    expect(r.sha256).toBe(`sha256:${hex(bytes)}`);
  });

  it("reads an empty file", () => {
    writeFileSync(join(root, "empty"), "");
    const r = readBookFile(root, "empty");
    expect(r.ok && r.bytes.length).toBe(0);
  });

  it("gives not-regular for a symlink to a regular file, never following it", () => {
    writeFileSync(join(outside, "real"), "x");
    symlinkSync(join(outside, "real"), join(root, "positions", "l.yaml"));
    expect(readBookFile(root, "positions/l.yaml")).toEqual({
      ok: false,
      reason: "not-regular",
    });
  });

  it("gives not-regular for a dangling symlink", () => {
    symlinkSync(join(outside, "nothing"), join(root, "dangling"));
    expect(readBookFile(root, "dangling")).toEqual({
      ok: false,
      reason: "not-regular",
    });
  });

  it("gives not-regular for a FIFO in place, and for a symlink to one, without hanging", () => {
    execFileSync("mkfifo", [join(root, "fifo")]);
    symlinkSync(join(root, "fifo"), join(root, "to-fifo"));
    expect(readBookFile(root, "fifo")).toEqual({
      ok: false,
      reason: "not-regular",
    });
    expect(readBookFile(root, "to-fifo")).toEqual({
      ok: false,
      reason: "not-regular",
    });
  });

  it("gives not-regular for a directory", () => {
    expect(readBookFile(root, "positions")).toEqual({
      ok: false,
      reason: "not-regular",
    });
  });

  it("gives missing for a file below a symlinked directory", () => {
    mkdirSync(join(outside, "positions"));
    writeFileSync(join(outside, "positions", "f.yaml"), "x");
    symlinkSync(join(outside, "positions"), join(root, "linked"));
    expect(readBookFile(root, "linked/f.yaml")).toEqual({
      ok: false,
      reason: "missing",
    });
  });

  it("gives missing for a file below a regular file", () => {
    writeFileSync(join(root, "plain"), "x");
    expect(readBookFile(root, "plain/f.yaml")).toEqual({
      ok: false,
      reason: "missing",
    });
  });

  it("gives missing for a missing file and a missing parent", () => {
    expect(readBookFile(root, "positions/none.yaml")).toEqual({
      ok: false,
      reason: "missing",
    });
    expect(readBookFile(root, "nodir/none.yaml")).toEqual({
      ok: false,
      reason: "missing",
    });
  });

  it("gives missing for a name that differs only in letter case", () => {
    writeFileSync(join(root, "positions", "F.yaml"), "x");
    expect(readBookFile(root, "positions/f.yaml")).toEqual({
      ok: false,
      reason: "missing",
    });
    mkdirSync(join(root, "Upper"));
    writeFileSync(join(root, "Upper", "g"), "x");
    expect(readBookFile(root, "upper/g")).toEqual({
      ok: false,
      reason: "missing",
    });
  });

  it.skipIf(isRoot)(
    "gives unreadable with an ASCII errno for a file it cannot open",
    () => {
      writeFileSync(join(root, "locked"), "x");
      chmodSync(join(root, "locked"), 0o000);
      expect(readBookFile(root, "locked")).toEqual({
        ok: false,
        reason: "unreadable",
        errno: "EACCES",
      });
    },
  );

  it.skipIf(isRoot)(
    "gives unreadable for a file in a directory it cannot list",
    () => {
      mkdirSync(join(root, "shut"));
      writeFileSync(join(root, "shut", "f"), "x");
      chmodSync(join(root, "shut"), 0o000);
      try {
        expect(readBookFile(root, "shut/f")).toEqual({
          ok: false,
          reason: "unreadable",
          errno: "EACCES",
        });
      } finally {
        chmodSync(join(root, "shut"), 0o755);
      }
    },
  );

  it.each(["", "/abs", "a//b", "./a", "a/../b", "a/.", "a\0b"])(
    "throws on the malformed relative path %j",
    (rel) => {
      expect(() => readBookFile(root, rel)).toThrow(TypeError);
    },
  );
});

describe("listDir", () => {
  it("lists entries with their lstat kind, sorted by code unit", () => {
    writeFileSync(join(root, "positions", "b"), "x");
    writeFileSync(join(root, "positions", "B"), "x");
    mkdirSync(join(root, "positions", "a-dir"));
    execFileSync("mkfifo", [join(root, "positions", "fifo")]);
    mkdirSync(join(outside, "sub"));
    writeFileSync(join(outside, "sub", "inner"), "x");
    symlinkSync(join(outside, "sub"), join(root, "positions", "link"));
    expect(listDir(root, "positions")).toEqual({
      ok: true,
      entries: [
        { name: "B", kind: "file" },
        { name: "a-dir", kind: "dir" },
        { name: "b", kind: "file" },
        { name: "fifo", kind: "other" },
        { name: "link", kind: "symlink" },
      ],
    });
  });

  it("lists the root itself for an empty path", () => {
    const r = listDir(root, "");
    expect(r).toEqual({
      ok: true,
      entries: [{ name: "positions", kind: "dir" }],
    });
  });

  it("gives not-dir for a symlinked directory and does not descend", () => {
    mkdirSync(join(outside, "positions"));
    writeFileSync(join(outside, "positions", "0001-x.yaml"), "x");
    rmSync(join(root, "positions"), { recursive: true });
    symlinkSync(join(outside, "positions"), join(root, "positions"));
    expect(listDir(root, "positions")).toEqual({
      ok: false,
      reason: "not-dir",
    });
  });

  it("gives not-dir for a regular file and missing for an absent directory", () => {
    writeFileSync(join(root, "plain"), "x");
    expect(listDir(root, "plain")).toEqual({ ok: false, reason: "not-dir" });
    expect(listDir(root, "absent")).toEqual({ ok: false, reason: "missing" });
    expect(listDir(root, "absent/deeper")).toEqual({
      ok: false,
      reason: "missing",
    });
  });

  it("gives missing for a directory below a symlinked directory", () => {
    mkdirSync(join(outside, "deep", "positions"), { recursive: true });
    symlinkSync(join(outside, "deep"), join(root, "deep"));
    expect(listDir(root, "deep/positions")).toEqual({
      ok: false,
      reason: "missing",
    });
  });

  it.skipIf(isRoot)("gives unreadable for a directory it cannot list", () => {
    chmodSync(join(root, "positions"), 0o000);
    try {
      expect(listDir(root, "positions")).toEqual({
        ok: false,
        reason: "unreadable",
        errno: "EACCES",
      });
    } finally {
      chmodSync(join(root, "positions"), 0o755);
    }
  });
});
