// Concentration and exposure gaps of `compute` (CAP-023; ADR-0017 decisions 10 and
// 15; ADR-0006 "missing maps are coverage gaps"). Pure: no disk, no clock, no
// rounding. Only owner-confirmed maps count: an instrument with no map for a
// dimension is a gap there and adds 0 to every name. Name totals are kept in a
// Map, so no name from the master can reach an inherited member (ADR-0002
// gf-arch16). Summation order (CAP-023 plan 75c472fb): instruments in id order,
// each map in name order, then (currency only) the valued cash rows in (account,
// currency) order; each share is one division by V.
import type { ExposurePairs } from "../instruments/master.js";
import { byCodeUnit } from "../model/order.js";

export const DIMENSIONS = ["sector", "country", "currency"] as const;
export type Dimension = (typeof DIMENSIONS)[number];

/** An instrument's owner-confirmed maps, each sorted by name with byCodeUnit. */
export type Exposures = Partial<Record<Dimension, ExposurePairs>>;

/** A valued instrument: its id and its value (valued rows summed over accounts). */
export interface ValuedInstrument {
  id: string;
  value: number;
}

export type Gaps = Record<Dimension, string[]>;

export interface DimensionFigures {
  /** Every listed name in byCodeUnit order, its value and value / V. */
  names: { name: string; value: number; share: number }[];
  /** (V - G) / V, G the gap instruments' value summed in id order. */
  coverage: number;
}

export interface ConcentrationFigures {
  dims: Record<Dimension, DimensionFigures>;
  /** The unrounded shares of every currency name but the base, in name order. */
  nonBase: number;
}

/** Per dimension, the valued instruments with no map for it; `instruments` in id order. */
export function exposureGaps(
  instruments: readonly ValuedInstrument[],
  exposuresOf: ReadonlyMap<string, Exposures>,
): Gaps {
  const gapsIn = (d: Dimension) =>
    instruments
      .filter((i) => exposuresOf.get(i.id)?.[d] === undefined)
      .map((i) => i.id);
  return {
    sector: gapsIn("sector"),
    country: gapsIn("country"),
    currency: gapsIn("currency"),
  };
}

/** The figures over V > 0; `instruments` in id order, `cash` in (account, currency) order. */
export function concentrationFigures(input: {
  instruments: readonly ValuedInstrument[];
  exposuresOf: ReadonlyMap<string, Exposures>;
  cash: readonly { currency: string; value: number }[];
  v: number;
  base: string;
}): ConcentrationFigures {
  const { instruments, exposuresOf, v } = input;
  const dimension = (d: Dimension): DimensionFigures => {
    const totals = new Map<string, number>();
    const add = (name: string, x: number) =>
      totals.set(name, (totals.get(name) ?? 0) + x);
    let gap = 0;
    for (const i of instruments) {
      const map = exposuresOf.get(i.id)?.[d];
      if (map === undefined) gap += i.value;
      else for (const [name, share] of map) add(name, i.value * share);
    }
    // A valued cash row counts under its own currency (decision 10).
    if (d === "currency") for (const c of input.cash) add(c.currency, c.value);
    const names = [...totals.keys()].sort(byCodeUnit).map((name) => {
      const value = totals.get(name) as number;
      return { name, value, share: value / v };
    });
    return { names, coverage: (v - gap) / v };
  };
  const dims = {
    sector: dimension("sector"),
    country: dimension("country"),
    currency: dimension("currency"),
  };
  let nonBase = 0;
  for (const n of dims.currency.names) {
    if (n.name !== input.base) nonBase += n.share;
  }
  return { dims, nonBase };
}
