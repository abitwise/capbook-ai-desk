// CAP-129 criterion 1 (G-QE3-1): the out-of-band scan lists each folder once.
// Each ledgered file is hashed from the walk's one listing (hashListedFile,
// ADR-0006 gf-arch41), so prices/ is listed once and the scan's listings do not
// grow with the number of ledgered prices files. node:fs is wrapped only to
// count readdirSync calls; every call goes to the real function.
import { writeFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it, vi } from "vitest";

type RealFs = typeof import("node:fs");

const h = vi.hoisted(() => ({ on: false, listed: [] as string[] }));

vi.mock("node:fs", async (importOriginal) => {
  const real = await importOriginal<RealFs>();
  const wrapped = {
    ...real,
    readdirSync: ((p: Parameters<RealFs["readdirSync"]>[0], o?: unknown) => {
      if (h.on) h.listed.push(Buffer.isBuffer(p) ? p.toString() : String(p));
      return (real.readdirSync as (a: unknown, b?: unknown) => unknown)(p, o);
    }) as RealFs["readdirSync"],
  };
  return { ...wrapped, default: wrapped };
});

const { outOfBandScan } = await import("../../../src/core/book/doctor.js");
const { hashBookFile, hashListedFile } =
  await import("../../../src/core/book/read.js");
const { tempDir } = await import("../../helpers/book.js");
const { close, computeBook, inst, policyOf, pos, putPrices } =
  await import("../../helpers/compute-book.js");

/** `n` consecutive dates ending at AS_OF, ascending. */
const datesBefore = (n: number): string[] =>
  Array.from({ length: n }, (_, i) =>
    new Date(Date.UTC(2026, 10, 27 - (n - 1 - i))).toISOString().slice(0, 10),
  );

function bookWith(n: number): string {
  const root = computeBook({
    policy: policyOf([["core", 1]]),
    instruments: [inst("X", "core")],
    positions: [pos("X", "10")],
  });
  datesBefore(n).forEach((d, i) =>
    putPrices(root, d, { closes: [close("X", `${i + 1}.00`)], fx: [] }),
  );
  return root;
}

function scanListings(root: string): {
  findings: number;
  prices: number;
  total: number;
} {
  h.listed = [];
  h.on = true;
  let findings;
  try {
    findings = outOfBandScan(root).findings.length;
  } finally {
    h.on = false;
  }
  const prices = path.join(root, "prices");
  return {
    findings,
    prices: h.listed.filter((p) => p === prices).length,
    total: h.listed.length,
  };
}

describe("CAP-129 criterion 1: the scan lists each folder once", () => {
  it("lists prices/ exactly once with 64 ledgered prices files, and no more folders than with 1", () => {
    const one = scanListings(bookWith(1));
    const many = scanListings(bookWith(64));
    expect(one.findings).toBe(0);
    expect(many.findings).toBe(0);
    expect(one.prices).toBe(1);
    expect(many.prices).toBe(1);
    expect(many.total).toBe(one.total);
    // Timeout below: building 64 ledgered writes; a bound, never an assertion.
  }, 60_000);
});

describe("hashListedFile", () => {
  it("hashes a regular file as hashBookFile does, listing no folder", () => {
    const root = tempDir();
    writeFileSync(path.join(root, "a.yaml"), "schema: 1\n");
    h.listed = [];
    h.on = true;
    let listed;
    try {
      listed = hashListedFile(root, "a.yaml");
    } finally {
      h.on = false;
    }
    expect(h.listed).toEqual([]);
    expect(listed).toEqual(hashBookFile(root, "a.yaml"));
    expect(listed.ok).toBe(true);
  });

  it("gives missing for a file gone since the listing", () => {
    expect(hashListedFile(tempDir(), "gone.yaml")).toEqual({
      ok: false,
      reason: "missing",
    });
  });

  it.each(["../x", "a//b", "./a", "", "a\0b"])(
    "throws TypeError on the malformed path %j (a programming error)",
    (rel) => {
      expect(() => hashListedFile(tempDir(), rel)).toThrow(TypeError);
    },
  );
});
