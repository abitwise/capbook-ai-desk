import { describe, expect, it } from "vitest";
import type { ErrorCode, WarningCode } from "../../src/core/codes.js";
import {
  exitCodeFor,
  fail,
  succeed,
  type Problem,
} from "../../src/core/result.js";

describe("result object (ADR-0007)", () => {
  it("builds the envelope with the ADR field names", () => {
    expect(succeed("c", "2026-11-27", { a: 1 })).toEqual({
      ok: true,
      command: "c",
      as_of: "2026-11-27",
      data: { a: 1 },
      errors: [],
      warnings: [],
    });
    expect(
      fail("c", "2026-11-27", [{ code: "AS_OF_INVALID", message: "m" }]),
    ).toEqual({
      ok: false,
      command: "c",
      as_of: "2026-11-27",
      data: {},
      errors: [{ code: "AS_OF_INVALID", message: "m" }],
      warnings: [],
    });
  });

  it("maps a result to exit 0, 1 or 2", () => {
    const warning: Problem<WarningCode> = {
      code: "DISPATCH_FORCED",
      message: "forced",
    };
    expect(exitCodeFor(succeed("c", "d", {}, [warning]))).toBe(0);
    const usage: Problem<ErrorCode> = { code: "AS_OF_INVALID", message: "m" };
    const internal: Problem<ErrorCode> = {
      code: "INTERNAL_ERROR",
      message: "m",
    };
    expect(exitCodeFor(fail("c", "d", [usage]))).toBe(2);
    expect(exitCodeFor(fail("c", "d", [usage, internal]))).toBe(1);
  });

  it("refuses unregistered codes and a warning as an error at typecheck", () => {
    const unregistered: Problem<ErrorCode> = {
      // @ts-expect-error NOT_REGISTERED is not in CODES.
      code: "NOT_REGISTERED",
      message: "m",
    };
    const warningAsError: Problem<ErrorCode> = {
      // @ts-expect-error DISPATCH_FORCED is a warning, not an error.
      code: "DISPATCH_FORCED",
      message: "m",
    };
    // @ts-expect-error ok:false needs at least one error.
    fail("c", "d", []);
    expect([unregistered.code, warningAsError.code]).toHaveLength(2);
  });
});
