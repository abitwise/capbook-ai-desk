import { describe, expect, it } from "vitest";
import { byCodeUnit } from "../../../src/core/model/order.js";

describe("byCodeUnit", () => {
  it("sorts by UTF-16 code unit, not code point or locale", () => {
    // The surrogate 0xD83D of U+1F600 sorts before U+FF61: the reverse of code-point order.
    const sorted = ["｡", "\u{1F600}", "a", "B"].sort(byCodeUnit);
    expect(sorted).toEqual(["B", "a", "\u{1F600}", "｡"]);
  });

  it("returns 0 for equal strings and a sign for unequal ones", () => {
    expect(byCodeUnit("same", "same")).toBe(0);
    expect(byCodeUnit("a", "b")).toBe(-1);
    expect(byCodeUnit("b", "a")).toBe(1);
  });
});
