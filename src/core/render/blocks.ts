// The computed blocks of `render` (CAP-030; ADR-0003 marker grammar, ADR-0010
// refs, ADR-0033 decisions 1 and 2, ADR-0017 decisions 8 to 15). Pure: no disk,
// no clock. Every figure is `compute`'s `data` string, written as it is. Every
// book string goes through mdInline, and every line starts with text this file
// writes (ADR-0002 rule 4, the line rule). Layout and fixed texts: the Tech Lead
// plans (notes effb19b4 and, for changes, stale and inbox, 56dab4a4); the golden
// files pin them.
import type { Unknown } from "../book/unknowns.js";
import type { WarningCode } from "../codes.js";
import type { ComputeData } from "../compute/figures.js";
import { sha256 } from "../model/hash.js";
import { mdInline } from "../model/escape.js";
import { byCodeUnit } from "../model/order.js";
import type { ListDiff, VersionDiff } from "../positions/diff.js";
import type { Problem } from "../result.js";

/** The M0 block kinds, in ADR-0003 order, then the ADR-0010 ones (CAP-046). */
export const BLOCK_KINDS = [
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
] as const;
export type BlockKind = (typeof BLOCK_KINDS)[number];
export type ValuationKind = Exclude<
  BlockKind,
  "unknowns" | "changes" | "stale" | "inbox"
>;

/** The kinds whose figures are weight-based (ADR-0017 decision 9). */
const WEIGHT_BASED: readonly BlockKind[] = [
  "weights",
  "drift",
  "cash-buckets",
  "caps",
  "concentration",
];

type Breach = ComputeData["breaches"][number];
type Section = string[];

const NO_FIGURE = "No weight-based figure is computed (see warnings).";
const m = mdInline;

/** A table with a header row, or nothing when it has no rows. */
const table = (header: string[], rows: string[][]): Section =>
  rows.length === 0
    ? []
    : [header, header.map(() => "---"), ...rows].map(
        (cells) => `| ${cells.join(" | ")} |`,
      );

/** `<label> <value><unit>`, or `<label> not checked` for a null limit. */
const limitText = (label: string, v: string | null, unit: string) =>
  v === null ? `${label} not checked` : `${label} ${v}${unit}`;

/** The breach subject, through mdInline; cash_excess and non_base_currency_max have none. */
const subjectOf = (b: Breach) =>
  b.sleeve ?? b.instrument ?? b.sector ?? b.country;

function breaches(d: ComputeData, types: readonly Breach["type"][]): Section {
  const list = d.breaches.filter((b) => types.includes(b.type));
  if (list.length === 0) return ["Breaches: none"];
  return [
    "Breaches:",
    ...list.map((b) => {
      const s = subjectOf(b);
      return s === null ? `- ${b.type}` : `- ${b.type}: ${m(s)}`;
    }),
  ];
}

/** The exclusion line when holdings are unvalued (ADR-0010 as amended). */
function exclusion(d: ComputeData): Section {
  const n = d.coverage.holdings - d.coverage.valued;
  return n > 0 ? [`Excludes ${n} unvalued holdings (see coverage).`] : [];
}

const Dims = [
  ["sector", "Sector"],
  ["country", "Country"],
  ["currency", "Currency"],
] as const;

const gapLines = (d: ComputeData, dim: (typeof Dims)[number]) =>
  d.exposure_gaps[dim[0]].map((id) => `- ${dim[1]} gap: ${m(id)}`);

function weightsBody(d: ComputeData): Section[] {
  const w = d.weights;
  const noSleeve = d.no_sleeve.map((id) => `- No sleeve: ${m(id)}`);
  if (w === null) return [[NO_FIGURE], noSleeve, exclusion(d)];
  return [
    table(
      ["Sleeve", "Target", "Weight"],
      w.sleeves.map((s) => [
        m(s.sleeve),
        `${s.target_pct}%`,
        `${s.weight_pct}%`,
      ]),
    ),
    w.cash_no_sleeve === null
      ? []
      : [`Cash (no sleeve): ${w.cash_no_sleeve.weight_pct}%`],
    table(
      ["Instrument", "Weight"],
      w.positions.map((p) => [m(p.instrument), `${p.weight_pct}%`]),
    ),
    noSleeve,
    exclusion(d),
  ];
}

function driftBody(d: ComputeData): Section[] {
  const w = d.weights;
  if (w === null) return [[NO_FIGURE], exclusion(d)];
  return [
    [
      `Limits: ${limitText("drift abs", d.limits.drift_abs_pp, " pp")}, ${limitText("drift rel", d.limits.drift_rel_pct, "%")}`,
    ],
    table(
      ["Sleeve", "Target", "Weight", "Drift", "Drift rel"],
      w.sleeves.map((s) => [
        m(s.sleeve),
        `${s.target_pct}%`,
        `${s.weight_pct}%`,
        `${s.drift_pp} pp`,
        s.drift_rel_pct === null ? "none (target 0)" : `${s.drift_rel_pct}%`,
      ]),
    ),
    breaches(d, ["drift_abs", "drift_rel"]),
    exclusion(d),
  ];
}

function capsBody(d: ComputeData): Section[] {
  if (d.weights === null) return [[NO_FIGURE], exclusion(d)];
  return [
    [
      `Limit: ${limitText("position max at market", d.limits.position_max_at_market_pct, "%")}`,
    ],
    breaches(d, ["cap_at_market"]),
    exclusion(d),
  ];
}

function cashBucketsBody(d: ComputeData): Section[] {
  const b = d.cash_buckets;
  if (b === null) return [[NO_FIGURE], exclusion(d)];
  return [
    table(
      ["Bucket", `Amount (${m(d.base_currency)})`],
      [
        ["Cash", b.cash],
        ["Permanent", b.permanent],
        ["Excess", b.excess],
        ["Shortfall", b.shortfall],
      ],
    ),
    breaches(d, ["cash_excess"]),
    exclusion(d),
  ];
}

function concentrationBody(d: ComputeData): Section[] {
  const c = d.concentration;
  if (c === null) {
    return [
      [NO_FIGURE],
      ...Dims.map((dim) => [
        `${dim[1]} gaps: ${d.exposure_gaps[dim[0]].length}`,
        ...gapLines(d, dim),
      ]),
      exclusion(d),
    ];
  }
  const l = d.limits;
  const sections: Section[] = [
    [
      `Limits: ${[
        limitText("sector max", l.sector_max_pct, "%"),
        limitText("country max", l.country_max_pct, "%"),
        limitText("non-base currency max", l.non_base_currency_max_pct, "%"),
      ].join(", ")}`,
    ],
  ];
  for (const dim of Dims) {
    const fig = c[dim[0]];
    sections.push(
      table(
        [dim[1], "Share"],
        fig.names.map((n) => [m(n.name), `${n.share_pct}%`]),
      ),
      [
        ...("cash" in fig
          ? [`Cash (no ${dim[0]}): ${fig.cash.share_pct}%`]
          : []),
        `${dim[1]} coverage: ${fig.coverage_pct}%, gaps: ${d.exposure_gaps[dim[0]].length}`,
        ...gapLines(d, dim),
      ],
    );
  }
  sections.push(
    [`Non-base currency: ${c.non_base_pct}%`],
    breaches(d, ["sector_max", "country_max", "non_base_currency_max"]),
    exclusion(d),
  );
  return sections;
}

function coverageBody(d: ComputeData): Section[] {
  const { valued, holdings, share_pct } = d.coverage;
  return [
    [
      share_pct === null
        ? `Valuation coverage: valued ${valued} of ${holdings} holdings`
        : `Valuation coverage: valued ${valued} of ${holdings} holdings (${share_pct}%)`,
    ],
    table(
      ["Account", "Instrument", "Quantity", "Cost basis", "Currency", "Reason"],
      d.unvalued.positions.map((p) => [
        m(p.account),
        m(p.instrument),
        m(p.quantity),
        m(p.cost_basis),
        m(p.currency),
        p.reason,
      ]),
    ),
    table(
      ["Account", "Currency", "Amount", "Reason"],
      d.unvalued.cash.map((r) => [
        m(r.account),
        m(r.currency),
        m(r.amount),
        r.reason,
      ]),
    ),
  ];
}

/** Sections joined by one empty line, empty ones dropped; every line ends in LF. */
const join = (sections: Section[]) =>
  sections
    .filter((s) => s.length > 0)
    .map((s) => s.map((line) => `${line}\n`).join(""))
    .join("\n");

const BODIES: Record<ValuationKind, (d: ComputeData) => Section[]> = {
  weights: weightsBody,
  drift: driftBody,
  "cash-buckets": cashBucketsBody,
  caps: capsBody,
  concentration: concentrationBody,
  coverage: coverageBody,
};

/** The body of a valuation kind, from `compute`'s data. */
export function bodyOf(kind: ValuationKind, d: ComputeData): string {
  return join(BODIES[kind](d));
}

/** The body of `unknowns`: the stored unknowns in file order. */
export function unknownsBody(list: readonly Unknown[]): string {
  if (list.length === 0) return "No open unknowns.\n";
  return join([
    table(
      ["Id", "Subject", "Field", "Reason", "Raised in", "First seen"],
      list.map((u) => [
        m(u.id),
        m(u.subject),
        m(u.field),
        m(u.reason),
        m(u.raised_in),
        String(u.first_seen),
      ]),
    ),
  ]);
}

const id16 = (id: string) => id.slice(7, 23);

/**
 * The body of `changes`: the position and cash rows that differ from `base` to the
 * head, in the diff's order. `diff` is null when there is no base or it is the head.
 */
export function changesBody(
  base: string | null,
  diff: VersionDiff | null,
): string {
  if (base === null) return "No earlier status pack; nothing to compare.\n";
  if (diff === null) return `No change since ${id16(base)}.\n`;
  const rows = <R extends object, K extends object>(
    list: ListDiff<R, K>,
    fields: readonly (keyof R)[],
  ): string[][] => {
    const cells = (r: R) => fields.map((f) => m(String(r[f])));
    return [
      ...list.added.map((r) => ["added", ...cells(r)]),
      ...list.removed.map((r) => ["removed", ...cells(r)]),
      ...list.changed.map(({ from, to }) => {
        const was = cells(from);
        return [
          "changed",
          ...cells(to).map((c, i) =>
            c === was[i] ? c : `${String(was[i])} -> ${c}`,
          ),
        ];
      }),
    ];
  };
  const positions = rows(diff.positions, [
    "account",
    "instrument",
    "quantity",
    "cost_basis",
    "currency",
  ]);
  const cash = rows(diff.cash, ["account", "currency", "amount"]);
  if (positions.length + cash.length === 0) {
    return `No position or cash change since ${id16(base)}.\n`;
  }
  return join([
    [`Changes since ${id16(base)}:`],
    table(
      ["Change", "Account", "Instrument", "Quantity", "Cost basis", "Currency"],
      positions,
    ),
    table(["Change", "Account", "Currency", "Amount"], cash),
  ]);
}

/**
 * The body of `stale`, from `compute`'s data alone (ADR-0036 decision 2): the dates
 * and ages of the closes, the rates and the accounts, and what has no price or rate.
 */
export function staleBody(d: ComputeData): string {
  const aged = (date: string, e: { age: number; stale: boolean }) => [
    date,
    String(e.age),
    e.stale ? "stale" : "ok",
  ];
  const missing = ["none", "none", "missing"];
  // One row per instrument, then one per currency, each sorted by its key.
  const closes = new Map(
    d.prices.closes.map((c) => [c.instrument, aged(c.date, c)]),
  );
  const closeCurrency = new Map(
    d.prices.closes.map((c) => [c.instrument, c.currency]),
  );
  const rates = new Map(d.prices.fx.map((r) => [r.base, aged(r.date, r)]));
  for (const p of d.unvalued.positions) {
    if (p.reason === "PRICE_NEVER") closes.set(p.instrument, missing);
    if (p.reason === "FX_NEVER") {
      rates.set(closeCurrency.get(p.instrument) as string, missing);
    }
  }
  for (const c of d.unvalued.cash) {
    if (c.reason === "FX_NEVER") rates.set(c.currency, missing);
  }
  const sorted = (rows: ReadonlyMap<string, string[]>) =>
    [...rows].sort(([a], [b]) => byCodeUnit(a, b));
  const body = join([
    table(
      ["Instrument", "Close date", "Age (days)", "Status"],
      sorted(closes).map(([id, cells]) => [m(id), ...cells]),
    ),
    table(
      ["Rate", "Rate date", "Age (days)", "Status"],
      sorted(rates).map(([currency, cells]) => [
        `${m(currency)}/${m(d.base_currency)}`,
        ...cells,
      ]),
    ),
    table(
      ["Account", "Positions as of", "Age (days)", "Status"],
      d.accounts.map((a) => [m(a.account), ...aged(a.as_of, a)]),
    ),
  ]);
  return body === "" ? "No holding, rate or account to check.\n" : body;
}

/** The body of `inbox`: one count per M0 inbox source (ADR-0010). */
export function inboxBody(openUnknowns: number, unvalued: number): string {
  return join([
    table(
      ["Inbox", "Count"],
      [
        ["Open unknowns", String(openUnknowns)],
        ["Unvalued holdings", String(unvalued)],
      ],
    ),
  ]);
}

const ATTRIBUTE = /^[A-Za-z0-9:._-]+$/;

/**
 * The whole block (ADR-0003): the begin line with `v`, `block`, `as-of`, the
 * refs in alphabetical order and `body`, the body, then the end line.
 */
export function blockOf(
  kind: BlockKind,
  asOf: string,
  refs: Readonly<Record<string, string>>,
  body: string,
): { block: string; body: string } {
  const hash = sha256(body);
  const attrs: [string, string][] = [
    ["v", "1"],
    ["block", kind],
    ["as-of", asOf],
    ...Object.entries(refs).sort(([a], [b]) => byCodeUnit(a, b)),
    ["body", hash],
  ];
  // The grammar's guard: ids are sha256 hex and the as-of is checked.
  for (const [k, v] of attrs) {
    if (!ATTRIBUTE.test(v))
      throw new Error(`render: attribute ${k} is outside the marker grammar`);
  }
  const begin = `<!-- capdesk:begin ${attrs.map(([k, v]) => `${k}=${v}`).join(" ")} -->`;
  return {
    block: `${begin}\n${body}<!-- capdesk:end block=${kind} -->\n`,
    body: hash,
  };
}

/**
 * `compute`'s own warnings that concern `kind` (ADR-0033 decision 2 (c)), in
 * order: EXCESS_LABELS_UNAVAILABLE on cash-buckets only, WEIGHTS_UNAVAILABLE on
 * the five weight-based kinds only.
 */
export function kindWarnings(
  kind: BlockKind,
  warnings: readonly Problem<WarningCode>[],
): Problem<WarningCode>[] {
  return warnings.filter((w) => {
    if (w.code === "EXCESS_LABELS_UNAVAILABLE") return kind === "cash-buckets";
    if (w.code === "WEIGHTS_UNAVAILABLE") return WEIGHT_BASED.includes(kind);
    return true;
  });
}
