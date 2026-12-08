// CAP-022 R-022-2 (ADR-0017 decision 14 "compute lists prices/ once"): the prices
// read lists prices/ exactly once per compute, and no directory listing in the
// whole read grows with the number of dated prices files. node:fs is wrapped
// only to count readdirSync calls; every call goes to the real function.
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

const { compute } = await import("../../../src/core/compute/command.js");
const { AS_OF, computeBook, close, inst, policyOf, pos, putPrices } =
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

function listingsOf(root: string): {
  prices: number;
  total: number;
  data: unknown;
} {
  h.listed = [];
  h.on = true;
  let r;
  try {
    r = compute(root, AS_OF);
  } finally {
    h.on = false;
  }
  expect(r.ok).toBe(true);
  const prices = path.join(root, "prices");
  return {
    prices: h.listed.filter((p) => p === prices).length,
    total: h.listed.length,
    data: r.data,
  };
}

describe("R-022-2: compute lists prices/ once (ADR-0017 decision 14)", () => {
  it("lists prices/ exactly once with 64 dated files, and lists no more directories than with 1", () => {
    const one = listingsOf(bookWith(1));
    const many = listingsOf(bookWith(64));
    expect(many.prices).toBe(1);
    expect(one.prices).toBe(1);
    expect(many.total).toBe(one.total);
    // The latest of the 64 closes is the one used.
    expect(JSON.stringify(many.data)).toContain('"close":"64.00"');
    // Timeout below: 5 s was too tight under coverage (7.4 s in the gate); a bound, never an assertion.
  }, 60_000);
});
