// CAP-009 C4-T11: readBookFile's one-copy read when the file is longer than its
// fstat size said (it grew after the fstat). node:fs is wrapped pass-through:
// fstatSync reports a chosen smaller size for the flagged fd's file, so the
// buffer must grow; the bytes, the hash and the maxBytes bound stay exact.
import { createHash } from "node:crypto";
import { writeFileSync } from "node:fs";
import path from "node:path";
import { beforeEach, describe, expect, it, vi } from "vitest";

type RealFs = typeof import("node:fs");

const seam = vi.hoisted(() => ({ size: undefined as number | undefined }));

vi.mock("node:fs", async (importOriginal) => {
  const real = await importOriginal<RealFs>();
  const wrapped = {
    ...real,
    fstatSync: ((fd: number, ...rest: unknown[]) => {
      const stats = real.fstatSync(fd, ...(rest as []));
      if (seam.size !== undefined && stats.isFile()) stats.size = seam.size;
      return stats;
    }) as RealFs["fstatSync"],
  };
  return { ...wrapped, default: wrapped };
});

const { readBookFile } = await import("../../../src/core/book/read.js");
const { tempDir } = await import("../../helpers/book.js");

beforeEach(() => {
  seam.size = undefined;
});

const sha = (b: Uint8Array) =>
  `sha256:${createHash("sha256").update(b).digest("hex")}`;

describe("readBookFile on a file longer than its fstat size", () => {
  it.each([
    ["0 bytes", 0],
    ["1 byte", 1],
    ["100000 bytes short", 200_000],
  ])(
    "an fstat size %s grows the buffer and returns the exact bytes",
    (_, size) => {
      const root = tempDir();
      const bytes = Buffer.alloc(300_000);
      for (let i = 0; i < bytes.length; i++) bytes[i] = i % 251;
      writeFileSync(path.join(root, "f.yaml"), bytes);
      seam.size = size;
      const r = readBookFile(root, "f.yaml", 1_000_000);
      expect(r.ok).toBe(true);
      if (!r.ok) return;
      expect(Buffer.from(r.bytes).equals(bytes)).toBe(true);
      expect(r.sha256).toBe(sha(bytes));
    },
  );

  it("the bound still holds: a file past maxBytes is too-large however small fstat says it is", () => {
    const root = tempDir();
    writeFileSync(path.join(root, "f.yaml"), Buffer.alloc(70_000, 0x61));
    seam.size = 0;
    expect(readBookFile(root, "f.yaml", 69_999)).toEqual({
      ok: false,
      reason: "too-large",
    });
    const exact = readBookFile(root, "f.yaml", 70_000);
    expect(exact.ok && exact.bytes.length).toBe(70_000);
  });
});
