// CAP-022 T3: the price selection and its id (ADR-0017 decision 13, ADR-0002
// rule 4). The expected id is the SHA-256 of a canonical JSON string written by
// hand here, never built by the code under test. Synthetic ids and values only.
import { createHash } from "node:crypto";
import fc from "fast-check";
import { describe, expect, it } from "vitest";
import {
  buildSelection,
  type SelectedClose,
  type SelectedRate,
} from "../../../src/core/prices/selection.js";

const close = (
  instrument: string,
  date: string,
  value: string,
  currency = "EUR",
): SelectedClose => ({
  instrument,
  date,
  close: value,
  currency,
  source: "manual",
});
const rate = (base: string, date: string, value: string): SelectedRate => ({
  base,
  quote: "EUR",
  date,
  rate: value,
  source: "manual",
});

const hex = (s: string) =>
  `sha256:${createHash("sha256").update(s, "utf8").digest("hex")}`;

const closesOf = (...cs: SelectedClose[]) =>
  new Map(cs.map((c) => [c.instrument, c]));
const ratesOf = (...rs: SelectedRate[]) => new Map(rs.map((r) => [r.base, r]));

describe("buildSelection (ADR-0017 decision 13)", () => {
  it("criterion 29: the id is sha256 of the hand-written canonical JSON", () => {
    const got = buildSelection({
      base: "EUR",
      held: ["X"],
      cashCurrencies: ["USD"],
      latestCloses: closesOf(close("X", "2026-11-24", "10.00")),
      latestRates: ratesOf(rate("USD", "2026-11-24", "0.92")),
    });
    const text =
      '{"closes":[{"close":"10.00","currency":"EUR","date":"2026-11-24","instrument":"X","source":"manual"}],' +
      '"fx":[{"base":"USD","date":"2026-11-24","quote":"EUR","rate":"0.92","source":"manual"}]}';
    expect(got.id).toBe(hex(text));
    expect(got.id).toMatch(/^sha256:[0-9a-f]{64}$/);
  });

  it("criterion 29: an unneeded GBP/EUR rate leaves the id unchanged; a newer USD/EUR rate changes it", () => {
    const input = {
      base: "EUR",
      held: ["X"],
      cashCurrencies: ["USD"],
      latestCloses: closesOf(close("X", "2026-11-24", "10.00")),
    };
    const a = buildSelection({
      ...input,
      latestRates: ratesOf(rate("USD", "2026-11-24", "0.92")),
    });
    const b = buildSelection({
      ...input,
      latestRates: ratesOf(
        rate("USD", "2026-11-24", "0.92"),
        rate("GBP", "2026-11-24", "1.17"),
      ),
    });
    const c = buildSelection({
      ...input,
      latestRates: ratesOf(rate("USD", "2026-11-26", "0.92")),
    });
    expect(b.id).toBe(a.id);
    expect(b.selection.fx.map((r) => r.base)).toEqual(["USD"]);
    expect(c.id).not.toBe(a.id);
  });

  it("criterion 29: a USD close that is out of range still needs its USD rate", () => {
    const got = buildSelection({
      base: "EUR",
      held: ["X"],
      cashCurrencies: [],
      latestCloses: closesOf(
        close("X", "2026-11-24", "10000000000000000000000", "USD"),
      ),
      latestRates: ratesOf(rate("USD", "2026-11-24", "0.92")),
    });
    expect(got.selection.fx.map((r) => r.base)).toEqual(["USD"]);
  });

  it("criterion 14: no fx entry without a direct X/base rate (the inverse is never passed in)", () => {
    const got = buildSelection({
      base: "EUR",
      held: ["X"],
      cashCurrencies: [],
      latestCloses: closesOf(close("X", "2026-11-24", "100.00", "USD")),
      latestRates: new Map(),
    });
    expect(got.selection).toEqual({
      closes: [close("X", "2026-11-24", "100.00", "USD")],
      fx: [],
    });
  });

  it("criterion 15: a held unpriced instrument has no entry; a close for an instrument not held is not in it", () => {
    const got = buildSelection({
      base: "EUR",
      held: ["X", "UNPRICED"],
      cashCurrencies: [],
      latestCloses: closesOf(
        close("X", "2026-11-24", "10.00"),
        close("NOT-HELD", "2026-11-24", "99.00"),
      ),
      latestRates: new Map(),
    });
    expect(got.selection.closes.map((c) => c.instrument)).toEqual(["X"]);
    const alone = buildSelection({
      base: "EUR",
      held: ["X", "UNPRICED"],
      cashCurrencies: [],
      latestCloses: closesOf(close("X", "2026-11-24", "10.00")),
      latestRates: new Map(),
    });
    expect(alone.id).toBe(got.id);
  });

  it("sorts closes by instrument and fx by base, by code unit", () => {
    const got = buildSelection({
      base: "EUR",
      held: ["b", "B", "a"].map((s) => s.toUpperCase()),
      cashCurrencies: ["USD", "CHF"],
      latestCloses: closesOf(
        close("B", "2026-11-24", "1"),
        close("A", "2026-11-24", "1", "GBP"),
      ),
      latestRates: ratesOf(
        rate("USD", "2026-11-24", "1"),
        rate("GBP", "2026-11-24", "1"),
        rate("CHF", "2026-11-24", "1"),
      ),
    });
    expect(got.selection.closes.map((c) => c.instrument)).toEqual(["A", "B"]);
    expect(got.selection.fx.map((r) => r.base)).toEqual(["CHF", "GBP", "USD"]);
  });

  it("gives the same id for any order of held, cash currencies and map insertion (property)", () => {
    const closes = [
      close("A", "2026-11-20", "1.00", "USD"),
      close("B", "2026-11-21", "2.00"),
      close("C", "2026-11-22", "3.00", "GBP"),
    ];
    const rates = [
      rate("USD", "2026-11-20", "0.9"),
      rate("GBP", "2026-11-21", "1.1"),
      rate("CHF", "2026-11-22", "1.0"),
    ];
    const reference = buildSelection({
      base: "EUR",
      held: ["A", "B", "C"],
      cashCurrencies: ["CHF", "EUR"],
      latestCloses: closesOf(...closes),
      latestRates: ratesOf(...rates),
    }).id;
    fc.assert(
      fc.property(
        fc.shuffledSubarray(["A", "B", "C"], { minLength: 3 }),
        fc.shuffledSubarray(["CHF", "EUR"], { minLength: 2 }),
        fc.shuffledSubarray(closes, { minLength: 3 }),
        fc.shuffledSubarray(rates, { minLength: 3 }),
        (held, cash, cs, rs) => {
          expect(
            buildSelection({
              base: "EUR",
              held,
              cashCurrencies: cash,
              latestCloses: closesOf(...cs),
              latestRates: ratesOf(...rs),
            }).id,
          ).toBe(reference);
        },
      ),
    );
  });
});
