import { describe, expect, it } from "vitest";
import { civilDays, isIsoDate } from "../../../src/core/model/date.js";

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

// CAP-022 T1: ages by a civil-day count from the ISO dates, never from the clock
// (ADR-0017, ADR-0002).
describe("civilDays", () => {
  it.each([
    ["2026-11-27", "2026-11-27", 0],
    ["2026-02-28", "2026-03-01", 1],
    ["2024-02-28", "2024-03-01", 2],
    ["2025-12-31", "2026-01-01", 1],
    ["2000-01-01", "2400-01-01", 146097],
    ["2026-11-20", "2026-11-27", 7],
    ["2026-11-27", "2026-11-24", -3],
  ])("%s to %s is %d", (from, to, days) => {
    expect(civilDays(from, to)).toBe(days);
  });
});
