import { execFileSync } from "node:child_process";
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
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import {
  INPUT_FILE_MAX_BYTES,
  readInputFile,
} from "../../../src/core/book/input-file.js";

// CAP-057, ADR-0026 "Reading an input file". Every file is made at runtime.
const MAX = 1048576;
const RSS_LIMIT = 200 * 1024 * 1024;
const isRoot = process.getuid?.() === 0;

let dir = "";
beforeAll(() => {
  dir = mkdtempSync(join(tmpdir(), "capdesk-input-file-"));
});
afterAll(() => {
  rmSync(dir, { recursive: true, force: true });
});

/** A path under the temp folder and the distinct text a caller would have typed. */
function target(name: string): { abs: string; given: string } {
  return { abs: join(dir, name), given: `in/ZQXJ-${name}.bin` };
}

function pattern(size: number): Buffer {
  const buf = Buffer.alloc(size);
  for (let i = 0; i < size; i++) buf[i] = (i * 31 + 7) % 251;
  return buf;
}

/** Every refusal is exactly one problem shaped by criterion 5. */
function expectRefusal(
  result: ReturnType<typeof readInputFile>,
  code: string,
  abs: string,
  given: string,
) {
  expect(result.ok).toBe(false);
  if (result.ok) return;
  const problem = result.error;
  expect(problem.code).toBe(code);
  expect(problem.file).toBe(given);
  expect(Object.hasOwn(problem, "line")).toBe(false);
  expect(Object.hasOwn(problem, "field")).toBe(false);
  expect(problem.message).not.toContain(given);
  expect(problem.message).not.toContain(abs);
  expect(problem.message).not.toContain("ZQXJ");
  expect(problem.message).toMatch(/^[\x20-\x7e]*$/);
  expect(problem.hint).toBeTruthy();
}

describe("readInputFile", () => {
  it("fixes the cap at 1048576 bytes", () => {
    expect(INPUT_FILE_MAX_BYTES).toBe(MAX);
  });

  it("refuses a FIFO without hanging, RSS under 200 MB (criterion 1)", () => {
    const { abs, given } = target("fifo");
    execFileSync("mkfifo", [abs]);
    const result = readInputFile(abs, given);
    expectRefusal(result, "INPUT_FILE_NOT_REGULAR", abs, given);
    expect(process.memoryUsage().rss).toBeLessThan(RSS_LIMIT);
  });

  it("refuses /dev/zero, RSS under 200 MB (criterion 1)", () => {
    const given = "in/ZQXJ-zero.bin";
    const result = readInputFile("/dev/zero", given);
    expectRefusal(result, "INPUT_FILE_NOT_REGULAR", "/dev/zero", given);
    expect(process.memoryUsage().rss).toBeLessThan(RSS_LIMIT);
  });

  it("returns a file of exactly 1048576 bytes whole (criterion 2)", () => {
    const { abs, given } = target("exact");
    const bytes = pattern(MAX);
    writeFileSync(abs, bytes);
    const result = readInputFile(abs, given);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.bytes.length).toBe(MAX);
    expect(result.bytes.equals(bytes)).toBe(true);
  });

  it("refuses 1048577 bytes as too large, hint says 1048576 (criterion 2)", () => {
    const { abs, given } = target("big");
    writeFileSync(abs, Buffer.alloc(MAX + 1, "ZQXJ"));
    const result = readInputFile(abs, given);
    expectRefusal(result, "INPUT_FILE_TOO_LARGE", abs, given);
    if (result.ok) return;
    expect(result.error.hint).toContain("1048576");
  });

  it("returns 0 bytes for an empty regular file", () => {
    const { abs, given } = target("empty");
    writeFileSync(abs, "");
    const result = readInputFile(abs, given);
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.bytes.length).toBe(0);
  });

  it("follows a symlink to a regular file (criterion 3)", () => {
    const real = target("real");
    const link = target("link");
    const bytes = Buffer.from("symbol,qty\nAAA,1\n");
    writeFileSync(real.abs, bytes);
    symlinkSync(real.abs, link.abs);
    const result = readInputFile(link.abs, link.given);
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.bytes.equals(bytes)).toBe(true);
  });

  describe("faults (criterion 4)", () => {
    it("refuses a folder as not regular", () => {
      const { abs, given } = target("folder");
      mkdirSync(abs);
      expectRefusal(
        readInputFile(abs, given),
        "INPUT_FILE_NOT_REGULAR",
        abs,
        given,
      );
    });

    it("reports a missing path as unreadable, ENOENT", () => {
      const { abs, given } = target("missing");
      const result = readInputFile(abs, given);
      expectRefusal(result, "INPUT_FILE_UNREADABLE", abs, given);
      if (!result.ok) expect(result.error.message).toContain("ENOENT");
    });

    it("reports a path through a regular file as unreadable, ENOTDIR", () => {
      const file = target("plain");
      writeFileSync(file.abs, "x");
      const abs = join(file.abs, "b");
      const given = "in/ZQXJ-plain/b";
      const result = readInputFile(abs, given);
      expectRefusal(result, "INPUT_FILE_UNREADABLE", abs, given);
      if (!result.ok) expect(result.error.message).toContain("ENOTDIR");
    });

    it("reports a symlink loop as unreadable, ELOOP", () => {
      const x = target("loop-x");
      const y = target("loop-y");
      symlinkSync(y.abs, x.abs);
      symlinkSync(x.abs, y.abs);
      const result = readInputFile(x.abs, x.given);
      expectRefusal(result, "INPUT_FILE_UNREADABLE", x.abs, x.given);
      if (!result.ok) expect(result.error.message).toContain("ELOOP");
    });

    it.skipIf(isRoot)("reports a mode 000 file as unreadable, EACCES", () => {
      const { abs, given } = target("locked");
      writeFileSync(abs, "x");
      chmodSync(abs, 0o000);
      const result = readInputFile(abs, given);
      expectRefusal(result, "INPUT_FILE_UNREADABLE", abs, given);
      if (!result.ok) expect(result.error.message).toContain("EACCES");
    });
  });
});

// CAP-057 security finding F1: the returned bytes must not share a backing store
// with the 1 MiB + 1 scratch buffer, or `.buffer` exposes an earlier file's bytes.
describe("readInputFile backing store (F1)", () => {
  function expectExactBacking(bytes: Buffer, size: number) {
    expect(bytes.length).toBe(size);
    expect(bytes.byteOffset).toBe(0);
    expect(bytes.buffer.byteLength).toBe(bytes.length);
  }

  it("returns a small file in an exact-size backing store", () => {
    const { abs, given } = target("f1-small.bin");
    writeFileSync(abs, Buffer.from("abc"));
    const result = readInputFile(abs, given);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expectExactBacking(result.bytes, 3);
    expect(result.bytes.toString()).toBe("abc");
  });

  it("returns an empty file in an exact-size backing store", () => {
    const { abs, given } = target("f1-empty.bin");
    writeFileSync(abs, "");
    const result = readInputFile(abs, given);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expectExactBacking(result.bytes, 0);
  });

  it("returns a file of exactly the cap in an exact-size backing store", () => {
    const { abs, given } = target("f1-cap.bin");
    const want = pattern(MAX);
    writeFileSync(abs, want);
    const result = readInputFile(abs, given);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expectExactBacking(result.bytes, MAX);
    expect(result.bytes.equals(want)).toBe(true);
  });
});
