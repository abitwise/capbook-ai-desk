// The figures of `compute` (CAP-022; ADR-0017 decisions 2, 3, 4, 8, 9, 11, 12 and
// 13; ADR-0002 rule 5 "Breach comparisons", "Amounts and costs" and "The domain
// of `compute`"). Pure: no disk, no clock. Arithmetic is binary64; each stored
// figure is converted once by toNumber and shown as its stored string. Rows are
// sorted by their keys before any sum, so every figure is the same for any input
// order. Computed figures go through num.ts only.
import type { WarningCode } from "../codes.js";
import { civilDays } from "../model/date.js";
import {
  formatAmount,
  formatWeight,
  isZeroDecimal,
  ROW_BOUND,
  SHARE_BOUND,
  toBasisPoints,
  toNumber,
} from "../model/num.js";
import { byCodeUnit } from "../model/order.js";
import { excessWarnings } from "../policy/check.js";
import type { Policy } from "../policy/schema.js";
import type {
  AccountEntry,
  CashRow,
  PositionRow,
} from "../positions/version.js";
import {
  buildSelection,
  type SelectedClose,
  type SelectedRate,
} from "../prices/selection.js";
import type { Problem } from "../result.js";
import {
  concentrationFigures,
  exposureGaps,
  type Exposures,
  type Gaps,
} from "./concentration.js";

/** The sleeve whose id puts the cash rows in a sleeve (ADR-0017 decision 8). */
const CASH_SLEEVE = "cash";

export type Reason = "PRICE_NEVER" | "FX_NEVER" | "FIGURE_OUT_OF_RANGE";

export interface FiguresInput {
  asOf: string;
  /** The head ids of the policy and position versions in use. */
  heads: { policy: string; positions: string };
  policy: Policy;
  /** The stored policy version path, for EXCESS_LABELS_UNAVAILABLE. */
  policyFile: string;
  positions: readonly PositionRow[];
  cash: readonly CashRow[];
  /** The version's accounts with their `as_of` (CAP-046); absent means none. */
  accounts?: readonly AccountEntry[];
  /** The master sleeve of each held instrument that has one. */
  sleeveOf: ReadonlyMap<string, string>;
  /**
   * The owner-confirmed exposure maps of each held instrument that has one
   * (CAP-023); absent means no instrument has a map.
   */
  exposuresOf?: ReadonlyMap<string, Exposures>;
  /** The latest close per held instrument on or before the as-of. */
  latestCloses: ReadonlyMap<string, SelectedClose>;
  /** The latest rate X/base per currency X on or before the as-of. */
  latestRates: ReadonlyMap<string, SelectedRate>;
}

type Breach = {
  type:
    | "drift_abs"
    | "drift_rel"
    | "cap_at_market"
    | "cash_excess"
    | "sector_max"
    | "country_max"
    | "non_base_currency_max";
  sleeve: string | null;
  account: null;
  instrument: string | null;
  sector: string | null;
  country: string | null;
};

const BREACH_ORDER: readonly Breach["type"][] = [
  "drift_abs",
  "drift_rel",
  "cap_at_market",
  "cash_excess",
  "sector_max",
  "country_max",
  "non_base_currency_max",
];

/** A concentration name: its value and its share of V (ADR-0017 decision 15). */
type Named = { name: string; value: string; share_pct: string };
type Line = { value: string; share_pct: string };

/** `compute`'s `data` (ADR-0017 decision 12). */
export type ComputeData = {
  inputs: { policy: string; positions: string; prices: string };
  base_currency: string;
  prices: {
    closes: (SelectedClose & { age: number; stale: boolean })[];
    fx: (SelectedRate & { age: number; stale: boolean })[];
  };
  /** One entry per account of the position version (ADR-0036 decision 1). */
  accounts: { account: string; as_of: string; age: number; stale: boolean }[];
  value: string;
  coverage: { valued: number; holdings: number; share_pct: string | null };
  unvalued: {
    positions: (PositionRow & { reason: Reason })[];
    cash: (CashRow & { reason: Reason })[];
  };
  no_sleeve: string[];
  limits: {
    drift_abs_pp: string | null;
    drift_rel_pct: string | null;
    position_max_at_market_pct: string | null;
    sector_max_pct: string | null;
    country_max_pct: string | null;
    non_base_currency_max_pct: string | null;
  };
  weights: {
    positions: { instrument: string; value: string; weight_pct: string }[];
    sleeves: {
      sleeve: string;
      target_pct: string;
      value: string;
      weight_pct: string;
      drift_pp: string;
      drift_rel_pct: string | null;
    }[];
    cash_no_sleeve: { value: string; weight_pct: string } | null;
  } | null;
  cash_buckets: {
    cash: string;
    permanent: string;
    excess: string;
    shortfall: string;
  } | null;
  concentration: {
    sector: { names: Named[]; cash: Line; coverage_pct: string };
    country: { names: Named[]; cash: Line; coverage_pct: string };
    currency: { names: Named[]; coverage_pct: string };
    non_base_pct: string;
  } | null;
  exposure_gaps: Gaps;
  breaches: Breach[];
};

const VALUE_NOT_ABOVE_0 =
  "portfolio value is not above 0, so no weight-based figure is computed";
const SHARE_OUT_OF_RANGE =
  "a share is out of the range compute can show, so no weight-based figure is computed";

/**
 * A row's value in the base currency, or why it has none. `figures` are the row's
 * stored figures, `rate` its stored rate when its currency is not the base. The
 * product runs left to right; a base-currency row is not multiplied by anything.
 */
function rowValue(
  figures: readonly string[],
  rate: string | undefined,
): number | "FIGURE_OUT_OF_RANGE" {
  const stored = rate === undefined ? figures : [...figures, rate];
  const value = stored.map(toNumber).reduce((a, b) => a * b);
  const underflow = value === 0 && !stored.some(isZeroDecimal);
  return !Number.isFinite(value) || Math.abs(value) >= ROW_BOUND || underflow
    ? "FIGURE_OUT_OF_RANGE"
    : value;
}

/** A limit side read at 4 dp, or null when it is 1e9 or more (no breach, not shown). */
const limitOf = (x: number) => (x >= SHARE_BOUND ? null : x);

const inDomain = (x: number) => Number.isFinite(x) && Math.abs(x) < SHARE_BOUND;

/** A drift breach: |value| above the limit, both in basis points as displayed. */
export const driftOver = (value: number, limit: number | null): boolean =>
  limit !== null && Math.abs(toBasisPoints(value)) > toBasisPoints(limit);

/** A cap breach: the weight above the limit, both in basis points as displayed. */
export const capOver = (weight: number, limit: number | null): boolean =>
  limit !== null && toBasisPoints(weight) > toBasisPoints(limit);

/** The figures and the command's own warnings, in the decision 12 form. */
export function computeFigures(input: FiguresInput): {
  data: ComputeData;
  warnings: Problem<WarningCode>[];
} {
  const { policy, asOf } = input;
  const base = policy.base_currency;
  const positions = [...input.positions].sort(
    (a, b) =>
      byCodeUnit(a.account, b.account) ||
      byCodeUnit(a.instrument, b.instrument),
  );
  const cash = [...input.cash].sort(
    (a, b) =>
      byCodeUnit(a.account, b.account) || byCodeUnit(a.currency, b.currency),
  );

  const { selection, id } = buildSelection({
    base,
    held: positions.map((r) => r.instrument),
    cashCurrencies: cash.map((r) => r.currency),
    latestCloses: input.latestCloses,
    latestRates: input.latestRates,
  });
  const closeOf = new Map(selection.closes.map((c) => [c.instrument, c]));
  const rateOf = new Map(selection.fx.map((r) => [r.base, r]));
  const aged = <T extends { date: string }>(e: T) => {
    const age = civilDays(e.date, asOf);
    return { ...e, age, stale: age > policy.monitoring.stale_price_days };
  };

  // Rows: the reason order is PRICE_NEVER, FX_NEVER, FIGURE_OUT_OF_RANGE.
  const rateFor = (currency: string): string | undefined | null =>
    currency === base ? undefined : (rateOf.get(currency)?.rate ?? null);
  const unvaluedPositions: ComputeData["unvalued"]["positions"] = [];
  const unvaluedCash: ComputeData["unvalued"]["cash"] = [];
  const valuedPositions: { row: PositionRow; value: number }[] = [];
  const valuedCash: { currency: string; value: number }[] = [];
  for (const row of positions) {
    const close = closeOf.get(row.instrument);
    const rate = close === undefined ? undefined : rateFor(close.currency);
    const value =
      close === undefined
        ? "PRICE_NEVER"
        : rate === null
          ? "FX_NEVER"
          : rowValue([row.quantity, close.close], rate);
    if (typeof value === "number") valuedPositions.push({ row, value });
    else unvaluedPositions.push({ ...row, reason: value });
  }
  for (const row of cash) {
    const rate = rateFor(row.currency);
    const value = rate === null ? "FX_NEVER" : rowValue([row.amount], rate);
    if (typeof value === "number") {
      valuedCash.push({ currency: row.currency, value });
    } else unvaluedCash.push({ ...row, reason: value });
  }

  const sum = (xs: readonly number[]) => xs.reduce((a, b) => a + b, 0);
  const cashTotal = sum(valuedCash.map((c) => c.value));
  const v = sum(valuedPositions.map((p) => p.value)) + cashTotal;
  const valued = valuedPositions.length + valuedCash.length;
  const holdings = positions.length + cash.length;

  // Position = one instrument, its valued rows summed over accounts (SA-Q69).
  const byInstrument = new Map<string, number>();
  for (const { row, value } of valuedPositions) {
    byInstrument.set(
      row.instrument,
      (byInstrument.get(row.instrument) ?? 0) + value,
    );
  }
  const instruments = [...byInstrument.keys()].sort(byCodeUnit);
  const sleeveIds = new Set(policy.sleeves.map((s) => s.id));
  const sleeveOf = (instrument: string) => {
    const s = input.sleeveOf.get(instrument);
    return s !== undefined && sleeveIds.has(s) ? s : undefined;
  };
  const noSleeve = instruments.filter((i) => sleeveOf(i) === undefined);
  const exposuresOf = input.exposuresOf ?? new Map<string, Exposures>();
  const valuedInstruments = instruments.map((id) => ({
    id,
    value: byInstrument.get(id) as number,
  }));

  const limits = {
    abs: limitOf(policy.drift_band.abs_pp / 100),
    rel: limitOf(policy.drift_band.rel_pct / 100),
    cap: limitOf(policy.limits.position_max_at_market),
    sector: limitOf(policy.limits.sector_max),
    country: limitOf(policy.limits.country_max),
    nonBase: limitOf(policy.limits.non_base_currency_max),
  };
  const shown = (x: number | null) => (x === null ? null : formatWeight(x));

  const warnings: Problem<WarningCode>[] = excessWarnings(
    policy,
    input.policyFile,
  );
  const data: ComputeData = {
    inputs: {
      policy: input.heads.policy,
      positions: input.heads.positions,
      prices: id,
    },
    base_currency: base,
    prices: {
      closes: selection.closes.map(aged),
      fx: selection.fx.map(aged),
    },
    // ADR-0036 decision 1: an as_of after the as-of gives a negative age, not clamped.
    accounts: [...(input.accounts ?? [])]
      .sort((a, b) => byCodeUnit(a.account, b.account))
      .map(({ account, as_of }) => {
        const age = civilDays(as_of, asOf);
        const stale = age > policy.monitoring.stale_positions_days;
        return { account, as_of, age, stale };
      }),
    value: formatAmount(v),
    coverage: {
      valued,
      holdings,
      share_pct: holdings === 0 ? null : formatWeight(valued / holdings),
    },
    unvalued: { positions: unvaluedPositions, cash: unvaluedCash },
    no_sleeve: noSleeve,
    limits: {
      drift_abs_pp: shown(limits.abs),
      drift_rel_pct: shown(limits.rel),
      position_max_at_market_pct: shown(limits.cap),
      sector_max_pct: shown(limits.sector),
      country_max_pct: shown(limits.country),
      non_base_currency_max_pct: shown(limits.nonBase),
    },
    weights: null,
    cash_buckets: null,
    concentration: null,
    // Gaps are not weight-based: listed whatever V is (decision 9).
    exposure_gaps: exposureGaps(valuedInstruments, exposuresOf),
    breaches: [],
  };

  const unavailable = (message: string) => {
    warnings.push({ code: "WEIGHTS_UNAVAILABLE", message });
    return { data, warnings };
  };
  if (!(v > 0)) return unavailable(VALUE_NOT_ABOVE_0);

  // Sleeves: valued instrument rows by master sleeve, plus every valued cash row
  // when a sleeve has id `cash`; otherwise cash is the "Cash (no sleeve)" line.
  const hasCashSleeve = sleeveIds.has(CASH_SLEEVE);
  const sleeveValue = new Map<string, number>();
  for (const { row, value } of valuedPositions) {
    const s = sleeveOf(row.instrument);
    if (s !== undefined) sleeveValue.set(s, (sleeveValue.get(s) ?? 0) + value);
  }
  if (hasCashSleeve) {
    sleeveValue.set(
      CASH_SLEEVE,
      (sleeveValue.get(CASH_SLEEVE) ?? 0) + cashTotal,
    );
  }
  const sleeves = [...policy.sleeves]
    .sort((a, b) => byCodeUnit(a.id, b.id))
    .map((s) => {
      const value = sleeveValue.get(s.id) ?? 0;
      const w = value / v;
      // SA-Q76: no relative drift for a sleeve with target 0.
      return {
        s,
        value,
        w,
        abs: w - s.target,
        rel: s.target > 0 ? (w - s.target) / s.target : null,
      };
    });
  const positionsW = valuedInstruments.map(({ id, value }) => ({
    instrument: id,
    value,
    w: value / v,
  }));
  const cashW = cashTotal / v;
  const conc = concentrationFigures({
    instruments: valuedInstruments,
    exposuresOf,
    cash: valuedCash,
    v,
    base,
  });
  const { sector, country, currency } = conc.dims;

  // The share domain (ADR-0017 decision 9): every weight-based value side.
  const sides = [
    ...positionsW.map((p) => p.w),
    ...sleeves.flatMap((s) => [s.w, s.abs, ...(s.rel === null ? [] : [s.rel])]),
    ...(hasCashSleeve ? [] : [cashW]),
    // CAP-023: the concentration shares, the cash line, coverage and non-base.
    ...[sector, country, currency].flatMap((d) => [
      ...d.names.map((n) => n.share),
      d.coverage,
    ]),
    cashW,
    conc.nonBase,
  ];
  if (!sides.every(inDomain)) return unavailable(SHARE_OUT_OF_RANGE);

  const breaches: Breach[] = [];
  for (const s of sleeves) {
    if (driftOver(s.abs, limits.abs)) {
      breaches.push(breach("drift_abs", s.s.id, null));
    }
    if (s.rel !== null && driftOver(s.rel, limits.rel)) {
      breaches.push(breach("drift_rel", s.s.id, null));
    }
  }
  for (const p of positionsW) {
    if (capOver(p.w, limits.cap)) {
      breaches.push(breach("cap_at_market", null, p.instrument));
    }
  }

  // Cash buckets (decision 11): the branch on unrounded binary64.
  const floor = policy.cash.floor * v;
  const above = cashTotal >= floor;
  const excess = above ? cashTotal - floor : 0;
  if (
    policy.cash.excess_must_be_labelled &&
    formatAmount(excess) !== formatAmount(0)
  ) {
    breaches.push(breach("cash_excess", null, null));
  }
  // Concentration (decision 15): the cash lines and per-currency shares are never tested.
  for (const n of sector.names) {
    if (capOver(n.share, limits.sector)) {
      breaches.push(breach("sector_max", null, null, n.name));
    }
  }
  for (const n of country.names) {
    if (capOver(n.share, limits.country)) {
      breaches.push(breach("country_max", null, null, null, n.name));
    }
  }
  if (capOver(conc.nonBase, limits.nonBase)) {
    breaches.push(breach("non_base_currency_max", null, null));
  }

  data.weights = {
    positions: positionsW.map((p) => ({
      instrument: p.instrument,
      value: formatAmount(p.value),
      weight_pct: formatWeight(p.w),
    })),
    sleeves: sleeves.map((s) => ({
      sleeve: s.s.id,
      target_pct: formatWeight(s.s.target),
      value: formatAmount(s.value),
      weight_pct: formatWeight(s.w),
      drift_pp: formatWeight(s.abs),
      drift_rel_pct: s.rel === null ? null : formatWeight(s.rel),
    })),
    cash_no_sleeve: hasCashSleeve
      ? null
      : { value: formatAmount(cashTotal), weight_pct: formatWeight(cashW) },
  };
  data.cash_buckets = {
    cash: formatAmount(cashTotal),
    permanent: formatAmount(above ? floor : cashTotal),
    excess: formatAmount(excess),
    shortfall: formatAmount(above ? 0 : floor - cashTotal),
  };
  const names = (d: typeof sector) =>
    d.names.map((n) => ({
      name: n.name,
      value: formatAmount(n.value),
      share_pct: formatWeight(n.share),
    }));
  const cashLine = {
    value: formatAmount(cashTotal),
    share_pct: formatWeight(cashW),
  };
  data.concentration = {
    sector: {
      names: names(sector),
      cash: cashLine,
      coverage_pct: formatWeight(sector.coverage),
    },
    country: {
      names: names(country),
      cash: cashLine,
      coverage_pct: formatWeight(country.coverage),
    },
    currency: {
      names: names(currency),
      coverage_pct: formatWeight(currency.coverage),
    },
    non_base_pct: formatWeight(conc.nonBase),
  };
  data.breaches = breaches.sort(
    (a, b) =>
      BREACH_ORDER.indexOf(a.type) - BREACH_ORDER.indexOf(b.type) ||
      byCodeUnit(subject(a), subject(b)),
  );
  return { data, warnings };
}

/** A breach's one subject field, its sort key within its type. */
const subject = (b: Breach) =>
  b.sleeve ?? b.instrument ?? b.sector ?? b.country ?? "";

function breach(
  type: Breach["type"],
  sleeve: string | null,
  instrument: string | null,
  sector: string | null = null,
  country: string | null = null,
): Breach {
  return { type, sleeve, account: null, instrument, sector, country };
}
