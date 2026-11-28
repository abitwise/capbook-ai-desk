import fc from "fast-check";
import { describe, expect, it } from "vitest";
import {
  formatAmount,
  formatQuantity,
  formatWeight,
  isDecimalString,
} from "../../../src/core/model/num.js";

// The normative vector table of ADR-0002 rule 5 (gf-arch7), every row verbatim and in
// order. Rows may be added below it but never contradict it; a changed row needs an
// ADR amendment first.
type Row = [string, number, string];
const adr0002Table: Row[] = [
  ["formatAmount", 1.005, "1.00"],
  ["formatAmount", 1.015, "1.01"],
  ["formatAmount", 2.675, "2.67"],
  ["formatAmount", 10.235, "10.23"],
  ["formatAmount", 0.125, "0.13"],
  ["formatAmount", -0.125, "-0.13"],
  ["formatAmount", 0.375, "0.38"],
  ["formatAmount", 0.005, "0.01"],
  ["formatAmount", 123.456, "123.46"],
  ["formatAmount", 1234567.891, "1234567.89"],
  ["formatAmount", 0, "0.00"],
  ["formatAmount", -0, "0.00"],
  ["formatAmount", -0.001, "0.00"],
  ["formatAmount", -0.005, "-0.01"],
  ["formatWeight", 0.1234, "12.34"],
  ["formatWeight", 0.12345, "12.35"],
  ["formatWeight", 0.01005, "1.00"],
  ["formatWeight", 0.10005, "10.01"],
  ["formatWeight", 0.145, "14.50"],
  ["formatWeight", 0.29, "29.00"],
  ["formatWeight", 0.6, "60.00"],
  ["formatWeight", 1, "100.00"],
  ["formatWeight", 3 / 4, "75.00"],
  ["formatWeight", 2 / 3, "66.67"],
  ["formatWeight", 0.00005, "0.01"],
  ["formatWeight", 0.000049, "0.00"],
  ["formatWeight", -0.00001, "0.00"],
  ["formatWeight", -0.00005, "-0.01"],
  ["formatWeight", 0.3 - (0.1 + 0.2), "0.00"],
  ["formatQuantity", 1.5, "1.5"],
  ["formatQuantity", 2, "2"],
  ["formatQuantity", 100, "100"],
  ["formatQuantity", 12.34, "12.34"],
  ["formatQuantity", 0.1234567, "0.123457"],
  ["formatQuantity", 0.1 + 0.2, "0.3"],
  ["formatQuantity", 0.000001, "0.000001"],
  ["formatQuantity", 5e-7, "0"],
  ["formatQuantity", -1e-7, "0"],
  ["formatQuantity", -0.0000015, "-0.000002"],
];

// Added rows, not in the ADR table and consistent with it.
const addedRows: Row[] = [
  ["formatWeight", 0, "0.00"],
  ["formatWeight", -0, "0.00"],
  ["formatQuantity", -0, "0"],
];

const byName: Record<string, (x: number) => string> = {
  formatAmount,
  formatWeight,
  formatQuantity,
};

describe("ADR-0002 rule 5 vector table (criterion 4)", () => {
  it.each([...adr0002Table, ...addedRows])(
    "%s(%s) = %s",
    (name, x, expected) => {
      const format = byName[name];
      if (format === undefined) throw new Error(`unknown formatter ${name}`);
      expect(format(x)).toBe(expected);
    },
  );
});

describe("formatters refuse values with no decimal form", () => {
  const all = [formatAmount, formatWeight, formatQuantity];
  it.each([Number.NaN, Infinity, -Infinity, 1e21, -1e21])(
    "throw a RangeError naming %s",
    (x) => {
      for (const format of all) {
        expect(() => format(x)).toThrow(RangeError);
        expect(() => format(x)).toThrow(String(x));
      }
    },
  );

  it("refuse a non-number instead of coercing it, naming it by typeof", () => {
    const bad = [null, [], "0.5", true, undefined, {}, 1n, Object.create(null)];
    for (const format of all) {
      for (const x of bad) {
        expect(() => format(x as number)).toThrow(RangeError);
      }
    }
    expect(() => formatWeight(null as unknown as number)).toThrow(
      "cannot format null",
    );
    expect(() => formatWeight("0.5" as unknown as number)).toThrow("a string");
  });

  it.each([
    [undefined, "cannot format undefined"],
    [{}, "cannot format an object"],
    [[], "cannot format an array"],
    ["0.5", "cannot format a string"],
    [true, "cannot format a boolean"],
    [1n, "cannot format a bigint"],
    [Symbol("s"), "cannot format a symbol"],
    [() => 0, "cannot format a function"],
  ])("names the refused non-number %s with the right article", (x, text) => {
    for (const format of all) {
      expect(() => format(x as number)).toThrow(RangeError);
      expect(() => format(x as number)).toThrow(text);
    }
  });

  it("formatWeight range-checks the scaled value", () => {
    // ADR-0002 table row: 1e19 x 100 is 1e21.
    expect(() => formatWeight(1e19)).toThrow(RangeError);
    expect(() => formatWeight(1e19)).toThrow("1e+21");
    expect(() => formatWeight(-1e19)).toThrow(RangeError);
    // A finite input whose product overflows to Infinity.
    expect(() => formatWeight(Number.MAX_VALUE)).toThrow(RangeError);
    // Below the scaled limit it still formats, with no exponent.
    expect(formatWeight(9e18)).toBe("900000000000000000000.00");
  });
});

describe("isDecimalString", () => {
  it.each(["0", "-1.50", "10", "-0", "1234567.891"])("accepts %j", (s) => {
    expect(isDecimalString(s)).toBe(true);
  });

  it.each(["01", "1.", ".5", "+1", "1e3", " 1", "1,5", "", "1\n", 1.5, null])(
    "rejects %j",
    (s) => {
      expect(isDecimalString(s)).toBe(false);
    },
  );
});

describe("formatter output (property)", () => {
  const negativeZero = /^-0(\.0+)?$/;
  const check = (out: string) => {
    expect(isDecimalString(out)).toBe(true);
    expect(out).not.toMatch(negativeZero);
  };

  it("is a decimal string and never a negative zero for every finite double in range", () => {
    const finite = fc
      .double({ noNaN: true, noDefaultInfinity: true })
      .filter((x) => Math.abs(x) < 1e21);
    fc.assert(
      fc.property(finite, (x) => {
        check(formatAmount(x));
        check(formatQuantity(x));
        // formatWeight's limit applies to the scaled value (ADR-0002 rule 5).
        if (Math.abs(x * 100) < 1e21) check(formatWeight(x));
      }),
    );
  });

  it("prints a plain zero for negative values that round to zero", () => {
    const tinyNegative = fc.double({
      min: -0.004,
      max: -Number.MIN_VALUE,
      noNaN: true,
    });
    fc.assert(
      fc.property(tinyNegative, (x) => {
        expect(formatAmount(x)).toBe("0.00");
        expect(formatWeight(x / 100)).toBe("0.00");
        expect(formatQuantity(x / 10000)).toBe("0");
      }),
    );
  });
});
