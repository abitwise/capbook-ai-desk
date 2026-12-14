// CAP-023 T5: concentration and exposure gaps through run() (ADR-0017 decisions
// 9, 10, 12 and 15; ADR-0002 rule 5). Criteria 1, 3, 5, 6, 8, 13 to 19, JSON and
// text. Figure-level cases are in test/core/compute/concentration.test.ts.
// Synthetic ids and values only.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { run, type Io } from "../../src/cli/main.js";
import { HOST, NOW } from "../helpers/book.js";
import {
  AS_OF,
  before,
  cashRow,
  close,
  computeBook,
  exampleBook,
  inst,
  policyOf,
  pos,
  rate,
} from "../helpers/compute-book.js";

const io: Io = {
  now: new Date(NOW),
  env: {},
  cwd: "/",
  host: HOST,
  pid: process.pid,
};

const golden = (name: string) =>
  readFileSync(new URL(`../fixtures/compute/${name}`, import.meta.url), "utf8");

type Named = { name: string; value: string; share_pct: string };
interface Data {
  limits: Record<string, string | null>;
  weights: unknown;
  cash_buckets: unknown;
  concentration: {
    sector: { names: Named[]; cash: Named; coverage_pct: string };
    country: { names: Named[]; cash: Named; coverage_pct: string };
    currency: { names: Named[]; coverage_pct: string };
    non_base_pct: string;
  } | null;
  exposure_gaps: Record<"sector" | "country" | "currency", string[]>;
  breaches: Record<string, string | null>[];
}
interface Envelope {
  data: Data;
  warnings: { code: string; message: string }[];
}

async function compute(root: string) {
  const r = await run(
    ["compute", "--book", root, "--as-of", AS_OF, "--json"],
    io,
  );
  const body = JSON.parse(r.stdout) as Envelope;
  return { code: r.code, stdout: r.stdout, body, data: body.data };
}
const text = async (root: string) =>
  (await run(["compute", "--book", root, "--as-of", AS_OF], io)).stdout;
const lines = (t: string) => t.split("\n");

type Maps = Record<string, Record<string, number>>;

/** A policy file: one sleeve `core` at 1, wide drift bands, and the given limits. */
function policy(
  limits: { sector?: number; country?: number; nonBase?: number } = {},
  base = policyOf([["core", 1]], { abs_pp: 1000, rel_pct: 1000 }),
): Record<string, unknown> {
  return {
    ...base,
    limits: {
      ...(base.limits as Record<string, number>),
      sector_max: limits.sector ?? 1,
      country_max: limits.country ?? 1,
      non_base_currency_max: limits.nonBase ?? 1,
    },
  };
}

/** One EUR fund per [id, value, maps] in sleeve `core`, quantity 1, plus EUR cash. */
function book(
  pol: Record<string, unknown>,
  funds: [string, string, Maps?][],
  cash: string[] = [],
): string {
  return computeBook({
    instruments: funds.map(([id, , m]) => ({
      ...inst(id, "core"),
      ...(m === undefined ? {} : { exposures: m }),
    })),
    positions: funds.map(([id]) => pos(id, "1")),
    cash: cash.map((a) => cashRow(a)),
    policy: pol,
    prices: {
      [before(3)]: { closes: funds.map(([id, v]) => close(id, v)), fx: [] },
    },
  });
}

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

describe("CAP-023: concentration through compute", () => {
  it("criterion 1: an unmapped instrument is the one sector gap; coverage 80.00%", async () => {
    const root = book(policy(), [
      ["A", "800.00", { sector: { technology: 1 } }],
      ["B", "200.00", { country: { US: 1 } }],
    ]);
    const { code, data } = await compute(root);
    expect(code).toBe(0);
    expect(data.exposure_gaps.sector).toEqual(["B"]);
    expect(data.concentration?.sector.coverage_pct).toBe("80.00");
    expect(data.concentration?.sector.names).toEqual([
      { name: "technology", value: "800.00", share_pct: "80.00" },
    ]);
    const t = lines(await text(root));
    expect(t).toContain('sector: "technology", value: 800.00, share: 80.00%');
    expect(t).toContain("sector coverage: 80.00%, gaps: 1");
    expect(t).toContain("sector gaps: 1");
    expect(t).toContain("sector gap: B");
  }, 10_000);

  it("criterion 3: technology at 0.40 over sector_max 0.30 is one sector_max entry", async () => {
    const root = book(policy({ sector: 0.3 }), [
      ["A", "400.00", { sector: { technology: 1 } }],
      ["B", "300.00", { sector: { energy: 1 } }],
      ["C", "300.00", { sector: { utilities: 1 } }],
    ]);
    expect((await compute(root)).data.breaches).toEqual([
      entry("sector_max", { sector: "technology" }),
    ]);
    expect(lines(await text(root))).toContain(
      'breach: sector_max, sector: "technology"',
    );
  }, 10_000);

  it.each([
    ["500040.00", []],
    ["500100.00", [entry("country_max", { country: "US" })]],
  ])(
    "criterion 5: country_max 0.50 with US at %s of 1000000.00",
    async (us, want) => {
      const root = book(policy({ country: 0.5 }), [
        ["A", us, { country: { US: 1 } }],
        ["B", `${1000000 - Number(us)}.00`, { country: { DE: 1 } }],
      ]);
      expect((await compute(root)).data.breaches).toEqual(want);
    },
    10_000,
  );

  it.each([
    ["200040.00", []],
    ["200100.00", [entry("non_base_currency_max")]],
  ])(
    "criterion 5: non_base_currency_max 0.20 with USD at %s of 1000000.00",
    async (usd, want) => {
      const root = book(policy({ nonBase: 0.2 }), [
        ["A", usd, { currency: { USD: 1 } }],
        ["B", `${1000000 - Number(usd)}.00`, { currency: { EUR: 1 } }],
      ]);
      expect((await compute(root)).data.breaches).toEqual(want);
    },
    10_000,
  );

  it("criterion 6: constructor and toString are two sector names; exit 0", async () => {
    const root = book(policy(), [
      ["A", "1000.00", { sector: { constructor: 0.6, toString: 0.4 } }],
    ]);
    const { code, data } = await compute(root);
    expect(code).toBe(0);
    expect(data.concentration?.sector.names).toEqual([
      { name: "constructor", value: "600.00", share_pct: "60.00" },
      { name: "toString", value: "400.00", share_pct: "40.00" },
    ]);
  }, 10_000);

  it("criterion 8: a USD fund with no currency map is a gap; its master currency never stands in", async () => {
    const root = computeBook({
      instruments: [
        inst("F", "core", "USD"),
        { ...inst("G", "core"), exposures: { currency: { USD: 1 } } },
      ],
      positions: [pos("F", "1", "A", "1.00", "USD"), pos("G", "1")],
      policy: policy(),
      prices: {
        [before(3)]: {
          closes: [close("F", "200.00", "USD"), close("G", "300.00")],
          fx: [rate("USD", "1")],
        },
      },
    });
    const { data } = await compute(root);
    expect(data.exposure_gaps.currency).toEqual(["F"]);
    // 300.00 of V 500.00: F is not in the numerator.
    expect(data.concentration?.non_base_pct).toBe("60.00");
    expect(data.concentration?.currency.names).toEqual([
      { name: "USD", value: "300.00", share_pct: "60.00" },
    ]);
  }, 10_000);

  it("criterion 13: 0.10 and 0.1001 sum to 2001 bp: exactly one non_base_currency_max", async () => {
    const root = book(policy({ nonBase: 0.2 }), [
      ["A", "1000.00", { currency: { USD: 1 } }],
      ["B", "1001.00", { currency: { GBP: 1 } }],
      ["C", "7999.00", { currency: { EUR: 1 } }],
    ]);
    const { data } = await compute(root);
    expect(data.concentration?.non_base_pct).toBe("20.01");
    expect(data.breaches).toEqual([entry("non_base_currency_max")]);
    const t = lines(await text(root));
    expect(t).toContain("breach: non_base_currency_max");
    expect(t).toContain("non-base currency: 20.01%");
  }, 10_000);

  it("criterion 14: V 0 gives concentration null, the gaps, the limits and the criterion 2 key set", async () => {
    const root = book(
      policy({ sector: 0.3, country: 0.5, nonBase: 0.2 }),
      [["A", "1000.00"]],
      ["-1000.00"],
    );
    const { code, body, data } = await compute(root);
    expect(code).toBe(0);
    expect(body.warnings).toEqual([
      {
        code: "WEIGHTS_UNAVAILABLE",
        message:
          "portfolio value is not above 0, so no weight-based figure is computed",
      },
    ]);
    expect(data.concentration).toBeNull();
    expect(data.exposure_gaps.sector).toEqual(["A"]);
    expect(data.breaches).toEqual([]);
    expect(data.limits).toMatchObject({
      sector_max_pct: "30.00",
      country_max_pct: "50.00",
      non_base_currency_max_pct: "20.00",
    });
    const example = (await compute(exampleBook())).data;
    expect(Object.keys(data)).toEqual(Object.keys(example));
    const t = lines(await text(root));
    expect(t).toContain("concentration: not computed (see warnings)");
    expect(t).toContain("sector gaps: 1");
    expect(t).toContain("sector gap: A");
  }, 20_000);

  it("criterion 15: a technology share of 1e9 or more is SHARE_OUT_OF_RANGE; the gaps stay", async () => {
    const m = { sector: { technology: 1 } };
    const root = computeBook({
      instruments: [
        { ...inst("P"), exposures: m },
        { ...inst("Q"), exposures: m },
      ],
      positions: [pos("P", "1"), pos("Q", "1")],
      cash: [cashRow("-999999999.50")],
      policy: policyOf([["equity", 1]]),
      prices: {
        [before(3)]: {
          closes: [close("P", "500000000.25"), close("Q", "500000000.25")],
          fx: [],
        },
      },
    });
    const { code, body, data } = await compute(root);
    expect(code).toBe(0);
    expect(body.warnings).toEqual([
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
  }, 10_000);

  it("criterion 16: the three limits in data.limits and one new text line after limits:", async () => {
    const limits = { sector: 0.3, country: 0.5, nonBase: 0.2 };
    const root = book(policy(limits, policyOf([["core", 1]])), [
      ["A", "1000.00", { sector: { technology: 0.25, energy: 0.75 } }],
    ]);
    const { data } = await compute(root);
    expect(data.limits).toEqual({
      drift_abs_pp: "5.00",
      drift_rel_pct: "25.00",
      position_max_at_market_pct: "100.00",
      sector_max_pct: "30.00",
      country_max_pct: "50.00",
      non_base_currency_max_pct: "20.00",
    });
    const t = lines(await text(root));
    const i = t.indexOf(
      "limits: drift abs 5.00 pp, drift rel 25.00%, position max at market 100.00%",
    );
    expect(i).toBeGreaterThan(0);
    expect(t[i + 1]).toBe(
      "concentration limits: sector max 30.00%, country max 50.00%, non-base currency max 20.00%",
    );
  }, 10_000);

  it("criterion 17: all seven breach types in one book, in order, six keys each, equal to the golden pair", async () => {
    const pol = {
      ...policyOf(
        [
          ["equity", 0.6],
          ["em", 0.1],
          ["bonds", 0.3],
        ],
        { floor: 0.005, excess: true, cap: 0.5 },
      ),
    };
    pol.limits = {
      ...(pol.limits as Record<string, number>),
      sector_max: 0.2,
      country_max: 0.5,
      non_base_currency_max: 0.5,
    };
    const funds: [string, string, string, Maps][] = [
      [
        "T1",
        "6600.00",
        "equity",
        { sector: { Technology: 1 }, country: { US: 1 }, currency: { USD: 1 } },
      ],
      [
        "E1",
        "700.00",
        "em",
        { sector: { energy: 1 }, country: { DE: 1 }, currency: { EUR: 1 } },
      ],
      [
        "B1",
        "2600.00",
        "bonds",
        {
          sector: { energy: 0.6, financials: 0.4 },
          country: { FR: 1 },
          currency: { EUR: 1 },
        },
      ],
    ];
    const root = computeBook({
      instruments: funds.map(([id, , s, m]) => ({
        ...inst(id, s),
        exposures: m,
      })),
      positions: funds.map(([id]) => pos(id, "1")),
      cash: [cashRow("100.00")],
      policy: pol,
      prices: {
        [before(3)]: { closes: funds.map(([id, v]) => close(id, v)), fx: [] },
      },
    });
    const r = await compute(root);
    expect(
      r.data.breaches.map((b) => [
        b.type,
        b.sector ?? b.country ?? b.sleeve ?? b.instrument,
      ]),
    ).toEqual([
      ["drift_abs", "equity"],
      ["drift_rel", "em"],
      ["cap_at_market", "T1"],
      ["cash_excess", null],
      ["sector_max", "Technology"],
      ["sector_max", "energy"],
      ["country_max", "US"],
      ["non_base_currency_max", null],
    ]);
    for (const b of r.data.breaches) {
      expect(Object.keys(b).sort()).toEqual([
        "account",
        "country",
        "instrument",
        "sector",
        "sleeve",
        "type",
      ]);
    }
    for (const b of r.data.breaches.slice(0, 4)) {
      expect([b.sector, b.country]).toEqual([null, null]);
    }
    expect(r.stdout).toBe(golden("concentration.golden.json"));
    const t = await text(root);
    expect(t).toBe(golden("concentration.golden.txt"));
    // CAP-022's four breach lines keep their bytes.
    for (const l of [
      'breach: drift_abs, sleeve: "equity"',
      'breach: drift_rel, sleeve: "em"',
      "breach: cap_at_market, instrument: T1",
      "breach: cash_excess",
    ]) {
      expect(lines(t)).toContain(l);
    }
  }, 10_000);

  it("criterion 18: an overdraft book shows sector coverage -400.00% with no warning", async () => {
    const root = book(policy(), [["A", "5000.00"]], ["-4000.00"]);
    const { code, body, data } = await compute(root);
    expect(code).toBe(0);
    expect(body.warnings.map((w) => w.code)).not.toContain(
      "WEIGHTS_UNAVAILABLE",
    );
    expect(data.concentration?.sector.coverage_pct).toBe("-400.00");
    expect(data.exposure_gaps.sector).toEqual(["A"]);
  }, 10_000);

  it("criterion 19: a 0 share is listed and case-distinct names are two names", async () => {
    const root = book(policy(), [
      ["A", "400.00", { sector: { energy: 0, utilities: 1 } }],
      ["B", "300.00", { sector: { Technology: 1 } }],
      ["C", "300.00", { sector: { technology: 1 } }],
    ]);
    const names = (await compute(root)).data.concentration?.sector.names;
    expect(names?.map((n) => n.name)).toEqual([
      "Technology",
      "energy",
      "technology",
      "utilities",
    ]);
    expect(names?.[1]).toEqual({
      name: "energy",
      value: "0.00",
      share_pct: "0.00",
    });
  }, 10_000);
});
