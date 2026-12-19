// CAP-030 T4: the pure block builder (ADR-0003 grammar; ADR-0033 decision 2;
// ADR-0002 rule 4 markdown escapes). Hand-built ComputeData, no disk. Criteria
// 2, 4, 5, 9, 11, 12, 18 and 19 in unit form. Outside characters are built from
// code points, so this file holds no raw member of the output escape set.
import { createHash } from "node:crypto";
import { describe, expect, it } from "vitest";
import type { ComputeData } from "../../../src/core/compute/figures.js";
import type { Unknown } from "../../../src/core/book/unknowns.js";
import {
  BLOCK_KINDS,
  blockOf,
  bodyOf,
  changesBody,
  inboxBody,
  kindWarnings,
  staleBody,
  unknownsBody,
  type BlockKind,
  type ValuationKind,
} from "../../../src/core/render/blocks.js";
import { assertSafeBody } from "../../helpers/render-body.js";

const H = (c: string) => `sha256:${c.repeat(64)}`;
const RLO = String.fromCodePoint(0x202e);
const HOSTILE = (s: string) => `${s}|x\ny${RLO}`;

const VALUATION: readonly ValuationKind[] = [
  "weights",
  "drift",
  "cash-buckets",
  "caps",
  "concentration",
  "coverage",
];
const WEIGHT_BASED: readonly ValuationKind[] = [
  "weights",
  "drift",
  "cash-buckets",
  "caps",
  "concentration",
];

/** A small full-coverage ComputeData; `over` replaces top-level keys. */
function data(over: Partial<ComputeData> = {}): ComputeData {
  return {
    inputs: { policy: H("1"), positions: H("2"), prices: H("3") },
    base_currency: "EUR",
    prices: { closes: [], fx: [] },
    accounts: [],
    value: "100.00",
    coverage: { valued: 2, holdings: 2, share_pct: "100.00" },
    unvalued: { positions: [], cash: [] },
    no_sleeve: [],
    limits: {
      drift_abs_pp: "5.00",
      drift_rel_pct: "25.00",
      position_max_at_market_pct: "65.00",
      sector_max_pct: "30.00",
      country_max_pct: "50.00",
      non_base_currency_max_pct: "75.00",
    },
    weights: {
      positions: [{ instrument: "X", value: "90.00", weight_pct: "90.00" }],
      sleeves: [
        {
          sleeve: "core",
          target_pct: "100.00",
          value: "90.00",
          weight_pct: "90.00",
          drift_pp: "-10.00",
          drift_rel_pct: "-10.00",
        },
        {
          sleeve: "zero",
          target_pct: "0.00",
          value: "0.00",
          weight_pct: "0.00",
          drift_pp: "0.00",
          drift_rel_pct: null,
        },
      ],
      cash_no_sleeve: { value: "10.00", weight_pct: "10.00" },
    },
    cash_buckets: {
      cash: "10.00",
      permanent: "5.00",
      excess: "5.00",
      shortfall: "0.00",
    },
    concentration: {
      sector: {
        names: [{ name: "tech", value: "90.00", share_pct: "90.00" }],
        cash: { value: "10.00", share_pct: "10.00" },
        coverage_pct: "90.00",
      },
      country: {
        names: [{ name: "US", value: "90.00", share_pct: "90.00" }],
        cash: { value: "10.00", share_pct: "10.00" },
        coverage_pct: "90.00",
      },
      currency: {
        names: [{ name: "USD", value: "90.00", share_pct: "90.00" }],
        coverage_pct: "100.00",
      },
      non_base_pct: "90.00",
    },
    exposure_gaps: { sector: [], country: [], currency: [] },
    breaches: [
      {
        type: "drift_abs",
        sleeve: "core",
        account: null,
        instrument: null,
        sector: null,
        country: null,
      },
      {
        type: "cap_at_market",
        sleeve: null,
        account: null,
        instrument: "X",
        sector: null,
        country: null,
      },
      {
        type: "cash_excess",
        sleeve: null,
        account: null,
        instrument: null,
        sector: null,
        country: null,
      },
      {
        type: "sector_max",
        sleeve: null,
        account: null,
        instrument: null,
        sector: "tech",
        country: null,
      },
    ],
    ...over,
  };
}

/** The criterion 12 shape: no weight-based figure. */
const noFigures = (over: Partial<ComputeData> = {}) =>
  data({
    value: "0.00",
    coverage: { valued: 0, holdings: 2, share_pct: "0.00" },
    weights: null,
    cash_buckets: null,
    concentration: null,
    breaches: [],
    exposure_gaps: { sector: ["G1"], country: ["G1", "G2"], currency: [] },
    ...over,
  });

const UNKNOWNS: Unknown[] = [
  {
    id: "0123456789abcdef",
    subject: "X",
    field: "sleeve",
    reason: "not in the instrument entry",
    raised_in: "instruments set",
    first_seen: 3,
  },
];

const bodyFor = (kind: BlockKind, d: ComputeData) => {
  switch (kind) {
    case "unknowns":
      return unknownsBody(UNKNOWNS);
    case "changes":
      return changesBody(null, null);
    case "stale":
      return staleBody(d);
    case "inbox":
      return inboxBody(1, 0);
    default:
      return bodyOf(kind, d);
  }
};

const NO_FIGURE = "No weight-based figure is computed (see warnings).";
const exclusion = (n: number) =>
  `Excludes ${n} unvalued holdings (see coverage).`;

describe("BLOCK_KINDS", () => {
  it("are the 10 M0 kinds in ADR-0003, then ADR-0010 order", () => {
    expect(BLOCK_KINDS).toEqual([
      "weights",
      "drift",
      "cash-buckets",
      "caps",
      "concentration",
      "coverage",
      "unknowns",
      "changes",
      "stale",
      "inbox",
    ]);
  });
});

describe("criterion 2: the marker grammar (ADR-0003)", () => {
  const VAL_REFS = {
    prices: H("3"),
    instruments: H("4"),
    positions: H("2"),
    policy: H("1"),
  };
  const refsOf = (kind: BlockKind): Record<string, string> => {
    const { policy, positions, prices } = VAL_REFS;
    switch (kind) {
      case "unknowns":
        return { unknowns: H("5") };
      case "changes":
        return { positions, base: "none" };
      case "stale":
        return { prices, positions, policy };
      case "inbox":
        return { unknowns: H("5"), prices, positions, policy };
      default:
        return VAL_REFS;
    }
  };
  const ID = "sha256:[0-9a-f]{64}";
  const HEADS = `policy=${ID} positions=${ID} prices=${ID}`;
  const REFS: Partial<Record<BlockKind, string>> = {
    unknowns: `unknowns=${ID}`,
    changes: `base=none positions=${ID}`,
    stale: HEADS,
    inbox: `${HEADS} unknowns=${ID}`,
  };
  it.each(BLOCK_KINDS)(
    "%s: begin line attributes in order, body hash of the body bytes",
    (kind) => {
      const body = bodyFor(kind, data());
      const got = blockOf(kind, "2026-11-27", refsOf(kind), body);
      const lines = got.block.split("\n");
      const begin = new RegExp(
        `^<!-- capdesk:begin v=1 block=${kind} as-of=2026-11-27 (${REFS[kind] ?? `instruments=${ID} ${HEADS}`}) body=(sha256:[0-9a-f]{64}) -->$`,
      );
      const m = begin.exec(lines[0] ?? "");
      expect(m).not.toBeNull();
      const hash = `sha256:${createHash("sha256").update(body, "utf8").digest("hex")}`;
      expect(m?.[2]).toBe(hash);
      expect(got.body).toBe(hash);
      expect(got.block).toBe(
        `${lines[0]}\n${body}<!-- capdesk:end block=${kind} -->\n`,
      );
      expect(body.endsWith("\n")).toBe(true);
      expect(body).not.toContain("\r");
    },
  );

  it("refuses an attribute value outside the grammar", () => {
    expect(() =>
      blockOf("weights", "2026-11-27", { policy: "a b" }, "x\n"),
    ).toThrow();
    expect(() => blockOf("weights", "2026 11", {}, "x\n")).toThrow();
  });
});

describe("criteria 4, 5 and 11: the exclusion line", () => {
  it.each(WEIGHT_BASED)("%s: none at full coverage", (kind) => {
    expect(bodyOf(kind, data())).not.toContain("Excludes");
  });
  it.each(WEIGHT_BASED)(
    "%s: N = 1 and N = 4 give the exact last line",
    (kind) => {
      for (const [valued, holdings] of [
        [3, 4],
        [2, 6],
      ] as const) {
        const body = bodyOf(
          kind,
          data({ coverage: { valued, holdings, share_pct: "x" } }),
        );
        const lines = body.split("\n");
        expect(lines.at(-2)).toBe(exclusion(holdings - valued));
        expect(lines.filter((l) => l.startsWith("Excludes"))).toHaveLength(1);
      }
    },
  );
  it("coverage and unknowns never carry it", () => {
    const d = data({
      coverage: { valued: 3, holdings: 4, share_pct: "75.00" },
    });
    expect(bodyOf("coverage", d)).not.toContain("Excludes");
    expect(unknownsBody(UNKNOWNS)).not.toContain("Excludes");
  });
});

describe("coverage body", () => {
  it("reads the section line and lists unvalued rows as stored, through mdInline", () => {
    const d = data({
      coverage: { valued: 2, holdings: 6, share_pct: "33.33" },
      unvalued: {
        positions: [
          {
            account: "A|1",
            instrument: "B",
            quantity: "10",
            cost_basis: "1e22",
            currency: "EUR",
            reason: "PRICE_NEVER",
          },
        ],
        cash: [
          { account: "A", currency: "USD", amount: "50", reason: "FX_NEVER" },
        ],
      },
    });
    expect(bodyOf("coverage", d)).toBe(
      [
        "Valuation coverage: valued 2 of 6 holdings (33.33%)",
        "",
        "| Account | Instrument | Quantity | Cost basis | Currency | Reason |",
        "| --- | --- | --- | --- | --- | --- |",
        "| A\\|1 | B | 10 | 1e22 | EUR | PRICE_NEVER |",
        "",
        "| Account | Currency | Amount | Reason |",
        "| --- | --- | --- | --- |",
        "| A | USD | 50 | FX_NEVER |",
        "",
      ].join("\n"),
    );
  });
  it("share_pct null gives 'valued 0 of 0 holdings' with no share", () => {
    const d = data({ coverage: { valued: 0, holdings: 0, share_pct: null } });
    expect(bodyOf("coverage", d)).toBe(
      "Valuation coverage: valued 0 of 0 holdings\n",
    );
  });
});

describe("criterion 12, unit form: no weight-based figure", () => {
  it.each(WEIGHT_BASED)(
    "%s: the no-figure line first, no %%, no limit or breach line, the exclusion line last",
    (kind) => {
      const body = bodyOf(kind, noFigures());
      const lines = body.split("\n");
      expect(lines[0]).toBe(NO_FIGURE);
      expect(body).not.toContain("%");
      expect(body).not.toMatch(/^(Limit|Breaches)/m);
      expect(lines.at(-2)).toBe(exclusion(2));
    },
  );
  it("concentration keeps each dimension's gap count and ids, and no share", () => {
    expect(bodyOf("concentration", noFigures())).toBe(
      [
        NO_FIGURE,
        "",
        "Sector gaps: 1",
        "- Sector gap: G1",
        "",
        "Country gaps: 2",
        "- Country gap: G1",
        "- Country gap: G2",
        "",
        "Currency gaps: 0",
        "",
        exclusion(2),
        "",
      ].join("\n"),
    );
  });
});

describe("criterion 18, unit form: limits", () => {
  const nulls = data({
    limits: {
      drift_abs_pp: null,
      drift_rel_pct: null,
      position_max_at_market_pct: null,
      sector_max_pct: null,
      country_max_pct: null,
      non_base_currency_max_pct: null,
    },
  });
  it("a null limit is 'not checked'", () => {
    expect(bodyOf("drift", nulls)).toContain(
      "Limits: drift abs not checked, drift rel not checked\n",
    );
    expect(bodyOf("caps", nulls)).toContain(
      "Limit: position max at market not checked\n",
    );
    expect(bodyOf("concentration", nulls)).toContain(
      "Limits: sector max not checked, country max not checked, non-base currency max not checked\n",
    );
  });
  it("set limits show compute's strings; a null drift_rel_pct is 'none (target 0)'", () => {
    const drift = bodyOf("drift", data());
    expect(drift).toContain("Limits: drift abs 5.00 pp, drift rel 25.00%\n");
    expect(drift).toContain(
      "| zero | 0.00% | 0.00% | 0.00 pp | none (target 0) |\n",
    );
    expect(drift).toContain("Breaches:\n- drift_abs: core\n");
    expect(bodyOf("caps", data())).toContain(
      "Limit: position max at market 65.00%\n\nBreaches:\n- cap_at_market: X\n",
    );
    expect(bodyOf("concentration", data())).toContain(
      "Limits: sector max 30.00%, country max 50.00%, non-base currency max 75.00%\n",
    );
  });
  it("each kind lists only its own breach types; none gives 'Breaches: none'", () => {
    expect(bodyOf("cash-buckets", data())).toContain(
      "Breaches:\n- cash_excess\n",
    );
    expect(bodyOf("concentration", data())).toContain(
      "Breaches:\n- sector_max: tech\n",
    );
    expect(bodyOf("drift", data({ breaches: [] }))).toContain(
      "Breaches: none\n",
    );
  });
});

describe("weights body", () => {
  it("lays out sleeves, the cash line, positions and no-sleeve ids", () => {
    expect(bodyOf("weights", data({ no_sleeve: ["Y"] }))).toBe(
      [
        "| Sleeve | Target | Weight |",
        "| --- | --- | --- |",
        "| core | 100.00% | 90.00% |",
        "| zero | 0.00% | 0.00% |",
        "",
        "Cash (no sleeve): 10.00%",
        "",
        "| Instrument | Weight |",
        "| --- | --- |",
        "| X | 90.00% |",
        "",
        "- No sleeve: Y",
        "",
      ].join("\n"),
    );
  });
});

describe("criterion 19, unit form: warnings per kind", () => {
  const W = [
    { code: "EXCESS_LABELS_UNAVAILABLE" as const, message: "e" },
    { code: "WEIGHTS_UNAVAILABLE" as const, message: "w" },
  ];
  it.each(BLOCK_KINDS)("%s", (kind) => {
    const codes = kindWarnings(kind, W).map((w) => w.code);
    const want = [
      ...(kind === "cash-buckets" ? ["EXCESS_LABELS_UNAVAILABLE"] : []),
      ...((WEIGHT_BASED as readonly string[]).includes(kind)
        ? ["WEIGHTS_UNAVAILABLE"]
        : []),
    ];
    expect(codes).toEqual(want);
  });
});

describe("criterion 9, unit form: outside text through mdInline", () => {
  const hostile = data({
    weights: {
      positions: [{ instrument: "X", value: "1.00", weight_pct: "50.00" }],
      sleeves: [
        {
          sleeve: HOSTILE("s"),
          target_pct: "50.00",
          value: "1.00",
          weight_pct: "50.00",
          drift_pp: "0.00",
          drift_rel_pct: "0.00",
        },
      ],
      cash_no_sleeve: null,
    },
    coverage: { valued: 1, holdings: 2, share_pct: "50.00" },
    unvalued: {
      positions: [],
      cash: [
        {
          account: HOSTILE("a"),
          currency: "USD",
          amount: "1",
          reason: "FX_NEVER",
        },
      ],
    },
    concentration: {
      sector: {
        names: [{ name: HOSTILE("t"), value: "1.00", share_pct: "50.00" }],
        cash: { value: "0.00", share_pct: "0.00" },
        coverage_pct: "100.00",
      },
      country: {
        names: [{ name: HOSTILE("c"), value: "1.00", share_pct: "50.00" }],
        cash: { value: "0.00", share_pct: "0.00" },
        coverage_pct: "100.00",
      },
      currency: { names: [], coverage_pct: "100.00" },
      non_base_pct: "0.00",
    },
    breaches: [
      {
        type: "drift_abs",
        sleeve: HOSTILE("s"),
        account: null,
        instrument: null,
        sector: null,
        country: null,
      },
      {
        type: "sector_max",
        sleeve: null,
        account: null,
        instrument: null,
        sector: HOSTILE("t"),
        country: null,
      },
    ],
  });
  it.each(VALUATION)(
    "%s: table pipes match, one line per row, no raw member",
    (kind) => {
      const body = bodyOf(kind, hostile);
      assertSafeBody(body);
      expect(body).toBe(bodyOf(kind, hostile));
    },
  );
  it("unknowns: a hostile reason", () => {
    const body = unknownsBody([{ ...UNKNOWNS[0]!, reason: HOSTILE("r") }]);
    assertSafeBody(body);
    expect(body.split("\n")).toHaveLength(4);
  });
  it("an empty unknowns list gives the fixed line", () => {
    expect(unknownsBody([])).toBe("No open unknowns.\n");
  });
});
