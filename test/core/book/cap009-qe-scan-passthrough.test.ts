// CAP-009 QE (cap-009-qe2): the scan pass-through that the CAP-082 seam files
// use (armAfterScan) is sound only if a command lists positions/ exactly one
// scan's worth of times more than its own logic does, in the state the
// measurement saw. scanListings measures one outOfBandScan before the command;
// if a read path scanned twice, or a write's scan saw a different book (the lock
// is held then), the pass count would be off and a fault meant for the
// command's own listing would land elsewhere. The positions diff cases in
// cap082-qe.test.ts assert no listing count and no warnings, so such a shift
// would stay green there. These cases pin the count directly, with no fault:
// listings by the command = one scan's listings + the core's own listings.
// node:fs readdirSync is wrapped to count; no fault, no chmod, no skip.
import { describe, expect, it, vi, beforeEach } from "vitest";
import path from "node:path";

type RealFs = typeof import("node:fs");

const rec = vi.hoisted(() => ({
  count: undefined as { key: string; n: number } | undefined,
}));

vi.mock("node:fs", async (importOriginal) => {
  const real = await importOriginal<RealFs>();
  const wrapped = {
    ...real,
    readdirSync: ((p: string, ...rest: unknown[]) => {
      if (rec.count?.key === String(p)) rec.count.n += 1;
      return (real.readdirSync as (...a: unknown[]) => unknown)(p, ...rest);
    }) as RealFs["readdirSync"],
  };
  return { ...wrapped, default: wrapped };
});

const { run } = await import("../../../src/cli/main.js");
const { diffPositions } =
  await import("../../../src/core/positions/commands.js");
const { storeScopedVersion } =
  await import("../../../src/core/positions/store.js");
const { outOfBandScan } = await import("../../../src/core/book/doctor.js");
const { HOST, NOW } = await import("../../helpers/book.js");
const { bookV1V2 } = await import("../../helpers/positions-book.js");
const { importOrigin } = await import("../../helpers/versions.js");

const io = {
  now: new Date(NOW),
  env: {},
  cwd: "/",
  host: HOST,
  pid: process.pid,
};
const ctx = {
  command: "test store",
  profile: "interactive" as const,
  run: null,
  now: NOW,
  pid: process.pid,
  host: HOST,
};

beforeEach(() => {
  rec.count = undefined;
});

/** Listings of `<root>/positions` while `fn` runs. */
async function listings(root: string, fn: () => unknown): Promise<number> {
  rec.count = { key: path.join(root, "positions"), n: 0 };
  try {
    await fn();
    return rec.count.n;
  } finally {
    rec.count = undefined;
  }
}

const change = (account: string, asOf: string) => ({
  account,
  asOf,
  positions: [
    {
      account,
      instrument: "ETF-WORLD",
      quantity: "1",
      cost_basis: "10.00",
      currency: "EUR",
    },
  ],
  cash: [{ account, currency: "EUR", amount: "5.00" }],
  origin: importOrigin(account),
});

describe("the read path lists positions/ one scan more than positions diff's own logic", () => {
  it.each([
    ["no argument", false],
    ["<V1 id16> <V2 id16>", true],
  ] as const)(
    "%s: CLI listings = scan listings + core listings",
    async (_, twoRefs) => {
      const { root, s1, s2 } = bookV1V2();
      const refs = twoRefs ? [s1.id.slice(7, 23), s2.id.slice(7, 23)] : [];
      const scan = await listings(root, () => outOfBandScan(root));
      const core = await listings(root, () =>
        diffPositions(root, "2026-11-30", refs),
      );
      const args = ["positions", "diff", "--book", root, "--json"];
      if (twoRefs) args.push("--", ...refs);
      let exit = -1;
      const cli = await listings(root, async () => {
        exit = (await run(args, io)).code;
      });
      expect(exit).toBe(0);
      // The walk plus one locate per ledgered positions/ file (V1 and V2).
      expect(scan).toBe(3);
      expect(core).toBeGreaterThan(0);
      expect(cli).toBe(scan + core);
    },
  );
});

describe("a guarded write lists positions/ one scan more than the store's own logic", () => {
  it("head V2 intact: listings = scan listings (measured unlocked) + 2 (head read, next number)", async () => {
    const { root } = bookV1V2();
    const scan = await listings(root, () => outOfBandScan(root));
    let ok = false;
    const write = await listings(root, () => {
      ok = storeScopedVersion(root, ctx, change("C", "2026-11-09")).ok;
    });
    expect(ok).toBe(true);
    expect(scan).toBe(3);
    expect(write).toBe(scan + 2);
  });
});
