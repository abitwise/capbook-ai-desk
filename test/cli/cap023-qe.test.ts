// CAP-023 QE (task cap023-qe): adversarial cases for concentration and exposure
// gaps through run(), per acceptance criterion and ADR-0017 decisions 9, 10 and
// 15. It adds to test/cli/compute-concentration.test.ts. It covers the criteria that
// file leaves at figure level only (4, 9, 10, 11, 12), the "which names are listed"
// rule, every unvalued reason, names as data and the quoted text form, the domain
// with a cash sleeve, V below 0, and NFR-01 over master and row order. Synthetic
// ids and values only. No case pins which entry wins for a repeated master id
// (CAP-128 owns that rule).
import { describe, expect, it } from "vitest";
import { run, type Io } from "../../src/cli/main.js";
import { HOST, NOW } from "../helpers/book.js";
import {
  AS_OF,
  before,
  cashRow,
  close,
  computeBook,
  inst,
  policyOf,
  pos,
  rate,
  type BookSpec,
} from "../helpers/compute-book.js";

const io: Io = {
  now: new Date(NOW),
  env: {},
  cwd: "/",
  host: HOST,
  pid: process.pid,
};

type Named = { name: string; value: string; share_pct: string };
type Line = { value: string; share_pct: string };
interface Data {
  value: string;
  limits: Record<string, string | null>;
  weights: unknown;
  unvalued: {
    positions: { instrument: string; reason: string }[];
    cash: { currency: string; reason: string }[];
  };
  concentration: {
    sector: { names: Named[]; cash: Line; coverage_pct: string };
    country: { names: Named[]; cash: Line; coverage_pct: string };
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

async function compute(root: string, at: Io = io) {
  const r = await run(
    ["compute", "--book", root, "--as-of", AS_OF, "--json"],
    at,
  );
  const body = JSON.parse(r.stdout) as Envelope;
  return { code: r.code, stdout: r.stdout, body, data: body.data };
}
const text = async (root: string, at: Io = io) =>
  (await run(["compute", "--book", root, "--as-of", AS_OF], at)).stdout;
const lines = (t: string) => t.split("\n");

type Maps = Record<string, Record<string, number>>;

/** One sleeve `core` at 1, wide drift bands, floor 0.05 unlabelled, and the given limits. */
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
const concTypes = ["sector_max", "country_max", "non_base_currency_max"];
const concBreaches = (d: Data) =>
  d.breaches.filter((b) => concTypes.includes(b.type as string));

/** 25 names `<p>00`..`<p>24`, each 0.04: no name above 4%. */
const spread = (p: string) =>
  Object.fromEntries(
    Array.from({ length: 25 }, (_, i) => [
      `${p}${String(i).padStart(2, "0")}`,
      0.04,
    ]),
  );

describe("CAP-023 QE: concentration through compute", () => {
  it.each([
    ["300051.00", "30.01", 1],
    ["300049.00", "30.00", 0],
  ])(
    "criterion 4 (CLI): sector_max 0.30 with technology at %s of 1000000.00 reads %s% and gives %i breach",
    async (tech, pct, n) => {
      const rest = 1000000 - Number(tech);
      const root = book(policy({ sector: 0.3 }), [
        ["A", tech, { sector: { technology: 1 } }],
        ["B", "250000.00", { sector: { energy: 1 } }],
        ["C", "250000.00", { sector: { utilities: 1 } }],
        ["D", `${rest - 500000}.00`, { sector: { materials: 1 } }],
      ]);
      const { code, data } = await compute(root);
      expect(code).toBe(0);
      expect(
        data.concentration?.sector.names.find((x) => x.name === "technology")
          ?.share_pct,
      ).toBe(pct);
      expect(concBreaches(data)).toEqual(
        n === 1 ? [entry("sector_max", { sector: "technology" })] : [],
      );
      const t = lines(await text(root));
      expect(t.includes('breach: sector_max, sector: "technology"')).toBe(
        n === 1,
      );
    },
    10_000,
  );

  it("criterion 9 (CLI): the cash lines at 5.00% are their own fields and never tested, even over a 4% limit", async () => {
    const root = book(
      policy({ sector: 0.04, country: 0.04 }),
      [["A", "950.00", { sector: spread("s"), country: spread("C") }]],
      ["50.00"],
    );
    const { code, data } = await compute(root);
    expect(code).toBe(0);
    expect(data.value).toBe("1000.00");
    for (const d of ["sector", "country"] as const) {
      const c = data.concentration?.[d];
      expect(c?.cash).toEqual({ value: "50.00", share_pct: "5.00" });
      expect(c?.coverage_pct).toBe("100.00");
      expect(c?.names).toHaveLength(25);
      expect(c?.names.every((x) => x.share_pct === "3.80")).toBe(true);
      expect(c?.names.map((x) => x.name)).not.toContain("Cash");
      expect(data.exposure_gaps[d]).toEqual([]);
    }
    // 5.00% is above both 4.00% limits, and no name is: no concentration breach.
    expect(concBreaches(data)).toEqual([]);
    const t = lines(await text(root));
    expect(t).toContain("Cash (no sector): value: 50.00, share: 5.00%");
    expect(t).toContain("Cash (no country): value: 50.00, share: 5.00%");
    expect(t).toContain("sector coverage: 100.00%, gaps: 0");
    expect(t).toContain("country coverage: 100.00%, gaps: 0");
    expect(t).toContain("sector gaps: 0");
    expect(t.filter((l) => l.startsWith("sector gap:"))).toEqual([]);
    expect(t.filter((l) => l.startsWith("breach: sector_max"))).toEqual([]);
  }, 10_000);

  it("criterion 9 (CLI): a negative cash line is shown as computed and counts as covered", async () => {
    const root = book(
      policy({ sector: 0.01 }),
      [
        ["A", "550.00", { sector: { energy: 1 } }],
        ["B", "550.00", { sector: { utilities: 1 } }],
      ],
      ["-100.00"],
    );
    const { data } = await compute(root);
    expect(data.concentration?.sector.cash).toEqual({
      value: "-100.00",
      share_pct: "-10.00",
    });
    expect(data.concentration?.sector.coverage_pct).toBe("100.00");
    // Two names over 1%; the cash line is never a breach.
    expect(concBreaches(data).map((b) => b.sector)).toEqual([
      "energy",
      "utilities",
    ]);
  }, 10_000);

  it("criterion 10 (CLI): USD cash counts under USD; no cash field and no cash line in currency", async () => {
    const root = computeBook({
      instruments: [
        { ...inst("A", "core"), exposures: { currency: { EUR: 1 } } },
      ],
      positions: [pos("A", "1")],
      cash: [cashRow("50.00", "USD")],
      policy: policy(),
      prices: {
        [before(3)]: { closes: [close("A", "900.00")], fx: [rate("USD", "2")] },
      },
    });
    const { data } = await compute(root);
    expect(data.concentration?.currency).toEqual({
      names: [
        { name: "EUR", value: "900.00", share_pct: "90.00" },
        { name: "USD", value: "100.00", share_pct: "10.00" },
      ],
      coverage_pct: "100.00",
    });
    expect(Object.keys(data.concentration?.currency ?? {}).sort()).toEqual([
      "coverage_pct",
      "names",
    ]);
    expect(data.concentration?.non_base_pct).toBe("10.00");
    expect(data.exposure_gaps.currency).toEqual([]);
    const t = lines(await text(root));
    expect(t).toContain('currency: "USD", value: 100.00, share: 10.00%');
    expect(t).toContain("currency coverage: 100.00%, gaps: 0");
    expect(t).toContain("non-base currency: 10.00%");
    expect(t.filter((l) => l.startsWith("Cash (no currency)"))).toEqual([]);
  }, 10_000);

  it("criterion 10 (CLI): a negative USD cash row lowers the USD share (net exposure)", async () => {
    const root = computeBook({
      instruments: [
        { ...inst("A", "core"), exposures: { currency: { USD: 1 } } },
        { ...inst("B", "core"), exposures: { currency: { EUR: 1 } } },
      ],
      positions: [pos("A", "1"), pos("B", "1")],
      cash: [cashRow("-50.00", "USD")],
      policy: policy({ nonBase: 0.2 }),
      prices: {
        [before(3)]: {
          closes: [close("A", "300.00"), close("B", "800.00")],
          fx: [rate("USD", "2")],
        },
      },
    });
    const { data } = await compute(root);
    expect(data.value).toBe("1000.00");
    expect(data.concentration?.currency.names).toEqual([
      { name: "EUR", value: "800.00", share_pct: "80.00" },
      { name: "USD", value: "200.00", share_pct: "20.00" },
    ]);
    expect(data.concentration?.non_base_pct).toBe("20.00");
    // 2000 bp against 2000 bp: equal after rounding is no breach.
    expect(concBreaches(data)).toEqual([]);
  }, 10_000);

  it("criterion 11 (CLI): five instruments, the unmapped one at 60% of V: coverage 40.00% with 1 gap", async () => {
    const m = { sector: { technology: 1 } };
    const root = book(policy(), [
      ["A", "100.00", m],
      ["B", "100.00", m],
      ["C", "100.00", m],
      ["D", "100.00", m],
      ["E", "600.00"],
    ]);
    const { data } = await compute(root);
    expect(data.concentration?.sector.coverage_pct).toBe("40.00");
    expect(data.exposure_gaps.sector).toEqual(["E"]);
    expect(data.concentration?.sector.names).toEqual([
      { name: "technology", value: "400.00", share_pct: "40.00" },
    ]);
    expect(lines(await text(root))).toContain(
      "sector coverage: 40.00%, gaps: 1",
    );
  }, 10_000);

  it("criterion 1 (counts, not the rounded share): a 0.01 gap in V 1000000.00 reads 100.00% and still 1 gap", async () => {
    const root = book(policy(), [
      ["A", "999999.99", { sector: { technology: 1 } }],
      ["G", "0.01"],
    ]);
    const { data } = await compute(root);
    expect(data.concentration?.sector.coverage_pct).toBe("100.00");
    expect(data.exposure_gaps.sector).toEqual(["G"]);
    const t = lines(await text(root));
    expect(t).toContain("sector coverage: 100.00%, gaps: 1");
    expect(t).toContain("sector gaps: 1");
    expect(t).toContain("sector gap: G");
  }, 10_000);

  it("criterion 12 (CLI): PRICE_NEVER and FX_NEVER instruments are no gaps, and their maps list no name", async () => {
    const root = computeBook({
      instruments: [
        { ...inst("A", "core"), exposures: { sector: { technology: 1 } } },
        inst("B", "core"),
        inst("U", "core"),
        { ...inst("V", "core"), exposures: { sector: { mining: 1 } } },
        inst("X", "core", "GBP"),
      ],
      positions: [
        pos("A", "1"),
        pos("B", "1"),
        pos("U", "1"),
        pos("V", "1"),
        pos("X", "1", "A", "1.00", "GBP"),
      ],
      policy: policy(),
      prices: {
        [before(3)]: {
          // U and V have no close (PRICE_NEVER); X's GBP close has no rate (FX_NEVER).
          closes: [
            close("A", "800.00"),
            close("B", "200.00"),
            close("X", "500.00", "GBP"),
          ],
          fx: [],
        },
      },
    });
    const { code, data } = await compute(root);
    expect(code).toBe(0);
    expect(
      data.unvalued.positions.map((p) => [p.instrument, p.reason]),
    ).toEqual([
      ["U", "PRICE_NEVER"],
      ["V", "PRICE_NEVER"],
      ["X", "FX_NEVER"],
    ]);
    expect(data.exposure_gaps).toEqual({
      sector: ["B"],
      country: ["A", "B"],
      currency: ["A", "B"],
    });
    expect(data.concentration?.sector.coverage_pct).toBe("80.00");
    expect(data.concentration?.sector.names.map((n) => n.name)).toEqual([
      "technology",
    ]);
    const t = lines(await text(root));
    expect(t).toContain("sector gaps: 1");
    expect(t).toContain("sector gap: B");
  }, 10_000);

  it("criterion 12 (CLI): a FIGURE_OUT_OF_RANGE row is outside G; the instrument's valued row alone is the gap", async () => {
    const root = computeBook({
      instruments: [
        { ...inst("A", "core"), exposures: { sector: { technology: 1 } } },
        inst("X", "core"),
      ],
      positions: [
        pos("A", "1"),
        pos("X", "1", "A"),
        // 1e12 x 200.00 is 2e14, at or above ROW_BOUND (1e13).
        pos("X", "1000000000000", "B"),
      ],
      policy: policy(),
      prices: {
        [before(3)]: {
          closes: [close("A", "800.00"), close("X", "200.00")],
          fx: [],
        },
      },
    });
    const { code, data } = await compute(root);
    expect(code).toBe(0);
    expect(
      data.unvalued.positions.map((p) => [p.instrument, p.reason]),
    ).toEqual([["X", "FIGURE_OUT_OF_RANGE"]]);
    expect(data.value).toBe("1000.00");
    expect(data.exposure_gaps.sector).toEqual(["X"]);
    expect(data.concentration?.sector.coverage_pct).toBe("80.00");
  }, 10_000);

  it("names listed: an FX_NEVER cash row lists no currency and is no gap", async () => {
    const root = computeBook({
      instruments: [
        { ...inst("A", "core"), exposures: { currency: { EUR: 1 } } },
      ],
      positions: [pos("A", "1")],
      cash: [cashRow("70.00", "GBP"), cashRow("100.00", "EUR")],
      policy: policy(),
      prices: { [before(3)]: { closes: [close("A", "900.00")], fx: [] } },
    });
    const { data } = await compute(root);
    expect(data.unvalued.cash.map((c) => [c.currency, c.reason])).toEqual([
      ["GBP", "FX_NEVER"],
    ]);
    expect(data.value).toBe("1000.00");
    expect(data.concentration?.currency.names).toEqual([
      { name: "EUR", value: "1000.00", share_pct: "100.00" },
    ]);
    expect(data.concentration?.non_base_pct).toBe("0.00");
    expect(data.exposure_gaps.currency).toEqual([]);
  }, 10_000);

  it("names listed: master entries that are not held list no name and are no gaps", async () => {
    const root = computeBook({
      instruments: [
        { ...inst("A", "core"), exposures: { sector: { technology: 1 } } },
        { ...inst("GHOST", "core"), exposures: { sector: { ghost: 1 } } },
        inst("UNMAPPED", "core"),
      ],
      positions: [pos("A", "1")],
      policy: policy(),
      prices: { [before(3)]: { closes: [close("A", "1000.00")], fx: [] } },
    });
    const { data } = await compute(root);
    expect(data.concentration?.sector.names.map((n) => n.name)).toEqual([
      "technology",
    ]);
    expect(data.exposure_gaps).toEqual({
      sector: [],
      country: ["A"],
      currency: ["A"],
    });
  }, 10_000);

  it("criterion 8 (text): the USD fund with no currency map is written as a currency gap", async () => {
    const root = computeBook({
      instruments: [inst("F", "core", "USD")],
      positions: [pos("F", "1", "A", "1.00", "USD")],
      policy: policy(),
      prices: {
        [before(3)]: {
          closes: [close("F", "200.00", "USD")],
          fx: [rate("USD", "1")],
        },
      },
    });
    const { data } = await compute(root);
    expect(data.exposure_gaps.currency).toEqual(["F"]);
    expect(data.concentration?.currency.names).toEqual([]);
    expect(data.concentration?.non_base_pct).toBe("0.00");
    expect(data.concentration?.currency.coverage_pct).toBe("0.00");
    const t = lines(await text(root));
    expect(t).toContain("currency gaps: 1");
    expect(t).toContain("currency gap: F");
    expect(t).toContain("non-base currency: 0.00%");
  }, 10_000);

  it("criterion 6 (more names from data): integer-like and Object.prototype names are data keys in code-unit order", async () => {
    const root = book(policy({ sector: 0.15 }), [
      [
        "A",
        "1000.00",
        {
          sector: {
            "10": 0.125,
            "2": 0.125,
            Energy: 0.125,
            energy: 0.125,
            hasOwnProperty: 0.125,
            valueOf: 0.125,
            __defineGetter__: 0.125,
            isPrototypeOf: 0.125,
          },
        },
      ],
    ]);
    const { code, data } = await compute(root);
    expect(code).toBe(0);
    expect(data.concentration?.sector.names.map((n) => n.name)).toEqual([
      "10",
      "2",
      "Energy",
      "__defineGetter__",
      "energy",
      "hasOwnProperty",
      "isPrototypeOf",
      "valueOf",
    ]);
    expect(
      data.concentration?.sector.names.every(
        (n) => n.value === "125.00" && n.share_pct === "12.50",
      ),
    ).toBe(true);
    expect(concBreaches(data)).toEqual([]);
    const t = lines(await text(root)).filter((l) => l.startsWith("sector: "));
    expect(t[0]).toBe('sector: "10", value: 125.00, share: 12.50%');
    expect(t[1]).toBe('sector: "2", value: 125.00, share: 12.50%');
  }, 10_000);

  it("text mode: a name with a quote, a backslash, a newline and a tab is written in the quoted form on one line", async () => {
    const odd = 'a "b" \\ c\nd\te';
    const root = book(policy({ country: 0.5 }), [
      ["A", "600.00", { sector: { [odd]: 1 }, country: { [odd]: 1 } }],
      ["B", "400.00", { sector: { plain: 1 }, country: { DE: 1 } }],
    ]);
    const { data } = await compute(root);
    expect(data.concentration?.sector.names.map((n) => n.name)).toEqual([
      odd,
      "plain",
    ]);
    expect(data.breaches).toEqual([entry("country_max", { country: odd })]);
    const t = lines(await text(root));
    const q = '"a \\"b\\" \\\\ c\\x0ad\\x09e"';
    expect(t).toContain(`sector: ${q}, value: 600.00, share: 60.00%`);
    expect(t).toContain(`country: ${q}, value: 600.00, share: 60.00%`);
    expect(t).toContain(`breach: country_max, country: ${q}`);
    expect(t.filter((l) => l === "d\te" || l.startsWith("d\t"))).toEqual([]);
  }, 10_000);

  it("currency names are compared byte for byte with base_currency: `eur` is non-base", async () => {
    const root = book(policy({ nonBase: 0.5 }), [
      ["A", "600.00", { currency: { eur: 1 } }],
      ["B", "400.00", { currency: { EUR: 1 } }],
    ]);
    const { data } = await compute(root);
    expect(data.concentration?.currency.names).toEqual([
      { name: "EUR", value: "400.00", share_pct: "40.00" },
      { name: "eur", value: "600.00", share_pct: "60.00" },
    ]);
    expect(data.concentration?.non_base_pct).toBe("60.00");
    expect(data.breaches).toEqual([entry("non_base_currency_max")]);
  }, 10_000);

  it("a limit of 0: a share of 0 is not above it, a positive share is", async () => {
    const root = book(policy({ sector: 0 }), [
      ["A", "1000.00", { sector: { energy: 0, utilities: 1 } }],
    ]);
    const { data } = await compute(root);
    expect(data.limits.sector_max_pct).toBe("0.00");
    expect(data.breaches).toEqual([
      entry("sector_max", { sector: "utilities" }),
    ]);
  }, 10_000);

  it("two country_max entries sort by country with byCodeUnit (`US` before `de`), JSON and text", async () => {
    const root = book(policy({ country: 0.3 }), [
      ["A", "400.00", { country: { US: 1 } }],
      ["B", "350.00", { country: { de: 1 } }],
      ["C", "250.00", { country: { FR: 1 } }],
    ]);
    const { data } = await compute(root);
    expect(data.breaches).toEqual([
      entry("country_max", { country: "US" }),
      entry("country_max", { country: "de" }),
    ]);
    const t = lines(await text(root)).filter((l) => l.startsWith("breach:"));
    expect(t).toEqual([
      'breach: country_max, country: "US"',
      'breach: country_max, country: "de"',
    ]);
  }, 10_000);

  it("gap lists are in byCodeUnit id order (`-` < `.` < digits) and each id is listed once", async () => {
    const ids = ["A2", "A10", "A.1", "A1", "A-1"];
    const root = computeBook({
      instruments: ids.map((id) => inst(id, "core")),
      // A1 is held in two accounts: one gap, listed once.
      positions: [...ids.map((id) => pos(id, "1")), pos("A1", "1", "B")],
      policy: policy(),
      prices: {
        [before(3)]: { closes: ids.map((id) => close(id, "100.00")), fx: [] },
      },
    });
    const { data } = await compute(root);
    const want = ["A-1", "A.1", "A1", "A10", "A2"];
    expect(data.exposure_gaps).toEqual({
      sector: want,
      country: want,
      currency: want,
    });
    expect(data.concentration?.sector.coverage_pct).toBe("0.00");
    const t = lines(await text(root));
    expect(t.filter((l) => l.startsWith("sector gap: "))).toEqual(
      want.map((id) => `sector gap: ${id}`),
    );
  }, 10_000);

  it("criterion 14 (V below 0): concentration null, no concentration breach, gaps and limits as is; text has no figure line", async () => {
    const root = book(
      policy({ sector: 0.01, country: 0.01, nonBase: 0.01 }),
      [
        ["A", "1000.00", { sector: { technology: 1 } }],
        ["B", "500.00"],
      ],
      ["-2000.00"],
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
    expect(data.breaches).toEqual([]);
    expect(data.exposure_gaps).toEqual({
      sector: ["B"],
      country: ["A", "B"],
      currency: ["A", "B"],
    });
    expect(data.limits).toMatchObject({
      sector_max_pct: "1.00",
      country_max_pct: "1.00",
      non_base_currency_max_pct: "1.00",
    });
    const t = lines(await text(root));
    expect(t).toContain("concentration: not computed (see warnings)");
    for (const p of [
      "Cash (no ",
      "sector coverage:",
      "country coverage:",
      "currency coverage:",
      "non-base currency:",
      'sector: "',
      "breach:",
    ]) {
      expect(t.filter((l) => l.startsWith(p))).toEqual([]);
    }
    expect(t).toContain("sector gaps: 1");
    expect(t).toContain("sector gap: B");
    expect(t).toContain("country gaps: 2");
    expect(t).toContain(
      "concentration limits: sector max 1.00%, country max 1.00%, non-base currency max 1.00%",
    );
  }, 10_000);

  it("criterion 15 (text): out of the share domain, one fixed concentration line and every gap line", async () => {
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
    const t = lines(await text(root));
    expect(
      t.filter((l) => l.startsWith("concentration: ") || l.startsWith("Cash")),
    ).toEqual(["concentration: not computed (see warnings)"]);
    const gapLines = t.filter((l) => / gaps?: /.test(l));
    expect(gapLines).toEqual([
      "sector gaps: 0",
      "country gaps: 2",
      "country gap: P",
      "country gap: Q",
      "currency gaps: 2",
      "currency gap: P",
      "currency gap: Q",
    ]);
  }, 10_000);

  it("share domain: with a cash sleeve, the cash line alone at 1e9 or more gives SHARE_OUT_OF_RANGE", async () => {
    // V 1.00: P and Q in the cash sleeve at 600000000.00 each (in domain), EUR cash
    // -1199999999.00. The cash sleeve weight is 1, every name share is 6e8 or 1, and
    // only the cash line C / V (-1199999999) is outside. Exact in binary64.
    const maps = (s: string, c: string) => ({
      sector: { [s]: 1 },
      country: { [c]: 1 },
      currency: { EUR: 1 },
    });
    const root = computeBook({
      instruments: [
        { ...inst("P", "cash"), exposures: maps("a", "DE") },
        { ...inst("Q", "cash"), exposures: maps("b", "FR") },
      ],
      positions: [pos("P", "1"), pos("Q", "1")],
      cash: [cashRow("-1199999999.00")],
      policy: policyOf([["cash", 1]]),
      prices: {
        [before(3)]: {
          closes: [close("P", "600000000.00"), close("Q", "600000000.00")],
          fx: [],
        },
      },
    });
    const { code, body, data } = await compute(root);
    expect(code).toBe(0);
    expect(data.value).toBe("1.00");
    expect(body.warnings).toEqual([
      {
        code: "WEIGHTS_UNAVAILABLE",
        message:
          "a share is out of the range compute can show, so no weight-based figure is computed",
      },
    ]);
    expect(data.weights).toBeNull();
    expect(data.concentration).toBeNull();
    expect(data.breaches).toEqual([]);
    expect(data.exposure_gaps).toEqual({
      sector: [],
      country: [],
      currency: [],
    });
  }, 10_000);

  it("NFR-01: master entry order, map key order, row order and the clock and env give the same bytes", async () => {
    const pol = policy({ sector: 0.3, country: 0.5, nonBase: 0.2 });
    const entries: Record<string, unknown>[] = [
      {
        ...inst("A", "core"),
        exposures: {
          sector: { b: 0.3, a: 0.7 },
          currency: { USD: 0.5, EUR: 0.5 },
        },
      },
      {
        ...inst("B", "core"),
        exposures: {
          sector: { a: 0.1, c: 0.9 },
          country: { US: 0.2, DE: 0.8 },
        },
      },
      { ...inst("C", "core"), exposures: { country: { US: 1 } } },
      inst("D", "core"),
    ];
    const flip = (e: Record<string, unknown>) =>
      e.exposures === undefined
        ? e
        : {
            ...e,
            exposures: Object.fromEntries(
              Object.entries(e.exposures as Maps)
                .reverse()
                .map(([d, m]) => [
                  d,
                  Object.fromEntries(Object.entries(m).reverse()),
                ]),
            ),
          };
    const rows = [
      pos("A", "1"),
      pos("B", "2", "B"),
      pos("C", "3"),
      pos("D", "1", "B"),
    ];
    const cash = [
      cashRow("10.10"),
      cashRow("5.05", "USD", "B"),
      cashRow("3", "GBP"),
    ];
    const prices: BookSpec["prices"] = {
      [before(3)]: {
        closes: [
          close("A", "101.37"),
          close("B", "52.18"),
          close("C", "32.78"),
          close("D", "12.34"),
        ],
        fx: [rate("USD", "0.915"), rate("GBP", "1.17")],
      },
    };
    const one = computeBook({
      instruments: entries,
      positions: rows,
      cash,
      policy: pol,
      prices,
    });
    const two = computeBook({
      instruments: [...entries].reverse().map(flip),
      positions: [...rows].reverse(),
      cash: [...cash].reverse(),
      policy: pol,
      prices,
    });
    const other: Io = {
      ...io,
      now: new Date(Date.parse(NOW) + 86_400_000 * 40),
      env: { TZ: "Pacific/Kiritimati", LANG: "de_DE.UTF-8", LC_ALL: "tr_TR" },
    };
    const a = await compute(one);
    expect(a.data.concentration).not.toBeNull();
    expect((await compute(two, other)).stdout).toBe(a.stdout);
    expect(await text(two, other)).toBe(await text(one));
  }, 20_000);
});
