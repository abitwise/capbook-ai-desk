// The price selection and its id (ADR-0006 `prices=`, ADR-0017 decision 13). The
// one pure builder: compute, CAP-027, CAP-028, CAP-030 and CAP-031 call it. The
// id is `sha256:` + the hex SHA-256 of the selection's canonical JSON (ADR-0002
// rule 4). Only what valuation uses is in it: no later close, no close of an
// instrument not held, no unneeded rate, no age or stale flag.
import { sha256Canonical } from "../model/hash.js";
import { byCodeUnit } from "../model/order.js";

/** The latest close of one held instrument on or before the as-of. */
export interface SelectedClose {
  instrument: string;
  date: string;
  close: string;
  currency: string;
  source: "manual";
}

/** The latest rate `base`/`quote` (1 base = rate quote), quote the base currency. */
export interface SelectedRate {
  base: string;
  quote: string;
  date: string;
  rate: string;
  source: "manual";
}

export interface Selection {
  closes: SelectedClose[];
  fx: SelectedRate[];
}

export interface SelectionInput {
  /** The policy base currency. */
  base: string;
  /** The instruments the positions head holds. */
  held: readonly string[];
  /** The currencies of the head's cash rows. */
  cashCurrencies: readonly string[];
  /** The latest close per instrument, on or before the as-of. */
  latestCloses: ReadonlyMap<string, SelectedClose>;
  /** The latest rate X/base per currency X, on or before the as-of. */
  latestRates: ReadonlyMap<string, SelectedRate>;
}

/**
 * One entry per held instrument with a close, by instrument; one entry per needed
 * currency with a rate, by base. Needed: the currencies of the selected closes and
 * of the cash rows, minus the base.
 */
export function buildSelection(input: SelectionInput): {
  selection: Selection;
  id: string;
} {
  const closes = [...new Set(input.held)]
    .flatMap((id) => {
      const c = input.latestCloses.get(id);
      return c === undefined ? [] : [c];
    })
    .sort((a, b) => byCodeUnit(a.instrument, b.instrument))
    .map((c) => ({
      instrument: c.instrument,
      date: c.date,
      close: c.close,
      currency: c.currency,
      source: c.source,
    }));
  const needed = new Set([
    ...closes.map((c) => c.currency),
    ...input.cashCurrencies,
  ]);
  needed.delete(input.base);
  const fx = [...needed]
    .flatMap((x) => {
      const r = input.latestRates.get(x);
      return r === undefined || r.quote !== input.base ? [] : [r];
    })
    .sort((a, b) => byCodeUnit(a.base, b.base))
    .map((r) => ({
      base: r.base,
      quote: r.quote,
      date: r.date,
      rate: r.rate,
      source: r.source,
    }));
  const selection = { closes, fx };
  return { selection, id: sha256Canonical(selection) };
}
