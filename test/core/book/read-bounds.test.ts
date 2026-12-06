// CAP-067 T3: readBookFile's read bound (ADR-0006 gf-arch32; ADR-0004 gf-arch24
// item 2). At most the bound plus 1 bytes are read; a larger file is "too-large"
// with no bytes and no hash. Fixtures are written at test time, never committed.
import { createHash } from "node:crypto";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  readBookFile,
  VERSION_FILE_MAX_BYTES,
} from "../../../src/core/book/read.js";

let root = "";
beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), "capdesk-read-bounds-"));
  mkdirSync(join(root, "positions"));
});
afterEach(() => {
  rmSync(root, { recursive: true, force: true });
});

const REL = "positions/f.yaml";
const hex = (b: Uint8Array) => createHash("sha256").update(b).digest("hex");

/** The result with any bytes replaced by their count: a failure never diffs megabytes. */
const outcome = (r: ReturnType<typeof readBookFile>) =>
  r.ok ? { ok: true, size: r.bytes.length } : r;

/** Writes `n` bytes of a repeating pattern at REL; returns them. */
function writeSized(n: number): Buffer {
  const bytes = Buffer.alloc(n);
  for (let i = 0; i < n; i++) bytes[i] = 0x61 + (i % 26);
  writeFileSync(join(root, REL), bytes);
  return bytes;
}

describe("readBookFile with a bound", () => {
  // 65546 crosses the 65536-byte chunk edge: the multi-chunk path.
  for (const n of [1000, 65536 + 10]) {
    it(`reads a file of exactly the bound (${n}) with its sha256`, () => {
      const bytes = writeSized(n);
      const r = readBookFile(root, REL, n);
      expect(r).toEqual({
        ok: true,
        bytes: new Uint8Array(bytes),
        sha256: `sha256:${hex(bytes)}`,
      });
    });

    it(`refuses a file of the bound plus 1 (${n + 1}): no bytes, no hash`, () => {
      writeSized(n + 1);
      const r = outcome(readBookFile(root, REL, n));
      expect(r).toEqual({ ok: false, reason: "too-large" });
      expect(Object.keys(r).sort()).toEqual(["ok", "reason"]);
    });

    it(`refuses a file of 10 times the bound plus 3 (${10 * n + 3})`, () => {
      writeSized(10 * n + 3);
      expect(outcome(readBookFile(root, REL, n))).toEqual({
        ok: false,
        reason: "too-large",
      });
    });
  }

  it("an empty file is ok under a bound of 0; 1 byte is too large", () => {
    writeFileSync(join(root, REL), "");
    expect(readBookFile(root, REL, 0)).toMatchObject({ ok: true });
    writeFileSync(join(root, REL), "x");
    expect(outcome(readBookFile(root, REL, 0))).toEqual({
      ok: false,
      reason: "too-large",
    });
  });
});

describe("the default bound (VERSION_FILE_MAX_BYTES)", () => {
  it("is 16777216", () => {
    expect(VERSION_FILE_MAX_BYTES).toBe(16777216);
  });

  it("refuses a file of 16777217 bytes with no third argument", () => {
    writeFileSync(join(root, REL), Buffer.alloc(16777217, 0x61));
    expect(outcome(readBookFile(root, REL))).toEqual({
      ok: false,
      reason: "too-large",
    });
  });
});
