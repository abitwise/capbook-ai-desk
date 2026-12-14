// CAP-030 T2, ADR-0034 decision 1a (option A, decision 1b): the pinned share
// text of a number in the `instruments=` ref. A change of V8's printing fails
// here, never silently in a stored ref.
import { describe, expect, it } from "vitest";
import { numberText } from "../../../src/core/model/canonical.js";

describe("numberText (ADR-0034 decision 1a vector table)", () => {
  it.each([
    [0, "0"],
    [-0, "0"],
    [1, "1"],
    [0.9, "0.9"],
    [0.1 + 0.2, "0.30000000000000004"],
    [1e-7, "1e-7"],
    [5e-324, "5e-324"],
    [0.27, "0.27"],
    [0.000001, "0.000001"],
  ])("%s gives %s", (x, want) => {
    expect(numberText(x)).toBe(want);
  });

  it.each([Number.NaN, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY])(
    "%s is not finite: RangeError",
    (x) => {
      expect(() => numberText(x)).toThrow(RangeError);
    },
  );
});
