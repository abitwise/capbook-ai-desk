import { describe, expect, it } from "vitest";
import { isIsoDate } from "../../../src/core/model/date.js";

describe("isIsoDate", () => {
  it.each([
    ["2026-02-30", false],
    ["2024-02-29", true],
    ["2100-02-29", false],
    ["2000-02-29", true],
    ["2026-02-28", true],
    ["2026-04-31", false],
    ["2026-04-30", true],
    ["2026-12-31", true],
    ["2026-01-31", true],
    ["2026-13-01", false],
    ["2026-00-10", false],
    ["2026-01-00", false],
    ["2026-01-32", false],
    ["2026-1-05", false],
    [" 2026-11-27", false],
    ["2026-11-27T00:00", false],
    ["2026-11-27\n", false],
    ["", false],
  ])("%j is %s", (input, expected) => {
    expect(isIsoDate(input)).toBe(expected);
  });
});
