// Synthetic policies for the CAP-010 tests. JSON is YAML 1.2 flow, so a policy
// object written with JSON.stringify is a valid policy file. No real data.
import { readFileSync } from "node:fs";

/** Every schema 1 field explicit, no vehicles: needs no instrument in the book. */
export function basePolicy(): Record<string, unknown> {
  return {
    schema: 1,
    base_currency: "EUR",
    sleeves: [
      { id: "growth", target: 0.7 },
      { id: "income", target: 0.3 },
    ],
    drift_band: { abs_pp: 5, rel_pct: 25 },
    cash: { floor: 0.05, excess_must_be_labelled: false },
    limits: {
      position_max_at_cost: 0.06,
      position_max_at_market: 0.1,
      sector_max: 0.25,
      country_max: 0.2,
      non_base_currency_max: 0.3,
    },
    monitoring: { stale_price_days: 7, stale_positions_days: 45 },
  };
}

/** A policy file's text: JSON flow, one line. */
export const policyText = (p: unknown = basePolicy()) =>
  `${JSON.stringify(p)}\n`;

/** A fixture under test/fixtures/policy/. */
export function fixture(name: string): string {
  return readFileSync(
    new URL(`../fixtures/policy/${name}`, import.meta.url),
    "utf8",
  );
}
