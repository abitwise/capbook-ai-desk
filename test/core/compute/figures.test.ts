// CAP-022 T4: the pure figures of `compute` (ADR-0017 decisions 2 to 4, 8, 9 and
// 11 to 13; ADR-0002 rule 5). Figure-level cases for criteria 3 to 5, 8 to 11, 19
// to 23, 25, 28 and 31, SA-Q75 to SA-Q77, and the Tech Lead plan's extra cases.
// The CLI cases are in test/cli/compute.test.ts. Synthetic ids and values only.
import fc from "fast-check";
import { describe, expect, it } from "vitest";
import {
  capOver,
  computeFigures,
  driftOver,
  type FiguresInput,
} from "../../../src/core/compute/figures.js";
import { canonicalJson } from "../../../src/core/model/canonical.js";
import type { Policy } from "../../../src/core/policy/schema.js";
import type {
  CashRow,
  PositionRow,
} from "../../../src/core/positions/version.js";
import type {
  SelectedClose,
  SelectedRate,
} from "../../../src/core/prices/selection.js";

const AS_OF = "2026-11-27";
const D3 = "2026-11-24"; // as-of minus 3
const HEADS = {
  policy: `sha256:${"a".repeat(64)}`,
  positions: `sha256:${"b".repeat(64)}`,
};
const POLICY_FILE = "policy/0001-aaaaaaaaaaaaaaaa.yaml";

function policy(
  sleeves: [string, number][],
  over: {
    abs_pp?: number;
    rel_pct?: number;
    floor?: number;
    excess?: boolean;
    cap?: number;
    stale?: number;
  } = {},
): Policy {
  return {
    schema: 1,
    base_currency: "EUR",
    sleeves: sleeves.map(([id, target]) => ({ id, target })),
    drift_band: { abs_pp: over.abs_pp ?? 5, rel_pct: over.rel_pct ?? 25 },
    cash: {
      floor: over.floor ?? 0.05,
      excess_must_be_labelled: over.excess ?? false,
    },
    limits: {
      position_max_at_cost: 1,
      position_max_at_market: over.cap ?? 1,
      sector_max: 1,
      country_max: 1,
      non_base_currency_max: 1,
    },
    monitoring: { stale_price_days: over.stale ?? 7, stale_positions_days: 45 },
  };
}

const pos = (
  instrument: string,
  quantity: string,
  account = "A",
  cost_basis = "1.00",
  currency = "EUR",
): PositionRow => ({ account, instrument, quantity, cost_basis, currency });
const cashRow = (amount: string, currency = "EUR", account = "A"): CashRow => ({
  account,
  currency,
  amount,
});
const close = (
  instrument: string,
  value: string,
  currency = "EUR",
  date = D3,
): SelectedClose => ({
  instrument,
  date,
  close: value,
  currency,
  source: "manual",
});
const rate = (base: string, value: string, date = D3): SelectedRate => ({
  base,
  quote: "EUR",
  date,
  rate: value,
  source: "manual",
});

/** A held instrument X worth `value` EUR: quantity 1 at a close of `value`. */
const fund = (instrument: string, value: string, account = "A") => ({
  row: pos(instrument, "1", account),
  close: close(instrument, value),
});

function input(p: {
  policy: Policy;
  positions?: PositionRow[];
  cash?: CashRow[];
  sleeves?: [string, string][];
  closes?: SelectedClose[];
  rates?: SelectedRate[];
}): FiguresInput {
  return {
    asOf: AS_OF,
    heads: HEADS,
    policy: p.policy,
    policyFile: POLICY_FILE,
    positions: p.positions ?? [],
    cash: p.cash ?? [],
    sleeveOf: new Map(p.sleeves ?? []),
    latestCloses: new Map((p.closes ?? []).map((c) => [c.instrument, c])),
    latestRates: new Map((p.rates ?? []).map((r) => [r.base, r])),
  };
}

/** One book of funds (instrument, value, sleeve) plus EUR cash rows. */
function funds(
  pol: Policy,
  list: [string, string, string | null][],
  cash: string[] = [],
  account = "A",
) {
  const made = list.map(([i, v]) => fund(i, v, account));
  return input({
    policy: pol,
    positions: made.map((m) => m.row),
    closes: made.map((m) => m.close),
    cash: cash.map((a) => cashRow(a, "EUR", account)),
    sleeves: list.flatMap(([i, , s]) =>
      s === null ? [] : [[i, s] as [string, string]],
    ),
  });
}

const run = (i: FiguresInput) => computeFigures(i);
const codes = (r: ReturnType<typeof run>) => r.warnings.map((w) => w.code);
const sleeveOf = (r: ReturnType<typeof run>, id: string) =>
  r.data.weights?.sleeves.find((s) => s.sleeve === id);

describe("criterion 10: the ADR-0002 rule 5 worked rows on the breach functions", () => {
  it.each([
    [
      "0.65 vs 0.60, 5-point band: 500 vs 500 bp, no breach",
      0.65 - 0.6,
      0.05,
      false,
    ],
    [
      "0.20 vs 0.25, 5-point band: -500 vs 500 bp, no breach",
      0.2 - 0.25,
      0.05,
      false,
    ],
    [
      "0.0375 vs 0.05, 25% band: -2500 vs 2500 bp, no breach",
      (0.0375 - 0.05) / 0.05,
      0.25,
      false,
    ],
    [
      "0.1999 vs 0.25, 5-point band: -501 vs 500 bp, a breach",
      0.1999 - 0.25,
      0.05,
      true,
    ],
    [
      "0.12502 vs 0.10, 25% band: 2502 vs 2500 bp, a breach",
      (0.12502 - 0.1) / 0.1,
      0.25,
      true,
    ],
  ])("drift: %s", (_name, value, limit, breach) => {
    expect(driftOver(value, limit)).toBe(breach);
  });

  it.each([
    ["0.650049 vs 0.65: 6500 vs 6500 bp, no breach", 0.650049, 0.65, false],
    [
      "0.12352 vs 0.123456: 1235 vs 1235 bp, no breach",
      0.12352,
      0.123456,
      false,
    ],
    ["0.650149 vs 0.65: 6501 vs 6500 bp, a breach", 0.650149, 0.65, true],
  ])("cap at market: %s", (_name, value, limit, breach) => {
    expect(capOver(value, limit)).toBe(breach);
  });

  it("a null limit side never breaches", () => {
    expect(driftOver(0.5, null)).toBe(false);
    expect(capOver(0.9, null)).toBe(false);
  });
});

describe("criterion 3: ages and the strictly-greater stale rule", () => {
  it("closes 7 and 8 days old are both used; only the 8-day one is stale", () => {
    const r = run(
      input({
        policy: policy([["equity", 1]], { stale: 7 }),
        positions: [pos("X", "1"), pos("Y", "1")],
        closes: [
          close("X", "10.00", "EUR", "2026-11-20"),
          close("Y", "10.00", "EUR", "2026-11-19"),
        ],
        sleeves: [
          ["X", "equity"],
          ["Y", "equity"],
        ],
      }),
    );
    expect(
      r.data.prices.closes.map((c) => [c.instrument, c.date, c.age, c.stale]),
    ).toEqual([
      ["X", "2026-11-20", 7, false],
      ["Y", "2026-11-19", 8, true],
    ]);
    expect(r.data.value).toBe("20.00");
  });

  it("stale_price_days 0: age 0 is not stale, age 1 is", () => {
    const r = run(
      input({
        policy: policy([["equity", 1]], { stale: 0 }),
        positions: [pos("X", "1"), pos("Y", "1")],
        closes: [
          close("X", "1", "EUR", AS_OF),
          close("Y", "1", "EUR", "2026-11-26"),
        ],
      }),
    );
    expect(r.data.prices.closes.map((c) => c.stale)).toEqual([false, true]);
  });

  it("a close at as-of minus 10 with a rate at as-of minus 5 is valued, with ages 10 and 5", () => {
    const r = run(
      input({
        policy: policy([["equity", 1]]),
        positions: [pos("X", "2", "A", "1.00", "USD")],
        closes: [close("X", "10.00", "USD", "2026-11-17")],
        rates: [rate("USD", "0.5", "2026-11-22")],
      }),
    );
    expect(r.data.value).toBe("10.00");
    expect(r.data.prices.closes[0]?.age).toBe(10);
    expect(r.data.prices.fx[0]?.age).toBe(5);
  });
});

describe("criteria 4 and 5: unvalued rows", () => {
  it("criterion 4: 3 of 4 valued, the PRICE_NEVER row listed with its stored strings", () => {
    const r = run(
      input({
        policy: policy([["equity", 1]]),
        positions: [
          pos("A1", "1"),
          pos("A2", "2"),
          pos("A3", "3"),
          pos("NEVER", "4.500", "A", "123.4500"),
        ],
        closes: [close("A1", "10"), close("A2", "10"), close("A3", "10")],
      }),
    );
    expect(r.data.coverage).toEqual({
      valued: 3,
      holdings: 4,
      share_pct: "75.00",
    });
    expect(r.data.unvalued.positions).toEqual([
      { ...pos("NEVER", "4.500", "A", "123.4500"), reason: "PRICE_NEVER" },
    ]);
    const ws = r.data.weights?.positions ?? [];
    expect(ws.map((w) => w.instrument)).toEqual(["A1", "A2", "A3"]);
    const total = ws.reduce((a, w) => a + Number(w.value), 0);
    expect(Math.abs(total / Number(r.data.value) - 1)).toBeLessThanOrEqual(
      1e-9,
    );
  });

  it("criterion 5: a USD holding with a close but no USD rate to EUR is FX_NEVER and out of V", () => {
    const r = run(
      input({
        policy: policy([["equity", 1]]),
        positions: [pos("X", "10", "A", "1.00", "USD"), pos("Y", "1")],
        closes: [close("X", "100.00", "USD"), close("Y", "50.00")],
      }),
    );
    expect(
      r.data.unvalued.positions.map((p) => [p.instrument, p.reason]),
    ).toEqual([["X", "FX_NEVER"]]);
    expect(r.data.value).toBe("50.00");
  });

  it("cash in a currency with no rate is FX_NEVER; a cash row of 0 is valued at 0", () => {
    const r = run(
      input({
        policy: policy([["equity", 1]]),
        cash: [
          cashRow("100", "USD"),
          cashRow("0", "EUR"),
          cashRow("5", "EUR", "B"),
        ],
      }),
    );
    expect(r.data.unvalued.cash).toEqual([
      { ...cashRow("100", "USD"), reason: "FX_NEVER" },
    ]);
    expect(r.data.coverage.valued).toBe(2);
    expect(r.data.value).toBe("5.00");
  });
});

describe("criteria 8 and 9: the cash sleeve and the Cash (no sleeve) line", () => {
  it("criterion 8: the cash sleeve holds the cash row and the money-market fund; buckets use cash rows only", () => {
    const r = run(
      funds(
        policy(
          [
            ["equity", 0.9],
            ["cash", 0.1],
          ],
          { floor: 0.05 },
        ),
        [
          ["EQ", "850.00", "equity"],
          ["MMF", "50.00", "cash"],
        ],
        ["100.00"],
      ),
    );
    expect(r.data.value).toBe("1000.00");
    expect(sleeveOf(r, "cash")).toMatchObject({
      weight_pct: "15.00",
      drift_pp: "5.00",
      drift_rel_pct: "50.00",
    });
    expect(sleeveOf(r, "equity")).toMatchObject({
      weight_pct: "85.00",
      drift_pp: "-5.00",
      drift_rel_pct: "-5.56",
    });
    expect(r.data.cash_buckets).toEqual({
      cash: "100.00",
      permanent: "50.00",
      excess: "50.00",
      shortfall: "0.00",
    });
    expect(r.data.weights?.cash_no_sleeve).toBeNull();
    // Exactly 1 breach: the cash sleeve on the relative band (abs 500 = 500 bp).
    expect(r.data.breaches).toEqual([
      {
        type: "drift_rel",
        sleeve: "cash",
        account: null,
        instrument: null,
        sector: null,
        country: null,
      },
    ]);
  });

  it("criterion 9: no cash sleeve gives one Cash (no sleeve) line; sleeve weights sum to 0.90", () => {
    const r = run(
      funds(policy([["equity", 1]]), [["EQ", "900.00", "equity"]], ["100.00"]),
    );
    expect(r.data.weights?.cash_no_sleeve).toEqual({
      value: "100.00",
      weight_pct: "10.00",
    });
    expect(sleeveOf(r, "equity")).toMatchObject({
      weight_pct: "90.00",
      drift_pp: "-10.00",
      drift_rel_pct: "-10.00",
    });
    expect(r.data.no_sleeve).toEqual([]);
    expect(r.data.breaches).toEqual([
      {
        type: "drift_abs",
        sleeve: "equity",
        account: null,
        instrument: null,
        sector: null,
        country: null,
      },
    ]);
  });

  it("a sleeve named Cash is not the cash sleeve: cash goes to cash_no_sleeve", () => {
    const r = run(
      funds(
        policy([
          ["equity", 0.9],
          ["Cash", 0.1],
        ]),
        [["EQ", "90.00", "equity"]],
        ["10.00"],
      ),
    );
    expect(r.data.weights?.cash_no_sleeve).toEqual({
      value: "10.00",
      weight_pct: "10.00",
    });
    expect(sleeveOf(r, "Cash")?.weight_pct).toBe("0.00");
  });
});

describe("criterion 11: coverage is decided on the counts", () => {
  it("199999 of 200000 valued prints 100.00% and still lists the unvalued row", () => {
    const n = 200000;
    const positions = Array.from({ length: n }, (_, i) =>
      pos(`I${i.toString(36).toUpperCase().padStart(5, "0")}`, "1"),
    );
    const closes = positions.slice(1).map((p) => close(p.instrument, "1"));
    const r = run(
      input({ policy: policy([["equity", 1]]), positions, closes }),
    );
    expect(r.data.coverage).toEqual({
      valued: 199999,
      holdings: 200000,
      share_pct: "100.00",
    });
    expect(r.data.unvalued.positions).toHaveLength(1);
  }, 15_000);
});

describe("criteria 19 and 20: the row bound and the reason order", () => {
  it("criterion 19: a 1e22 close and a 131071-nine close are FIGURE_OUT_OF_RANGE, listed with stored strings", () => {
    for (const big of ["10000000000000000000000", "9".repeat(131071)]) {
      const r = run(
        input({
          policy: policy([["equity", 1]]),
          positions: [pos("X", "1"), pos("Y", "2")],
          closes: [close("X", big), close("Y", "5.00")],
        }),
      );
      expect(r.data.unvalued.positions).toEqual([
        { ...pos("X", "1"), reason: "FIGURE_OUT_OF_RANGE" },
      ]);
      expect(r.data.prices.closes[0]?.close).toBe(big);
      expect(r.data.value).toBe("10.00");
      expect(r.data.coverage).toEqual({
        valued: 1,
        holdings: 2,
        share_pct: "50.00",
      });
    }
  });

  it("criterion 19: a USD 1e22 close with no USD rate is FX_NEVER, not FIGURE_OUT_OF_RANGE", () => {
    const r = run(
      input({
        policy: policy([["equity", 1]]),
        positions: [pos("X", "1", "A", "1", "USD")],
        closes: [close("X", "10000000000000000000000", "USD")],
      }),
    );
    expect(r.data.unvalued.positions[0]?.reason).toBe("FX_NEVER");
  });

  it("criterion 20: 9999999999999.99 is valued, 10000000000000 is not", () => {
    const r = run(
      input({
        policy: policy([["equity", 1]]),
        positions: [pos("X", "1"), pos("Y", "1")],
        closes: [close("X", "9999999999999.99"), close("Y", "10000000000000")],
      }),
    );
    expect(r.data.value).toBe("9999999999999.99");
    expect(r.data.unvalued.positions).toEqual([
      { ...pos("Y", "1"), reason: "FIGURE_OUT_OF_RANGE" },
    ]);
  });

  it("criterion 20: a product that underflows to 0 is FIGURE_OUT_OF_RANGE, not 0.00", () => {
    const tiny = `0.${"0".repeat(199)}1`;
    const r = run(
      input({
        policy: policy([["equity", 1]]),
        positions: [pos("X", "1", "A", "1", "USD")],
        closes: [close("X", tiny, "USD")],
        rates: [rate("USD", tiny)],
      }),
    );
    expect(r.data.unvalued.positions[0]?.reason).toBe("FIGURE_OUT_OF_RANGE");
  });

  it("SA-Q75: base cash of 0.<399 zeros>1 is FIGURE_OUT_OF_RANGE; cash 0 is valued", () => {
    const r = run(
      input({
        policy: policy([["equity", 1]]),
        cash: [cashRow(`0.${"0".repeat(399)}1`), cashRow("0", "EUR", "B")],
      }),
    );
    expect(r.data.unvalued.cash.map((c) => [c.account, c.reason])).toEqual([
      ["A", "FIGURE_OUT_OF_RANGE"],
    ]);
    expect(r.data.coverage.valued).toBe(1);
  });

  it("one instrument in two accounts, one row out of range: the position sums only the valued row", () => {
    const r = run(
      input({
        policy: policy([["equity", 1]]),
        positions: [pos("X", "10000000000000000", "A"), pos("X", "3", "B")],
        closes: [close("X", "10.00")],
        sleeves: [["X", "equity"]],
      }),
    );
    expect(r.data.coverage).toEqual({
      valued: 1,
      holdings: 2,
      share_pct: "50.00",
    });
    expect(r.data.weights?.positions).toEqual([
      { instrument: "X", value: "30.00", weight_pct: "100.00" },
    ]);
  });
});

describe("criteria 21 to 23: WEIGHTS_UNAVAILABLE", () => {
  const first =
    "portfolio value is not above 0, so no weight-based figure is computed";
  const second =
    "a share is out of the range compute can show, so no weight-based figure is computed";

  it("criterion 21: every row PRICE_NEVER gives the first message and no weight-based figure", () => {
    const r = run(
      input({
        policy: policy([["equity", 1]]),
        positions: ["A", "B", "C", "D"].map((i) => pos(i, "1")),
      }),
    );
    expect(r.warnings).toEqual([
      { code: "WEIGHTS_UNAVAILABLE", message: first },
    ]);
    expect(r.data.coverage).toEqual({
      valued: 0,
      holdings: 4,
      share_pct: "0.00",
    });
    expect(r.data.unvalued.positions).toHaveLength(4);
    expect(r.data.weights).toBeNull();
    expect(r.data.cash_buckets).toBeNull();
    expect(r.data.breaches).toEqual([]);
  });

  it("criterion 21: a fund of 1000.00 and cash -1000.00 nets V to 0.00", () => {
    const r = run(
      funds(
        policy([["equity", 1]]),
        [["X", "1000.00", "equity"]],
        ["-1000.00"],
      ),
    );
    expect(r.data.value).toBe("0.00");
    expect(r.warnings).toEqual([
      { code: "WEIGHTS_UNAVAILABLE", message: first },
    ]);
    expect(r.data.weights).toBeNull();
  });

  it("criterion 22: a 1e-12 target held at 10% gives the second message", () => {
    const r = run(
      funds(
        policy([
          ["equity", 1 - 1e-12],
          ["tiny", 1e-12],
        ]),
        [
          ["EQ", "90.00", "equity"],
          ["T", "10.00", "tiny"],
        ],
      ),
    );
    expect(r.warnings).toEqual([
      { code: "WEIGHTS_UNAVAILABLE", message: second },
    ]);
    expect(r.data.weights).toBeNull();
    expect(r.data.breaches).toEqual([]);
  });

  it("criterion 22: abs_pp 1e14 is not checked and shown as null; weights are reported", () => {
    const r = run(
      funds(
        policy([["equity", 1]], { abs_pp: 1e14 }),
        [["EQ", "900.00", "equity"]],
        ["100.00"],
      ),
    );
    expect(codes(r)).toEqual([]);
    expect(r.data.limits).toEqual({
      drift_abs_pp: null,
      drift_rel_pct: "25.00",
      position_max_at_market_pct: "100.00",
      sector_max_pct: "100.00",
      country_max_pct: "100.00",
      non_base_currency_max_pct: "100.00",
    });
    expect(r.data.breaches).toEqual([]);
    expect(r.data.weights).not.toBeNull();
  });

  it("criterion 23: M = 0 gives the count alone, V 0.00 and the first message", () => {
    const r = run(input({ policy: policy([["equity", 1]]) }));
    expect(r.data.coverage).toEqual({
      valued: 0,
      holdings: 0,
      share_pct: null,
    });
    expect(r.data.value).toBe("0.00");
    expect(r.warnings).toEqual([
      { code: "WEIGHTS_UNAVAILABLE", message: first },
    ]);
  });

  it("V = 1e-7 displays 0.00 and still reports weights", () => {
    const r = run(funds(policy([["equity", 1]]), [], ["0.0000001"]));
    expect(r.data.value).toBe("0.00");
    expect(codes(r)).toEqual([]);
    expect(r.data.weights?.cash_no_sleeve).toEqual({
      value: "0.00",
      weight_pct: "100.00",
    });
  });
});

describe("criteria 6, 25 and 26: cash buckets and the excess breach", () => {
  const book = (
    fundValue: string,
    cash: string,
    excess = false,
    floor = 0.05,
  ) =>
    funds(
      policy(
        [
          ["equity", 1 - floor],
          ["cash", floor],
        ],
        { floor, excess },
      ),
      [["EQ", fundValue, "equity"]],
      [cash],
    );

  it.each([
    ["960.00", "40.00", ["40.00", "40.00", "0.00", "10.00"]],
    ["1020.00", "-20.00", ["-20.00", "-20.00", "0.00", "70.00"]],
    ["1000.00", "0", ["0.00", "0.00", "0.00", "50.00"]],
  ])("criterion 25: fund %s, cash %s", (fundValue, cash, buckets) => {
    const r = run(book(fundValue, cash));
    expect(r.data.value).toBe("1000.00");
    const [c, permanent, excess, shortfall] = buckets;
    expect(r.data.cash_buckets).toEqual({
      cash: c,
      permanent,
      excess,
      shortfall,
    });
    expect(Number(permanent) + Number(excess)).toBe(Number(c));
    expect(codes(r)).toEqual([]);
    expect(r.data.breaches.filter((b) => b.type === "cash_excess")).toEqual([]);
  });

  it("criterion 6: excess with false raises no breach and no warning", () => {
    const r = run(book("850.00", "150.00"));
    expect(r.data.cash_buckets?.excess).toBe("100.00");
    expect(codes(r)).toEqual([]);
    expect(r.data.breaches.filter((b) => b.type === "cash_excess")).toEqual([]);
  });

  it("criterion 6: true with excess displaying 0.00 gives the warning and no breach", () => {
    const r = run(book("71.00", "29.00", true, 0.29));
    expect(r.data.value).toBe("100.00");
    expect(r.data.cash_buckets).toEqual({
      cash: "29.00",
      permanent: "29.00",
      excess: "0.00",
      shortfall: "0.00",
    });
    expect(r.data.breaches).toEqual([]);
    expect(r.warnings).toEqual([
      {
        code: "EXCESS_LABELS_UNAVAILABLE",
        message:
          "cash excess labels arrive in M1; until then any excess cash is reported as a breach",
        file: POLICY_FILE,
        field: "cash.excess_must_be_labelled",
      },
    ]);
  });

  it("criterion 6: true with excess 0.01 gives one cash_excess breach", () => {
    const r = run(book("70.99", "29.01", true, 0.29));
    expect(r.data.cash_buckets?.excess).toBe("0.01");
    expect(r.data.breaches).toEqual([
      {
        type: "cash_excess",
        sleeve: null,
        account: null,
        instrument: null,
        sector: null,
        country: null,
      },
    ]);
    expect(codes(r)).toEqual(["EXCESS_LABELS_UNAVAILABLE"]);
  });

  it("criterion 26: true under WEIGHTS_UNAVAILABLE gives both warnings in order and no breach", () => {
    const r = run(
      input({
        policy: policy([["equity", 1]], { excess: true }),
        positions: [pos("X", "1")],
      }),
    );
    expect(codes(r)).toEqual([
      "EXCESS_LABELS_UNAVAILABLE",
      "WEIGHTS_UNAVAILABLE",
    ]);
    expect(r.data.cash_buckets).toBeNull();
    expect(r.data.breaches).toEqual([]);
  });

  it("a negative cash row is valued and lowers V", () => {
    const r = run(
      funds(policy([["equity", 1]]), [["X", "100.00", "equity"]], ["-30.00"]),
    );
    expect(r.data.value).toBe("70.00");
  });
});

describe("criterion 28 and SA-Q76: target 0 and a sleeve named Cash (no sleeve)", () => {
  it("criterion 28: sleeves by id, gold drift_rel_pct null, cash_no_sleeve 0.00 beside that sleeve", () => {
    const r = run(
      funds(
        policy([
          ["equity", 0.95],
          ["gold", 0],
          ["Cash (no sleeve)", 0.05],
        ]),
        [
          ["EQ", "900.00", "equity"],
          ["GLD", "50.00", "gold"],
          ["MM", "50.00", "Cash (no sleeve)"],
        ],
      ),
    );
    expect(codes(r)).toEqual([]);
    expect(r.data.weights?.sleeves.map((s) => s.sleeve)).toEqual([
      "Cash (no sleeve)",
      "equity",
      "gold",
    ]);
    expect(sleeveOf(r, "gold")).toMatchObject({
      weight_pct: "5.00",
      drift_pp: "5.00",
      drift_rel_pct: null,
    });
    expect(sleeveOf(r, "Cash (no sleeve)")?.weight_pct).toBe("5.00");
    expect(r.data.weights?.cash_no_sleeve).toEqual({
      value: "0.00",
      weight_pct: "0.00",
    });
    expect(r.data.breaches).toEqual([]);
  });

  it("SA-Q76: a target-0 sleeve at 5.01% gives exactly 1 drift_abs breach and no WEIGHTS_UNAVAILABLE", () => {
    const r = run(
      funds(
        policy([
          ["equity", 0.9499],
          ["gold", 0],
        ]),
        [
          ["EQ", "94.99", "equity"],
          ["GLD", "5.01", "gold"],
        ],
      ),
    );
    expect(codes(r)).toEqual([]);
    expect(r.data.breaches).toEqual([
      {
        type: "drift_abs",
        sleeve: "gold",
        account: null,
        instrument: null,
        sector: null,
        country: null,
      },
    ]);
  });
});

describe("criterion 31: a position is one instrument summed across accounts", () => {
  it("X at 400.00 in A and 300.00 in B against a 0.65 cap is one 70.00% position and one breach", () => {
    const r = run(
      input({
        policy: policy(
          [
            ["equity", 0.7],
            ["cash", 0.3],
          ],
          { cap: 0.65 },
        ),
        positions: [pos("X", "4", "A"), pos("X", "3", "B")],
        closes: [close("X", "100.00")],
        cash: [cashRow("300.00")],
        sleeves: [["X", "equity"]],
      }),
    );
    expect(r.data.weights?.positions).toEqual([
      { instrument: "X", value: "700.00", weight_pct: "70.00" },
    ]);
    expect(r.data.breaches).toEqual([
      {
        type: "cap_at_market",
        sleeve: null,
        account: null,
        instrument: "X",
        sector: null,
        country: null,
      },
    ]);
  });

  it("cash at 80.00% is never tested against the cap", () => {
    const r = run(
      funds(
        policy(
          [
            ["equity", 0.2],
            ["cash", 0.8],
          ],
          { cap: 0.65 },
        ),
        [["F", "200.00", "equity"]],
        ["800.00"],
      ),
    );
    expect(r.data.weights?.positions.map((p) => p.instrument)).toEqual(["F"]);
    expect(r.data.breaches).toEqual([]);
  });
});

describe("SA-Q77: no sleeve", () => {
  it("a held instrument missing from the master, or with a sleeve the policy lacks, is in no_sleeve and in no sleeve", () => {
    const r = run(
      funds(policy([["equity", 1]]), [
        ["EQ", "80.00", "equity"],
        ["GHOST", "10.00", "ghost"],
        ["MISSING", "10.00", null],
      ]),
    );
    expect(r.data.no_sleeve).toEqual(["GHOST", "MISSING"]);
    expect(r.data.weights?.positions.map((p) => p.instrument)).toEqual([
      "EQ",
      "GHOST",
      "MISSING",
    ]);
    expect(sleeveOf(r, "equity")?.weight_pct).toBe("80.00");
    expect(r.data.value).toBe("100.00");
  });

  it("an unvalued no-sleeve instrument is only in unvalued", () => {
    const r = run(
      input({
        policy: policy([["equity", 1]]),
        positions: [pos("NOPRICE", "1")],
        cash: [cashRow("1")],
      }),
    );
    expect(r.data.no_sleeve).toEqual([]);
    expect(r.data.unvalued.positions.map((p) => p.instrument)).toEqual([
      "NOPRICE",
    ]);
  });

  it("a fresh book with base cash and no prices: sleeve weights 0, drift_abs on each sleeve above its band", () => {
    const r = run(
      input({
        policy: policy([
          ["equity", 0.6],
          ["bonds", 0.35],
          ["small", 0.05],
        ]),
        positions: [pos("EQ", "1"), pos("BD", "1")],
        cash: [cashRow("1000.00")],
        sleeves: [
          ["EQ", "equity"],
          ["BD", "bonds"],
        ],
      }),
    );
    expect(r.data.weights?.sleeves.map((s) => s.weight_pct)).toEqual([
      "0.00",
      "0.00",
      "0.00",
    ]);
    expect(r.data.breaches.map((b) => [b.type, b.sleeve])).toEqual([
      ["drift_abs", "bonds"],
      ["drift_abs", "equity"],
      ["drift_rel", "bonds"],
      ["drift_rel", "equity"],
      ["drift_rel", "small"],
    ]);
  });
});

describe("the selection id and the inputs", () => {
  it("carries the head ids and the selection id; the rate used is X/base only", () => {
    const r = run(
      input({
        policy: policy([["equity", 1]]),
        positions: [pos("X", "10", "A", "1", "USD")],
        closes: [close("X", "100.00", "USD")],
        rates: [rate("USD", "0.92")],
      }),
    );
    expect(r.data.inputs.policy).toBe(HEADS.policy);
    expect(r.data.inputs.positions).toBe(HEADS.positions);
    expect(r.data.inputs.prices).toMatch(/^sha256:[0-9a-f]{64}$/);
    expect(r.data.value).toBe("920.00");
  });
});

describe("input order (property)", () => {
  it("permuting positions, cash and sleeves gives byte-identical canonical data", () => {
    const pol = policy([
      ["equity", 0.6],
      ["bonds", 0.3],
      ["cash", 0.1],
    ]);
    const positions = [
      pos("EQ", "3.3", "A"),
      pos("EQ", "1.7", "B"),
      pos("BD", "7.1", "A"),
      pos("US", "2.2", "B", "1", "USD"),
      pos("NP", "1", "C"),
    ];
    const cash = [
      cashRow("10.10", "EUR", "A"),
      cashRow("5.05", "USD", "B"),
      cashRow("1", "GBP", "C"),
    ];
    const base = {
      closes: [
        close("EQ", "101.37"),
        close("BD", "52.18"),
        close("US", "32.78", "USD"),
      ],
      rates: [rate("USD", "0.915")],
      sleeves: [
        ["EQ", "equity"],
        ["BD", "bonds"],
        ["US", "equity"],
      ] as [string, string][],
    };
    const reference = canonicalJson(
      run(input({ policy: pol, positions, cash, ...base })),
    );
    fc.assert(
      fc.property(
        fc.shuffledSubarray(positions, { minLength: positions.length }),
        fc.shuffledSubarray(cash, { minLength: cash.length }),
        fc.shuffledSubarray(pol.sleeves, { minLength: pol.sleeves.length }),
        (ps, cs, ss) => {
          const shuffled = { ...pol, sleeves: ss };
          expect(
            canonicalJson(
              run(
                input({ policy: shuffled, positions: ps, cash: cs, ...base }),
              ),
            ),
          ).toBe(reference);
        },
      ),
    );
  });
});
