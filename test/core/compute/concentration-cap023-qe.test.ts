// CAP-023 QE (task cap023-qe): properties of concentration and exposure gaps over
// random books, at figure level through computeFigures and concentrationFigures
// (ADR-0017 decisions 9, 10 and 15; ADR-0002 rule 5). Each oracle reads the
// displayed figures or the inputs, never the implementation's own sums. Synthetic
// ids and values only; fast-check runs are bounded.
import fc from "fast-check";
import { describe, expect, it } from "vitest";
import {
  concentrationFigures,
  type Exposures,
} from "../../../src/core/compute/concentration.js";
import {
  computeFigures,
  type FiguresInput,
} from "../../../src/core/compute/figures.js";
import type { Policy } from "../../../src/core/policy/schema.js";

const AS_OF = "2026-11-27";
const D3 = "2026-11-24";
const DIMS = ["sector", "country", "currency"] as const;
type Dim = (typeof DIMS)[number];

const cu = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0);

/** A map of 1 to 4 names from a pool with case-distinct and prototype names. */
const POOL = ["EUR", "USD", "eur", "GBP", "constructor", "toString", "10", "2"];
const mapArb = fc
  .uniqueArray(
    fc.record({
      name: fc.constantFrom(...POOL),
      k: fc.integer({ min: 0, max: 9 }),
    }),
    { minLength: 1, maxLength: 4, selector: (x) => x.name },
  )
  .filter((xs) => xs.some((x) => x.k > 0))
  .map((xs) => {
    const total = xs.reduce((a, x) => a + x.k, 0);
    return xs
      .map((x) => [x.name, x.k / total] as [string, number])
      .sort(([a], [b]) => cu(a, b));
  });

const fundArb = fc.record({
  cents: fc.integer({ min: 1, max: 100_000_000 }),
  priced: fc.boolean(),
  sector: fc.option(mapArb, { nil: undefined }),
  country: fc.option(mapArb, { nil: undefined }),
  currency: fc.option(mapArb, { nil: undefined }),
});
const cashArb = fc.record({
  cents: fc.integer({ min: 0, max: 10_000_000 }),
  currency: fc.constantFrom("EUR", "USD", "GBP"),
});
const limitArb = fc.integer({ min: 0, max: 100 }).map((n) => n / 100);

function policy(sector: number, country: number, nonBase: number): Policy {
  return {
    schema: 1,
    base_currency: "EUR",
    sleeves: [],
    drift_band: { abs_pp: 5, rel_pct: 25 },
    cash: { floor: 0, excess_must_be_labelled: false },
    limits: {
      position_max_at_cost: 1,
      position_max_at_market: 1,
      sector_max: sector,
      country_max: country,
      non_base_currency_max: nonBase,
    },
    monitoring: { stale_price_days: 7, stale_positions_days: 45 },
  };
}

type Fund = { cents: number; priced: boolean } & Partial<
  Record<Dim, [string, number][]>
>;
type Cash = { cents: number; currency: string };

const amount = (cents: number) =>
  `${Math.floor(cents / 100)}.${String(cents % 100).padStart(2, "0")}`;

function input(funds: Fund[], cash: Cash[], pol: Policy): FiguresInput {
  const ids = funds.map((_, i) => `F${i}`);
  // One cash row per (account, currency): an index-named account each.
  return {
    asOf: AS_OF,
    heads: {
      policy: `sha256:${"a".repeat(64)}`,
      positions: `sha256:${"b".repeat(64)}`,
    },
    policy: pol,
    policyFile: "policy/0001-aaaaaaaaaaaaaaaa.yaml",
    positions: ids.map((id) => ({
      account: "A",
      instrument: id,
      quantity: "1",
      cost_basis: "1.00",
      currency: "EUR",
    })),
    cash: cash.map((c, i) => ({
      account: `C${i}`,
      currency: c.currency,
      amount: amount(c.cents),
    })),
    sleeveOf: new Map(),
    exposuresOf: new Map(
      funds.map((f, i) => {
        const x: Exposures = {};
        for (const d of DIMS) if (f[d] !== undefined) x[d] = f[d];
        return [ids[i] as string, x];
      }),
    ),
    latestCloses: new Map(
      funds.flatMap((f, i) =>
        f.priced
          ? [
              [
                ids[i] as string,
                {
                  instrument: ids[i] as string,
                  date: D3,
                  close: amount(f.cents),
                  currency: "EUR",
                  source: "manual" as const,
                },
              ],
            ]
          : [],
      ),
    ),
    latestRates: new Map(
      [
        ["USD", "0.915"],
        ["GBP", "1.17"],
      ].map(([base, rate]) => [
        base as string,
        {
          base: base as string,
          quote: "EUR",
          date: D3,
          rate: rate as string,
          source: "manual" as const,
        },
      ]),
    ),
  };
}

/** A displayed `_pct` string ("30.01", "-4.00") as basis points. */
const bp = (pct: string) => Math.round(Number(pct) * 100);

const bookArb = fc.record({
  funds: fc.array(fundArb, { minLength: 1, maxLength: 6 }),
  cash: fc.array(cashArb, { maxLength: 3 }),
  sector: limitArb,
  country: limitArb,
  nonBase: limitArb,
});

describe("CAP-023 QE: concentration properties", () => {
  it("gaps are exactly the priced instruments with no map, in id order; unpriced ones never are", () => {
    fc.assert(
      fc.property(bookArb, (b) => {
        const { data } = computeFigures(
          input(b.funds, b.cash, policy(b.sector, b.country, b.nonBase)),
        );
        for (const d of DIMS) {
          const want = b.funds
            .map((f, i) => ({ f, id: `F${i}` }))
            .filter(({ f }) => f.priced && f[d] === undefined)
            .map(({ id }) => id)
            .sort(cu);
          expect(data.exposure_gaps[d]).toEqual(want);
        }
      }),
      { numRuns: 300 },
    );
  });

  it("a concentration breach is raised exactly when the displayed share is above the displayed limit", () => {
    fc.assert(
      fc.property(bookArb, (b) => {
        const { data } = computeFigures(
          input(b.funds, b.cash, policy(b.sector, b.country, b.nonBase)),
        );
        const c = data.concentration;
        if (c === null) return;
        const over = (pct: string, limit: string | null) =>
          limit !== null && bp(pct) > bp(limit);
        const want = [
          ...c.sector.names
            .filter((n) => over(n.share_pct, data.limits.sector_max_pct))
            .map((n) => ["sector_max", n.name]),
          ...c.country.names
            .filter((n) => over(n.share_pct, data.limits.country_max_pct))
            .map((n) => ["country_max", n.name]),
          ...(over(c.non_base_pct, data.limits.non_base_currency_max_pct)
            ? [["non_base_currency_max", null]]
            : []),
        ];
        const got = data.breaches
          .filter((x) =>
            ["sector_max", "country_max", "non_base_currency_max"].includes(
              x.type,
            ),
          )
          .map((x) => [x.type, x.sector ?? x.country]);
        expect(got).toEqual(want);
      }),
      { numRuns: 300 },
    );
  });

  it("names are unique, in byCodeUnit order; a gap-free dimension reads exactly 100.00", () => {
    fc.assert(
      fc.property(bookArb, (b) => {
        const { data } = computeFigures(
          input(b.funds, b.cash, policy(1, 1, 1)),
        );
        const c = data.concentration;
        if (c === null) return;
        for (const d of DIMS) {
          const names = c[d].names.map((n) => n.name);
          expect(names).toEqual([...new Set(names)].sort(cu));
          if (data.exposure_gaps[d].length === 0) {
            expect(c[d].coverage_pct).toBe("100.00");
          }
        }
      }),
      { numRuns: 300 },
    );
  });

  it("unrounded: names plus the cash line equal coverage (sector, country); currency names equal coverage; non-base is the non-base names", () => {
    const pairs = fc.array(
      fc.record({
        cents: fc.integer({ min: 1, max: 100_000_000 }),
        sector: fc.option(mapArb, { nil: undefined }),
        country: fc.option(mapArb, { nil: undefined }),
        currency: fc.option(mapArb, { nil: undefined }),
      }),
      { minLength: 1, maxLength: 6 },
    );
    fc.assert(
      fc.property(pairs, fc.array(cashArb, { maxLength: 3 }), (fs, cs) => {
        const instruments = fs.map((f, i) => ({
          id: `F${i}`,
          value: f.cents / 100,
        }));
        const exposuresOf = new Map(
          fs.map((f, i) => {
            const x: Exposures = {};
            for (const d of DIMS) if (f[d] !== undefined) x[d] = f[d];
            return [`F${i}`, x];
          }),
        );
        const cash = cs.map((c) => ({
          currency: c.currency,
          value: c.cents / 100,
        }));
        const cashTotal = cash.reduce((a, c) => a + c.value, 0);
        const v = instruments.reduce((a, i) => a + i.value, 0) + cashTotal;
        const f = concentrationFigures({
          instruments,
          exposuresOf,
          cash,
          v,
          base: "EUR",
        });
        const sum = (d: Dim) =>
          f.dims[d].names.reduce((a, n) => a + n.share, 0);
        for (const d of ["sector", "country"] as const) {
          expect(
            Math.abs(sum(d) + cashTotal / v - f.dims[d].coverage),
          ).toBeLessThanOrEqual(1e-9);
        }
        expect(
          Math.abs(sum("currency") - f.dims.currency.coverage),
        ).toBeLessThanOrEqual(1e-9);
        let nonBase = 0;
        for (const n of f.dims.currency.names) {
          if (n.name !== "EUR") nonBase += n.share;
        }
        expect(f.nonBase).toBe(nonBase);
        // `eur` is not the base: byte-for-byte comparison.
        const eur = f.dims.currency.names.find((n) => n.name === "eur");
        if (eur !== undefined && eur.share > 0) {
          expect(f.nonBase).toBeGreaterThan(0);
        }
      }),
      { numRuns: 300 },
    );
  });
});
