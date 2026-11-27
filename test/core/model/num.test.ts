import fc from "fast-check";
import { describe, expect, it } from "vitest";
import {
  formatAmount,
  formatQuantity,
  formatWeight,
  isDecimalString,
} from "../../../src/core/model/num.js";

// Vectors are measured toFixed results (CAP-005 plan); ADR-0002 has no table yet.
const twoDecimals: [number, string][] = [
  [1.005, "1.00"],
  [1.015, "1.01"],
  [2.675, "2.67"],
  [10.235, "10.23"],
  [0.125, "0.13"],
  [-0.125, "-0.13"],
  [0.375, "0.38"],
  [0.005, "0.01"],
  [123.456, "123.46"],
  [1234567.891, "1234567.89"],
  [0, "0.00"],
  [-0, "0.00"],
  // Negative zero display is an open Architect item; pinned to toFixed's literal output.
  [-0.001, "-0.00"],
];

const quantities: [number, string][] = [
  [1.5, "1.5"],
  [2, "2"],
  [100, "100"],
  [12.34, "12.34"],
  [0.1234567, "0.123457"],
  [0.1 + 0.2, "0.3"],
  [5e-7, "0"],
  // Open Architect item, pinned literal.
  [-1e-7, "-0"],
];

describe("formatAmount and formatWeight (criterion 4)", () => {
  it.each(twoDecimals)("formatAmount(%s) = %s", (x, expected) => {
    expect(formatAmount(x)).toBe(expected);
  });

  it.each(twoDecimals)("formatWeight(%s) = %s", (x, expected) => {
    expect(formatWeight(x)).toBe(expected);
  });
});

describe("formatQuantity", () => {
  it.each(quantities)("formatQuantity(%s) = %s", (x, expected) => {
    expect(formatQuantity(x)).toBe(expected);
  });
});

describe("formatters refuse values with no decimal form", () => {
  const formatters = [formatAmount, formatWeight, formatQuantity];
  it.each([Number.NaN, Infinity, -Infinity, 1e21, -1e21])(
    "throw a RangeError naming %s",
    (x) => {
      for (const format of formatters) {
        expect(() => format(x)).toThrow(RangeError);
        expect(() => format(x)).toThrow(String(x));
      }
    },
  );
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

  it("holds for every formatted finite double below 1e21", () => {
    const finite = fc
      .double({ noNaN: true, noDefaultInfinity: true })
      .filter((x) => Math.abs(x) < 1e21);
    fc.assert(
      fc.property(finite, (x) => {
        expect(isDecimalString(formatAmount(x))).toBe(true);
        expect(isDecimalString(formatQuantity(x))).toBe(true);
      }),
    );
  });
});
