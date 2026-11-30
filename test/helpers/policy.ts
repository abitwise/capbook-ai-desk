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

/** Fixed-width 5-character sleeve ids, so each sleeve adds the same bytes. */
export const sid = (i: number) => `s${i.toString(36).padStart(4, "0")}`;

/** basePolicy with `n` sleeves, the first `target: 1` and the rest 0. */
export function policyOfSleeves(n: number): Record<string, unknown> {
  return {
    ...basePolicy(),
    sleeves: Array.from({ length: n }, (_, i) => ({
      id: sid(i),
      target: i === 0 ? 1 : 0,
    })),
  };
}

/**
 * The text of `policyVersion(policyOfSleeves(n))` from a string template, so a
 * large version is built without serialising `n` nodes. The caller checks the
 * template against the serializer on a small `n`.
 */
export function sleevesVersionText(n: number, small: string): string {
  // `small` is the serializer's text for 2 sleeves: the head, two sleeve
  // blocks, then the rest.
  const first = `  - "id": "${sid(0)}"\n    "target": 1\n`;
  const second = `  - "id": "${sid(1)}"\n    "target": 0\n`;
  const at = small.indexOf(first + second);
  if (at === -1) throw new Error("sleevesVersionText: not the serializer form");
  const tail = small.slice(at + first.length + second.length);
  const rows = Array.from(
    { length: n - 1 },
    (_, i) => `  - "id": "${sid(i + 1)}"\n    "target": 0\n`,
  );
  return `${small.slice(0, at)}${first}${rows.join("")}${tail}`;
}

/**
 * An instruments.yaml in the JSON-flow row shape of criterion 26: `n` rows with
 * fixed-width ids, no sleeve. Valid under the instruments schema.
 */
export function instrumentsOf(n: number): string {
  const row = (i: number) =>
    `{"id":"I${i.toString(36).toUpperCase().padStart(5, "0")}","name":"n","type":"etf","currency":"EUR"}`;
  return `[${Array.from({ length: n }, (_, i) => row(i)).join(",")}]`;
}

/**
 * The largest `n` whose `count(make(n))` is at most `budget`, for a shape whose
 * count grows by the same amount per entry; measured on 1000 and 2000 entries
 * with the caller's counter (CAP-094's exported parseWork). The caller asserts
 * the bound at `n` and that `n + 1` is over it.
 */
export function mostEntriesWithin(
  make: (n: number) => string,
  count: (text: string) => number,
  budget: number,
): number {
  const w1 = count(make(1000));
  const per = (count(make(2000)) - w1) / 1000;
  return 1000 + Math.floor((budget - w1) / per);
}
