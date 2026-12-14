// CAP-023 T2: concentration and exposure gaps at figure level, through
// computeFigures (ADR-0017 decisions 9, 10 and 15; ADR-0002 rule 5). Criteria 1,
// 3 to 6, 8 to 15, 18 and 19; the CLI cases are in
// test/cli/compute-concentration.test.ts. Synthetic ids and values only.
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
import { canonicalJson } from "../../../src/core/model/canonical.js";
import type { Policy } from "../../../src/core/policy/schema.js";

const AS_OF = "2026-11-27";
const D3 = "2026-11-24";

type Maps = Partial<
  Record<"sector" | "country" | "currency", Record<string, number>>
>;

function policy(
  limits: { sector?: number; country?: number; nonBase?: number } = {},
): Policy {
  return {
    schema: 1,
    base_currency: "EUR",
    sleeves: [],
    drift_band: { abs_pp: 5, rel_pct: 25 },
    cash: { floor: 0.05, excess_must_be_labelled: false },
    limits: {
      position_max_at_cost: 1,
      position_max_at_market: 1,
      sector_max: limits.sector ?? 1,
      country_max: limits.country ?? 1,
      non_base_currency_max: limits.nonBase ?? 1,
    },
    monitoring: { stale_price_days: 7, stale_positions_days: 45 },
  };
}

const exposures = (m: Maps): Exposures =>
  Object.fromEntries(
    Object.entries(m).map(([d, map]) => [
      d,
      Object.entries(map).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)),
    ]),
  );

/**
 * A book: each fund is 1 unit at a close of `value` EUR with its maps; `unpriced`
 * funds are held with no close (PRICE_NEVER); each cash row is (amount, currency),
 * a non-EUR currency at its `rates` entry.
 */
function book(p: {
  policy?: Policy;
  funds: [string, string, Maps?][];
  unpriced?: [string, Maps?][];
  cash?: [string, string][];
  rates?: [string, string][];
}): FiguresInput {
  const all = [
    ...p.funds.map(([id, , m]) => [id, m] as const),
    ...(p.unpriced ?? []),
  ];
  return {
    asOf: AS_OF,
    heads: {
      policy: `sha256:${"a".repeat(64)}`,
      positions: `sha256:${"b".repeat(64)}`,
    },
    policy: p.policy ?? policy(),
    policyFile: "policy/0001-aaaaaaaaaaaaaaaa.yaml",
    positions: all.map(([id]) => ({
      account: "A",
      instrument: id,
      quantity: "1",
      cost_basis: "1.00",
      currency: "EUR",
    })),
    cash: (p.cash ?? []).map(([amount, currency]) => ({
      account: "A",
      currency,
      amount,
    })),
    sleeveOf: new Map(),
    exposuresOf: new Map(
      all.flatMap(([id, m]) => (m === undefined ? [] : [[id, exposures(m)]])),
    ),
    latestCloses: new Map(
      p.funds.map(([id, close]) => [
        id,
        {
          instrument: id,
          date: D3,
          close,
          currency: "EUR",
          source: "manual" as const,
        },
      ]),
    ),
    latestRates: new Map(
      (p.rates ?? []).map(([base, rate]) => [
        base,
        { base, quote: "EUR", date: D3, rate, source: "manual" as const },
      ]),
    ),
  };
}

const run = (i: FiguresInput) => computeFigures(i);
const concentration = (i: FiguresInput) => run(i).data.concentration;
const named = (name: string, value: string, share_pct: string) => ({
  name,
  value,
  share_pct,
});
const entry = (
  type: string,
  over: { sector?: string; country?: string } = {},
) => ({
  type,
  sleeve: null,
  account: null,
  instrument: null,
  sector: over.sector ?? null,
  country: over.country ?? null,
});
const concBreaches = (i: FiguresInput) =>
  run(i).data.breaches.filter((b) =>
    ["sector_max", "country_max", "non_base_currency_max"].includes(b.type),
  );

describe("compute concentration (CAP-023)", () => {
  it("c1: an instrument with no sector map is a gap; coverage 80.00 over V 1000.00", () => {
    const { data } = run(
      book({
        funds: [
          ["A", "800.00", { sector: { technology: 1 } }],
          ["B", "200.00", { country: { US: 1 } }],
        ],
      }),
    );
    expect(data.exposure_gaps.sector).toEqual(["B"]);
    expect(data.concentration?.sector).toEqual({
      names: [named("technology", "800.00", "80.00")],
      cash: { value: "0.00", share_pct: "0.00" },
      coverage_pct: "80.00",
    });
  });

  it("c3: sector_max 0.30 with technology at 0.40 gives exactly one six-field entry", () => {
    const i = book({
      policy: policy({ sector: 0.3 }),
      funds: [
        ["A", "400.00", { sector: { technology: 1 } }],
        ["B", "300.00", { sector: { energy: 1 } }],
        ["C", "300.00", { sector: { utilities: 1 } }],
      ],
    });
    expect(run(i).data.breaches).toEqual([
      entry("sector_max", { sector: "technology" }),
    ]);
  });

  it.each([
    ["300051.00", 1],
    ["300049.00", 0],
  ])(
    "c4: sector_max 0.30 with a share of %s / 1000000 gives %i breach",
    (tech, n) => {
      const rest = 1000000 - Number(tech);
      const i = book({
        policy: policy({ sector: 0.3 }),
        funds: [
          ["A", tech, { sector: { technology: 1 } }],
          ["B", "250000.00", { sector: { energy: 1 } }],
          ["C", "250000.00", { sector: { utilities: 1 } }],
          ["D", `${rest - 500000}.00`, { sector: { materials: 1 } }],
        ],
      });
      expect(concBreaches(i)).toEqual(
        n === 1 ? [entry("sector_max", { sector: "technology" })] : [],
      );
    },
  );

  it.each([
    ["500040.00", []],
    ["500100.00", [entry("country_max", { country: "US" })]],
  ])("c5: country_max 0.50 with US at %s / 1000000", (us, want) => {
    const i = book({
      policy: policy({ country: 0.5 }),
      funds: [
        ["A", us, { country: { US: 1 } }],
        ["B", `${1000000 - Number(us)}.00`, { country: { DE: 1 } }],
      ],
    });
    expect(concBreaches(i)).toEqual(want);
  });

  it.each([
    ["200040.00", "20.00", []],
    ["200100.00", "20.01", [entry("non_base_currency_max")]],
  ])(
    "c5: non_base_currency_max 0.20 with USD at %s / 1000000",
    (usd, pct, want) => {
      const i = book({
        policy: policy({ nonBase: 0.2 }),
        funds: [
          ["A", usd, { currency: { USD: 1 } }],
          ["B", `${1000000 - Number(usd)}.00`, { currency: { EUR: 1 } }],
        ],
      });
      expect(concentration(i)?.non_base_pct).toBe(pct);
      expect(concBreaches(i)).toEqual(want);
    },
  );

  it("c6: names from data are data keys (constructor before toString)", () => {
    const c = concentration(
      book({
        funds: [
          ["A", "1000.00", { sector: { constructor: 0.6, toString: 0.4 } }],
        ],
      }),
    );
    expect(c?.sector.names).toEqual([
      named("constructor", "600.00", "60.00"),
      named("toString", "400.00", "40.00"),
    ]);
  });

  it("c8: a fund with no currency map is a gap and adds nothing to the non-base share", () => {
    const { data } = run(
      book({
        funds: [
          ["F", "200.00", { sector: { technology: 1 } }],
          ["G", "300.00", { currency: { USD: 1 } }],
        ],
      }),
    );
    expect(data.exposure_gaps.currency).toEqual(["F"]);
    expect(data.concentration?.currency.names).toEqual([
      named("USD", "300.00", "60.00"),
    ]);
    expect(data.concentration?.non_base_pct).toBe("60.00");
  });

  it("c9: EUR cash 50.00 of V 1000.00 is its own cash line in sector and country", () => {
    const i = book({
      funds: [
        ["A", "950.00", { sector: { technology: 1 }, country: { US: 1 } }],
      ],
      cash: [["50.00", "EUR"]],
    });
    const { data } = run(i);
    for (const d of ["sector", "country"] as const) {
      expect(data.concentration?.[d].cash).toEqual({
        value: "50.00",
        share_pct: "5.00",
      });
      expect(data.concentration?.[d].coverage_pct).toBe("100.00");
      expect(data.concentration?.[d].names.map((n) => n.name)).toEqual([
        d === "sector" ? "technology" : "US",
      ]);
      expect(data.exposure_gaps[d]).toEqual([]);
    }
    // Unrounded: the names' shares plus the cash line equal coverage within 1e-9.
    const f = concentrationFigures({
      instruments: [{ id: "A", value: 950 }],
      exposuresOf: i.exposuresOf as Map<string, Exposures>,
      cash: [{ currency: "EUR", value: 50 }],
      v: 1000,
      base: "EUR",
    });
    for (const d of [f.dims.sector, f.dims.country]) {
      const total = d.names.reduce((a, n) => a + n.share, 0) + 50 / 1000;
      expect(Math.abs(total - d.coverage)).toBeLessThanOrEqual(1e-9);
      expect(Math.abs(total - 1)).toBeLessThanOrEqual(1e-9);
    }
  });

  it("c10: USD cash counts under USD, is no gap, and is the non-base share", () => {
    const { data } = run(
      book({
        funds: [["A", "900.00", { currency: { EUR: 1 } }]],
        cash: [["50.00", "USD"]],
        rates: [["USD", "2"]],
      }),
    );
    expect(data.concentration?.currency).toEqual({
      names: [named("EUR", "900.00", "90.00"), named("USD", "100.00", "10.00")],
      coverage_pct: "100.00",
    });
    expect(data.concentration?.non_base_pct).toBe("10.00");
    expect(data.exposure_gaps.currency).toEqual([]);
  });

  it("c11: a gap holding 60% of V gives sector coverage 40.00", () => {
    const m = { sector: { technology: 1 } };
    const { data } = run(
      book({
        funds: [
          ["A", "100.00", m],
          ["B", "100.00", m],
          ["C", "100.00", m],
          ["D", "100.00", m],
          ["E", "600.00"],
        ],
      }),
    );
    expect(data.concentration?.sector.coverage_pct).toBe("40.00");
    expect(data.exposure_gaps.sector).toEqual(["E"]);
  });

  it("c12: an unvalued (PRICE_NEVER) unmapped instrument is not a gap", () => {
    const { data } = run(
      book({
        funds: [
          ["A", "800.00", { sector: { technology: 1 } }],
          ["B", "200.00"],
        ],
        unpriced: [["U"]],
      }),
    );
    expect(data.unvalued.positions.map((p) => p.reason)).toEqual([
      "PRICE_NEVER",
    ]);
    expect(data.exposure_gaps.sector).toEqual(["B"]);
    expect(data.concentration?.sector.coverage_pct).toBe("80.00");
  });

  it("c13: 0.10 and 0.1001 each under 0.20, summed to 2001 bp: one non-base breach only", () => {
    const { data } = run(
      book({
        policy: policy({ nonBase: 0.2 }),
        funds: [
          ["A", "1000.00", { currency: { USD: 1 } }],
          ["B", "1001.00", { currency: { GBP: 1 } }],
          ["C", "7999.00", { currency: { EUR: 1 } }],
        ],
      }),
    );
    expect(data.concentration?.non_base_pct).toBe("20.01");
    expect(data.breaches).toEqual([entry("non_base_currency_max")]);
  });

  it("c14: V 0 gives concentration null, the gaps as is, the limits and no breach", () => {
    const { data, warnings } = run(
      book({
        policy: policy({ sector: 0.3, country: 0.5, nonBase: 0.2 }),
        funds: [["A", "1000.00", { country: { US: 1 } }]],
        cash: [["-1000.00", "EUR"]],
      }),
    );
    expect(warnings).toEqual([
      {
        code: "WEIGHTS_UNAVAILABLE",
        message:
          "portfolio value is not above 0, so no weight-based figure is computed",
      },
    ]);
    expect(data.concentration).toBeNull();
    expect(data.exposure_gaps).toEqual({
      sector: ["A"],
      country: [],
      currency: ["A"],
    });
    expect(data.limits).toMatchObject({
      sector_max_pct: "30.00",
      country_max_pct: "50.00",
      non_base_currency_max_pct: "20.00",
    });
    expect(data.breaches).toEqual([]);
  });

  it("c15: a technology share of 1e9 or more gives SHARE_OUT_OF_RANGE and no figure", () => {
    const m = { sector: { technology: 1 } };
    const { data, warnings } = run(
      book({
        funds: [
          ["P", "500000000.25", m],
          ["Q", "500000000.25", m],
        ],
        cash: [["-999999999.50", "EUR"]],
      }),
    );
    expect(data.value).toBe("1.00");
    expect(warnings).toEqual([
      {
        code: "WEIGHTS_UNAVAILABLE",
        message:
          "a share is out of the range compute can show, so no weight-based figure is computed",
      },
    ]);
    expect(data.weights).toBeNull();
    expect(data.cash_buckets).toBeNull();
    expect(data.concentration).toBeNull();
    expect(data.breaches).toEqual([]);
    expect(data.exposure_gaps).toEqual({
      sector: [],
      country: ["P", "Q"],
      currency: ["P", "Q"],
    });
  });

  it("c18: an overdraft book shows coverage below 0% as computed", () => {
    const { data, warnings } = run(
      book({ funds: [["A", "5000.00"]], cash: [["-4000.00", "EUR"]] }),
    );
    expect(warnings).toEqual([]);
    expect(data.concentration?.sector.coverage_pct).toBe("-400.00");
    expect(data.exposure_gaps.sector).toEqual(["A"]);
  });

  it("c19: a 0 share is listed; case-distinct names are two names", () => {
    const c = concentration(
      book({
        funds: [
          ["A", "400.00", { sector: { energy: 0, utilities: 1 } }],
          ["B", "300.00", { sector: { Technology: 1 } }],
          ["C", "300.00", { sector: { technology: 1 } }],
        ],
      }),
    );
    expect(c?.sector.names).toEqual([
      named("Technology", "300.00", "30.00"),
      named("energy", "0.00", "0.00"),
      named("technology", "300.00", "30.00"),
      named("utilities", "400.00", "40.00"),
    ]);
  });

  it("NFR-01: any order of rows, cash and map entries gives the same data", () => {
    const funds: [string, string, Maps][] = [
      [
        "A",
        "101.37",
        { sector: { b: 0.3, a: 0.7 }, currency: { USD: 0.5, EUR: 0.5 } },
      ],
      [
        "B",
        "52.18",
        { sector: { a: 0.1, c: 0.9 }, country: { US: 0.2, DE: 0.8 } },
      ],
      ["C", "32.78", { country: { US: 1 }, currency: { GBP: 1 } }],
    ];
    const cash: [string, string][] = [
      ["10.10", "EUR"],
      ["5.05", "USD"],
      ["3", "GBP"],
    ];
    const rates: [string, string][] = [
      ["USD", "0.915"],
      ["GBP", "1.17"],
    ];
    const reference = canonicalJson(run(book({ funds, cash, rates })));
    const shuffleMaps = (m: Maps): Maps =>
      Object.fromEntries(
        Object.entries(m).map(([d, map]) => [
          d,
          Object.fromEntries(Object.entries(map).reverse()),
        ]),
      );
    fc.assert(
      fc.property(
        fc.shuffledSubarray(funds, { minLength: funds.length }),
        fc.shuffledSubarray(cash, { minLength: cash.length }),
        fc.boolean(),
        (fs, cs, flip) => {
          const f = fs.map(
            ([id, v, m]) =>
              [id, v, flip ? shuffleMaps(m) : m] as [string, string, Maps],
          );
          const i = book({ funds: f, cash: cs, rates });
          // The maps go in unsorted too: each name gets one add per instrument.
          i.exposuresOf = new Map(
            f.map(([id, , m]) => [
              id,
              Object.fromEntries(
                Object.entries(m).map(([d, x]) => [d, Object.entries(x)]),
              ),
            ]),
          );
          expect(canonicalJson(run(i))).toBe(reference);
        },
      ),
    );
  });
});
