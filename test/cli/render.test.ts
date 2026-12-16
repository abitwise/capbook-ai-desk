// CAP-030 T8: `capdesk render <kind>` through run() with DEFAULT_COMMANDS.
// Criteria 4 to 7, 10 to 12, 14 (example ref), 17 and 18, and the unknown kind.
// Every figure is checked against `compute --json` on the same book and as-of.
// Synthetic ids and values only.
import { createHash } from "node:crypto";
import { describe, expect, it } from "vitest";
import { run, type Io } from "../../src/cli/main.js";
import { HOST, makeBook, NOW, snapshot } from "../helpers/book.js";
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
} from "../helpers/compute-book.js";

const io: Io = {
  now: new Date(NOW),
  env: {},
  cwd: "/",
  host: HOST,
  pid: process.pid,
};

interface Problem {
  code: string;
  message: string;
}
interface Envelope {
  ok: boolean;
  command: string;
  data: Record<string, unknown>;
  errors: Problem[];
  warnings: Problem[];
}
interface RenderData {
  kind: string;
  refs: Record<string, string>;
  body: string;
  block: string;
}
type Compute = {
  inputs: { policy: string; positions: string; prices: string };
  coverage: { share_pct: string | null };
  limits: Record<string, string | null>;
  weights: {
    positions: { weight_pct: string }[];
    sleeves: {
      sleeve: string;
      target_pct: string;
      weight_pct: string;
      drift_pp: string;
      drift_rel_pct: string | null;
    }[];
    cash_no_sleeve: { weight_pct: string } | null;
  };
  cash_buckets: Record<"cash" | "permanent" | "excess" | "shortfall", string>;
  concentration: {
    sector: {
      names: { share_pct: string }[];
      cash: { share_pct: string };
      coverage_pct: string;
    };
    country: {
      names: { share_pct: string }[];
      cash: { share_pct: string };
      coverage_pct: string;
    };
    currency: { names: { share_pct: string }[]; coverage_pct: string };
    non_base_pct: string;
  };
};

const WEIGHT_BASED = [
  "weights",
  "drift",
  "cash-buckets",
  "caps",
  "concentration",
];
const VALUATION = [...WEIGHT_BASED, "coverage"];
const NO_FIGURE = "No weight-based figure is computed (see warnings).";
const FIRST =
  "portfolio value is not above 0, so no weight-based figure is computed";

async function renderJson(root: string, kind: string, ...extra: string[]) {
  const r = await run(
    ["render", kind, "--book", root, "--as-of", AS_OF, ...extra, "--json"],
    io,
  );
  const body = JSON.parse(r.stdout) as Envelope;
  return { code: r.code, body, data: body.data as unknown as RenderData };
}

const renderText = (root: string, kind: string) =>
  run(["render", kind, "--book", root, "--as-of", AS_OF], io);

async function computeData(root: string): Promise<Compute> {
  const r = await run(
    ["compute", "--book", root, "--as-of", AS_OF, "--json"],
    io,
  );
  expect(r.code).toBe(0);
  return (JSON.parse(r.stdout) as Envelope).data as unknown as Compute;
}

/** The body lines: everything between the begin and the end line. */
const bodyLines = (block: string) => block.split("\n").slice(1, -2);

const sha = (s: string) =>
  `sha256:${createHash("sha256").update(s, "utf8").digest("hex")}`;

/** Every decimal figure in a body, in body order. */
const figures = (body: string) => body.match(/-?[0-9]+\.[0-9]+/g) ?? [];

/** The `compute` strings each kind shows, in the plan's body order. */
function expectedFigures(kind: string, d: Compute): string[] {
  const w = d.weights;
  const l = d.limits;
  const c = d.concentration;
  const nonNull = (xs: (string | null)[]) =>
    xs.filter((x): x is string => x !== null);
  switch (kind) {
    case "weights":
      return [
        ...w.sleeves.flatMap((s) => [s.target_pct, s.weight_pct]),
        ...(w.cash_no_sleeve === null ? [] : [w.cash_no_sleeve.weight_pct]),
        ...w.positions.map((p) => p.weight_pct),
      ];
    case "drift":
      return nonNull([
        l.drift_abs_pp ?? null,
        l.drift_rel_pct ?? null,
        ...w.sleeves.flatMap((s) => [
          s.target_pct,
          s.weight_pct,
          s.drift_pp,
          s.drift_rel_pct,
        ]),
      ]);
    case "cash-buckets": {
      const b = d.cash_buckets;
      return [b.cash, b.permanent, b.excess, b.shortfall];
    }
    case "caps":
      return nonNull([l.position_max_at_market_pct ?? null]);
    case "concentration":
      return nonNull([
        l.sector_max_pct ?? null,
        l.country_max_pct ?? null,
        l.non_base_currency_max_pct ?? null,
        ...c.sector.names.map((n) => n.share_pct),
        c.sector.cash.share_pct,
        c.sector.coverage_pct,
        ...c.country.names.map((n) => n.share_pct),
        c.country.cash.share_pct,
        c.country.coverage_pct,
        ...c.currency.names.map((n) => n.share_pct),
        c.currency.coverage_pct,
        c.non_base_pct,
      ]);
    default:
      return nonNull([d.coverage.share_pct]);
  }
}

describe("criteria 5, 10 and 17: the example book", () => {
  it("criterion 10: every figure is compute's string in body order, and the stored refs equal data.inputs", async () => {
    const root = exampleBook();
    const d = await computeData(root);
    for (const kind of VALUATION) {
      const { code, data } = await renderJson(root, kind);
      expect(code, kind).toBe(0);
      expect({
        kind,
        figures: figures(bodyLines(data.block).join("\n")),
      }).toEqual({
        kind,
        figures: expectedFigures(kind, d),
      });
      expect(data.refs.policy).toBe(d.inputs.policy);
      expect(data.refs.positions).toBe(d.inputs.positions);
      expect(data.refs.prices).toBe(d.inputs.prices);
      const begin = data.block.split("\n")[0] ?? "";
      expect(begin).toContain(` policy=${d.inputs.policy} `);
      expect(begin).toContain(` positions=${d.inputs.positions} `);
      expect(begin).toContain(` prices=${d.inputs.prices} `);
    }
  }, 30_000);

  it("criterion 5: no weight-based body holds the exclusion line at full coverage", async () => {
    const root = exampleBook();
    for (const kind of WEIGHT_BASED) {
      const { data } = await renderJson(root, kind);
      expect(data.body.length).toBeGreaterThan(0);
      expect(data.block, kind).not.toContain("Excludes");
    }
  }, 20_000);

  it("criterion 17: data is {block, body, kind, refs}; data.block is the text stdout; unknowns has refs {unknowns}", async () => {
    const root = exampleBook();
    const { code, body, data } = await renderJson(root, "weights");
    expect(code).toBe(0);
    expect(body.command).toBe("render weights");
    expect(Object.keys(data).sort()).toEqual(["block", "body", "kind", "refs"]);
    expect(data.kind).toBe("weights");
    expect(Object.keys(data.refs).sort()).toEqual([
      "instruments",
      "policy",
      "positions",
      "prices",
    ]);
    const text = await renderText(root, "weights");
    expect(text.code).toBe(0);
    expect(text.stderr).toBe("");
    expect(text.stdout).toBe(data.block);
    const begin = data.block.split("\n")[0] ?? "";
    expect(begin).toContain(` instruments=${data.refs.instruments} `);
    expect(begin.endsWith(` body=${data.body} -->`)).toBe(true);
    const unk = await renderJson(root, "unknowns");
    expect(unk.code).toBe(0);
    expect(Object.keys(unk.data.refs)).toEqual(["unknowns"]);
    expect(Object.keys(unk.data).sort()).toEqual([
      "block",
      "body",
      "kind",
      "refs",
    ]);
  }, 20_000);

  it("criterion 14: instruments= is the hash of the hand-written canonical JSON of the held entries", async () => {
    const { data } = await renderJson(exampleBook(), "weights");
    const json =
      "[" +
      [
        '{"currency":"EUR","id":"BOND-EUR-CORP","isin":"ZZ0DEMO00058","name":"Dune Euro Corporate Bond Fund","sleeve":"bonds","symbol":"ECRP","type":"fund"}',
        '{"currency":"EUR","exposures":{"country":{"DE":"0.3","ES":"0.18","FR":"0.3","IT":"0.22"},"currency":{"EUR":"1"},"sector":{"financials":"0.1","government":"0.9"}},"id":"BOND-EUR-GOV","isin":"ZZ0DEMO00041","name":"Elm Euro Government Bond Fund","sleeve":"bonds","symbol":"EGOV","type":"fund"}',
        '{"currency":"USD","exposures":{"country":{"CN":"0.3","IN":"0.2","TW":"0.17","other":"0.33"},"currency":{"CNY":"0.3","INR":"0.2","TWD":"0.17","other":"0.33"},"sector":{"consumer":"0.14","energy":"0.08","financials":"0.22","industrials":"0.09","materials":"0.08","other":"0.12","technology":"0.27"}},"id":"EQ-EM-USD","isin":"ZZ0DEMO00033","name":"Cedar Emerging Markets Index Fund USD","sleeve":"equity-em","symbol":"EMUS","type":"fund"}',
        '{"currency":"EUR","exposures":{"country":{"DE":"0.03","FR":"0.03","GB":"0.04","JP":"0.06","US":"0.62","other":"0.22"},"currency":{"EUR":"0.14","GBP":"0.04","JPY":"0.06","USD":"0.62","other":"0.14"},"sector":{"consumer":"0.21","energy":"0.05","financials":"0.16","healthcare":"0.12","industrials":"0.11","other":"0.11","technology":"0.24"}},"id":"EQ-WORLD-A","isin":"ZZ0DEMO00017","name":"Atlas World Index ETF","sleeve":"equity-global","symbol":"WRLA","type":"etf"}',
        '{"currency":"EUR","exposures":{"country":{"DE":"0.04","FR":"0.04","GB":"0.05","JP":"0.07","US":"0.58","other":"0.22"},"currency":{"EUR":"0.16","GBP":"0.05","JPY":"0.07","USD":"0.58","other":"0.14"},"sector":{"consumer":"0.2","energy":"0.06","financials":"0.17","healthcare":"0.12","industrials":"0.12","other":"0.11","technology":"0.22"}},"id":"EQ-WORLD-B","isin":"ZZ0DEMO00025","name":"Borealis All-World Equity ETF","sleeve":"equity-global","symbol":"WRLB","type":"etf"}',
      ].join(",") +
      "]";
    expect(data.refs.instruments).toBe(sha(json));
  }, 10_000);

  it("a policy vehicle that is not held is in instruments=; an unrelated entry is not", async () => {
    const policy = policyOf([["equity", 1]]);
    (policy.sleeves as Record<string, unknown>[])[0]!.vehicles = [
      { instrument: "VEH", weight: 1 },
    ];
    const spec = (extra: Record<string, unknown>[]) => ({
      instruments: [inst("EQ", "equity"), inst("VEH", "equity"), ...extra],
      positions: [pos("EQ", "1")],
      policy,
      prices: { [before(1)]: { closes: [close("EQ", "10.00")], fx: [] } },
    });
    const a = await renderJson(computeBook(spec([])), "weights");
    const b = await renderJson(
      computeBook(spec([inst("OTHER", "equity")])),
      "weights",
    );
    expect(a.code).toBe(0);
    const entry = (id: string) =>
      `{"currency":"EUR","id":"${id}","name":"n","sleeve":"equity","type":"fund"}`;
    expect(a.data.refs.instruments).toBe(
      sha(`[${entry("EQ")},${entry("VEH")}]`),
    );
    expect(b.data.refs.instruments).toBe(a.data.refs.instruments);
  }, 20_000);
});

describe("criterion 4: 1 never-priced holding of 4", () => {
  it("weights holds the exclusion line; coverage reads 3 of 4 (75.00%) and lists the PRICE_NEVER row as stored", async () => {
    const ids = ["P1", "P2", "P3", "NP"];
    const root = computeBook({
      instruments: ids.map((i) => inst(i, "equity")),
      positions: ids.map((i) => pos(i, "12", "A", "345.60")),
      policy: policyOf([["equity", 1]]),
      prices: {
        [before(1)]: {
          closes: ["P1", "P2", "P3"].map((i) => close(i, "10.00")),
          fx: [],
        },
      },
    });
    const w = await renderJson(root, "weights");
    expect(w.code).toBe(0);
    const lines = bodyLines(w.data.block);
    expect(lines.filter((l) => l.startsWith("Excludes"))).toEqual([
      "Excludes 1 unvalued holdings (see coverage).",
    ]);
    const c = await renderJson(root, "coverage");
    expect(c.code).toBe(0);
    expect(bodyLines(c.data.block)).toEqual([
      "Valuation coverage: valued 3 of 4 holdings (75.00%)",
      "",
      "| Account | Instrument | Quantity | Cost basis | Currency | Reason |",
      "| --- | --- | --- | --- | --- | --- |",
      "| A | NP | 12 | 345.60 | EUR | PRICE_NEVER |",
    ]);
  }, 20_000);
});

describe("criterion 6: a book fresh from init", () => {
  it("render weights exits 2 with POLICY_HEAD_NONE then POSITIONS_HEAD_NONE, data {} and the book unchanged; unknowns exits 0", async () => {
    const root = makeBook();
    const before = snapshot(root);
    const { code, body } = await renderJson(root, "weights");
    expect(code).toBe(2);
    expect(body.errors.map((e) => e.code)).toEqual([
      "POLICY_HEAD_NONE",
      "POSITIONS_HEAD_NONE",
    ]);
    // Criterion 17: no block on exit 2.
    expect(body.data).toEqual({});
    expect(snapshot(root)).toEqual(before);
    const unk = await renderText(root, "unknowns");
    expect(unk.code).toBe(0);
    expect(bodyLines(unk.stdout)).toEqual(["No open unknowns."]);
    expect(snapshot(root)).toEqual(before);
  }, 20_000);
});

describe("criterion 7: cash and the cash sleeve", () => {
  const book = (sleeves: [string, number][]) =>
    computeBook({
      instruments: [inst("EQ", "equity")],
      positions: [pos("EQ", "1")],
      cash: [cashRow("100.00")],
      policy: policyOf(sleeves),
      prices: { [before(3)]: { closes: [close("EQ", "900.00")], fx: [] } },
    });

  it("no cash sleeve: exactly one 'Cash (no sleeve)' line with compute's weight", async () => {
    const root = book([["equity", 1]]);
    const d = await computeData(root);
    const { data } = await renderJson(root, "weights");
    const cash = bodyLines(data.block).filter((l) =>
      l.startsWith("Cash (no sleeve)"),
    );
    expect(cash).toEqual([
      `Cash (no sleeve): ${d.weights.cash_no_sleeve?.weight_pct}%`,
    ]);
    expect(d.weights.cash_no_sleeve?.weight_pct).toBe("10.00");
  }, 20_000);

  it("a cash sleeve: no such line, and the cash row holds compute's weight", async () => {
    const root = book([
      ["equity", 0.9],
      ["cash", 0.1],
    ]);
    const d = await computeData(root);
    const { data } = await renderJson(root, "weights");
    expect(data.block).not.toContain("Cash (no sleeve)");
    const row = d.weights.sleeves.find((s) => s.sleeve === "cash");
    expect(row?.weight_pct).toBe("10.00");
    expect(bodyLines(data.block)).toContain(
      `| cash | ${row?.target_pct}% | ${row?.weight_pct}% |`,
    );
  }, 20_000);
});

describe("criterion 11: four unvalued rows of six", () => {
  it("coverage reads 2 of 6 (33.33%) with B, C, D and the USD cash row as stored; weights excludes 4", async () => {
    const root = computeBook({
      instruments: [
        inst("A", "equity"),
        inst("B", "equity"),
        inst("C", "equity", "USD"),
        inst("D", "equity"),
      ],
      positions: [
        pos("A", "1"),
        pos("B", "2", "A", "20.00"),
        pos("C", "3", "A", "30.00", "USD"),
        pos("D", "4", "A", "40.00"),
      ],
      cash: [cashRow("100"), cashRow("50", "USD")],
      policy: policyOf([["equity", 1]]),
      prices: {
        [before(2)]: {
          closes: [
            close("A", "10.00"),
            close("C", "5.00", "USD"),
            close("D", "10000000000000000000000"),
          ],
          fx: [],
        },
      },
    });
    const c = await renderJson(root, "coverage");
    expect(c.code).toBe(0);
    expect(bodyLines(c.data.block)).toEqual([
      "Valuation coverage: valued 2 of 6 holdings (33.33%)",
      "",
      "| Account | Instrument | Quantity | Cost basis | Currency | Reason |",
      "| --- | --- | --- | --- | --- | --- |",
      "| A | B | 2 | 20.00 | EUR | PRICE_NEVER |",
      "| A | C | 3 | 30.00 | USD | FX_NEVER |",
      "| A | D | 4 | 40.00 | EUR | FIGURE_OUT_OF_RANGE |",
      "",
      "| Account | Currency | Amount | Reason |",
      "| --- | --- | --- | --- |",
      "| A | USD | 50 | FX_NEVER |",
    ]);
    const w = await renderJson(root, "weights");
    expect(
      bodyLines(w.data.block).filter((l) => l.startsWith("Excludes")),
    ).toEqual(["Excludes 4 unvalued holdings (see coverage)."]);
  }, 20_000);
});

describe("criterion 12: no weight-based figure", () => {
  const twoFunds = () =>
    computeBook({
      instruments: [inst("F1", "equity"), inst("F2", "equity")],
      positions: [pos("F1", "1"), pos("F2", "1")],
      policy: policyOf([["equity", 1]]),
    });

  it("each of the five exits 0 with one WEIGHTS_UNAVAILABLE, the no-figure line, no %, the exclusion line; twice byte-equal", async () => {
    const root = twoFunds();
    for (const kind of WEIGHT_BASED) {
      const { code, body, data } = await renderJson(root, kind);
      expect(code, kind).toBe(0);
      expect(body.warnings).toEqual([
        { code: "WEIGHTS_UNAVAILABLE", message: FIRST },
      ]);
      const lines = bodyLines(data.block);
      expect(lines[0], kind).toBe(NO_FIGURE);
      expect(lines.join("\n")).not.toContain("%");
      expect(lines.filter((l) => /^(Limit|Breaches)/.test(l))).toEqual([]);
      expect(lines.at(-1)).toBe("Excludes 2 unvalued holdings (see coverage).");
      const again = await renderJson(root, kind);
      expect(again.data.block).toBe(data.block);
      if (kind === "concentration") {
        expect(lines).toEqual([
          NO_FIGURE,
          "",
          "Sector gaps: 0",
          "",
          "Country gaps: 0",
          "",
          "Currency gaps: 0",
          "",
          "Excludes 2 unvalued holdings (see coverage).",
        ]);
      }
    }
  }, 30_000);

  it("coverage exits 0 with no WEIGHTS_UNAVAILABLE and reads 0 of 2 (0.00%); no rows reads 0 of 0 with no share", async () => {
    const c = await renderJson(twoFunds(), "coverage");
    expect(c.code).toBe(0);
    expect(c.body.warnings).toEqual([]);
    expect(bodyLines(c.data.block)[0]).toBe(
      "Valuation coverage: valued 0 of 2 holdings (0.00%)",
    );
    const empty = computeBook({
      positions: [],
      policy: policyOf([["equity", 1]]),
    });
    const e = await renderJson(empty, "coverage");
    expect(e.code).toBe(0);
    expect(bodyLines(e.data.block)).toEqual([
      "Valuation coverage: valued 0 of 0 holdings",
    ]);
  }, 20_000);
});

describe("criterion 18: limits beside breaches", () => {
  const breachBook = (abs_pp = 5) => {
    const policy = policyOf(
      [
        ["equity", 0.5],
        ["bonds", 0.5],
      ],
      { abs_pp, cap: 0.6 },
    );
    (policy.limits as Record<string, number>).sector_max = 0.3;
    return computeBook({
      instruments: [
        { ...inst("EQ", "equity"), exposures: { sector: { tech: 1 } } },
        inst("BD", "bonds"),
      ],
      positions: [pos("EQ", "1"), pos("BD", "1")],
      policy,
      prices: {
        [before(1)]: {
          closes: [close("EQ", "700.00"), close("BD", "300.00")],
          fx: [],
        },
      },
    });
  };

  it("drift, caps and concentration show compute's limit strings and their breaches", async () => {
    const root = breachBook();
    const d = await computeData(root);
    const l = d.limits;
    const drift = (await renderJson(root, "drift")).data.block;
    expect(drift).toContain(
      `\nLimits: drift abs ${l.drift_abs_pp} pp, drift rel ${l.drift_rel_pct}%\n`,
    );
    expect(drift).toContain("\n- drift_abs: equity\n");
    const caps = (await renderJson(root, "caps")).data.block;
    expect(caps).toContain(
      `\nLimit: position max at market ${l.position_max_at_market_pct}%\n`,
    );
    expect(caps).toContain("\n- cap_at_market: EQ\n");
    const conc = (await renderJson(root, "concentration")).data.block;
    expect(conc).toContain(
      `\nLimits: sector max ${l.sector_max_pct}%, country max ${l.country_max_pct}%, non-base currency max ${l.non_base_currency_max_pct}%\n`,
    );
    expect(conc).toContain("\n- sector_max: tech\n");
    expect([l.position_max_at_market_pct, l.sector_max_pct]).toEqual([
      "60.00",
      "30.00",
    ]);
  }, 30_000);

  it("abs_pp 1e14 (compute null) is 'drift abs not checked'", async () => {
    const root = breachBook(1e14);
    expect((await computeData(root)).limits.drift_abs_pp).toBeNull();
    const drift = (await renderJson(root, "drift")).data.block;
    expect(drift).toContain(
      "\nLimits: drift abs not checked, drift rel 25.00%\n",
    );
  }, 20_000);
});

describe("usage (ADR-0034 decision 2)", () => {
  it.each([["render", "nope"], ["render"], ["render", "Weights"]])(
    "%s %s: exactly 1 COMMAND_UNKNOWN, exit 2",
    async (...argv) => {
      const r = await run([...argv, "--book", makeBook(), "--json"], io);
      expect(r.code).toBe(2);
      const body = JSON.parse(r.stdout) as Envelope;
      expect(body.errors.map((e) => e.code)).toEqual(["COMMAND_UNKNOWN"]);
    },
    10_000,
  );

  it("a positional after the kind is ARGUMENT_UNEXPECTED", async () => {
    const r = await run(
      ["render", "weights", "x", "--book", makeBook(), "--json"],
      io,
    );
    expect(r.code).toBe(2);
    expect(
      (JSON.parse(r.stdout) as Envelope).errors.map((e) => e.code),
    ).toEqual(["ARGUMENT_UNEXPECTED"]);
  }, 10_000);
});
