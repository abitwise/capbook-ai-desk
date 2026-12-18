// CAP-046: `compute`'s `accounts` (ADR-0036 decision 1, ADR-0017 decision 12), as
// pure figures. Criteria 3, 18 and 21. Synthetic ids and values only.
import { describe, expect, it } from "vitest";
import { computeFigures } from "../../../src/core/compute/figures.js";
import type { Policy } from "../../../src/core/policy/schema.js";
import type { AccountEntry } from "../../../src/core/positions/version.js";

const AS_OF = "2026-11-27";
const POLICY: Policy = {
  schema: 1,
  base_currency: "EUR",
  sleeves: [{ id: "core", target: 1 }],
  drift_band: { abs_pp: 5, rel_pct: 25 },
  cash: { floor: 0.05, excess_must_be_labelled: false },
  limits: {
    position_max_at_cost: 1,
    position_max_at_market: 1,
    sector_max: 1,
    country_max: 1,
    non_base_currency_max: 1,
  },
  monitoring: { stale_price_days: 7, stale_positions_days: 45 },
};

const figures = (accounts?: readonly AccountEntry[], amount = "100.00") =>
  computeFigures({
    asOf: AS_OF,
    heads: {
      policy: `sha256:${"a".repeat(64)}`,
      positions: `sha256:${"b".repeat(64)}`,
    },
    policy: POLICY,
    policyFile: "policy/0001-aaaaaaaaaaaaaaaa.yaml",
    positions: [],
    cash: [{ account: "A", currency: "EUR", amount }],
    ...(accounts === undefined ? {} : { accounts }),
    sleeveOf: new Map(),
    latestCloses: new Map(),
    latestRates: new Map(),
  });

describe("compute data.accounts", () => {
  it("45 days is not stale, 46 days is: strictly greater than stale_positions_days", () => {
    const { data } = figures([
      { account: "A", as_of: "2026-10-13" },
      { account: "B", as_of: "2026-10-12" },
    ]);
    expect(data.accounts).toEqual([
      { account: "A", as_of: "2026-10-13", age: 45, stale: false },
      { account: "B", as_of: "2026-10-12", age: 46, stale: true },
    ]);
  });

  it("sorts by account code unit and leaves the input as it was", () => {
    const given = ["b", "a", "B", "10", "9"].map((account) => ({
      account,
      as_of: AS_OF,
    }));
    const { data } = figures(given);
    expect(data.accounts.map((a) => a.account)).toEqual([
      "10",
      "9",
      "B",
      "a",
      "b",
    ]);
    expect(given[0]?.account).toBe("b");
  });

  it("an as_of after the as-of gives a negative age, never stale", () => {
    expect(
      figures([{ account: "A", as_of: "2026-11-30" }]).data.accounts,
    ).toEqual([{ account: "A", as_of: "2026-11-30", age: -3, stale: false }]);
  });

  it("no accounts gives []", () => {
    expect(figures([]).data.accounts).toEqual([]);
    expect(figures().data.accounts).toEqual([]);
  });

  it("is present under WEIGHTS_UNAVAILABLE, and follows prices in the object", () => {
    const { data, warnings } = figures(
      [{ account: "A", as_of: AS_OF }],
      "0.00",
    );
    expect(warnings.map((w) => w.code)).toEqual(["WEIGHTS_UNAVAILABLE"]);
    expect(data.accounts).toHaveLength(1);
    const keys = Object.keys(data);
    expect(keys[keys.indexOf("prices") + 1]).toBe("accounts");
  });
});
