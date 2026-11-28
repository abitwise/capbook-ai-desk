// QE/E2E re-review cases for the CAP-005 escalation fixes R5 and R6 (ADR-0002 rules 4
// and 5). The engineer's tests cover each Given/When/Then; these hold the corners
// around them: array keys at and around 2^32-1, integer-like keys that are not in
// canonical index form, objects whose keys look like numbers, and refused values a
// caller could still pass in spite of the types.
import { describe, expect, it } from "vitest";
import {
  CanonicalJsonError,
  canonicalJson,
} from "../../../src/core/model/canonical.js";
import { sha256Canonical } from "../../../src/core/model/hash.js";
import {
  formatAmount,
  formatQuantity,
  formatWeight,
} from "../../../src/core/model/num.js";

function pathOf(run: () => unknown): string {
  try {
    run();
  } catch (error) {
    expect(error).toBeInstanceOf(CanonicalJsonError);
    return (error as CanonicalJsonError).path;
  }
  throw new Error("expected a CanonicalJsonError");
}

const withKey = (array: unknown[], key: string, value: unknown): unknown[] =>
  Object.assign(array, { [key]: value });

describe("R5 array keys at and around 2^32-1", () => {
  it("names the key 4294967295 even when length is 2^32-1 and the array is sparse", () => {
    // The largest array has length 2^32-1, so 4294967295 equals length and is
    // still not an index. It must be refused at its own path, not reported as the
    // hole at $[0] (that would hide which key is wrong).
    const a: unknown[] = [];
    a[4294967294] = 1;
    a["4294967295" as unknown as number] = 2;
    expect(a.length).toBe(4294967295);
    const started = performance.now();
    expect(pathOf(() => canonicalJson(a))).toBe('$["4294967295"]');
    expect(performance.now() - started).toBeLessThan(1000);
  });

  it.each(["4294967293", "4294967294"])(
    "treats %s as a real index: it grows length and shows up as a hole, not a drop",
    (k) => {
      const a = withKey([1], k, "x");
      expect(a.length).toBe(Number(k) + 1);
      expect(pathOf(() => canonicalJson(a))).toBe("$[1]");
    },
  );

  it("refuses a non-enumerable integer-like non-index key", () => {
    const a = [1];
    Object.defineProperty(a, "4294967295", { value: 2 });
    expect(pathOf(() => canonicalJson(a))).toBe('$["4294967295"]');
  });

  it.each([
    "4294967295.0",
    "1e3",
    "+1",
    "00",
    " 1",
    "1 ",
    "-1",
    "0x1",
    "18446744073709551616",
  ])(
    "refuses the non-canonical integer-like array key %j at its own path",
    (k) => {
      expect(pathOf(() => canonicalJson(withKey([1], k, 2)))).toBe(
        `$[${JSON.stringify(k)}]`,
      );
    },
  );

  it("names a deeply nested integer-like non-index key by its full path", () => {
    const value = { x: [{ y: withKey([1], "4294967295", 1) }] };
    expect(pathOf(() => canonicalJson(value))).toBe('$.x[0].y["4294967295"]');
  });

  it("no longer lets an integer-like key collide two hashes", () => {
    const a = withKey([1], "4294967295", "secret");
    expect(() => sha256Canonical(a)).toThrow(CanonicalJsonError);
    expect(sha256Canonical([1])).toMatch(/^sha256:[0-9a-f]{64}$/);
  });

  it("still serialises arrays with a non-writable length, frozen, or nested", () => {
    const fixed = [1, 2];
    Object.defineProperty(fixed, "length", { writable: false });
    expect(canonicalJson(fixed)).toBe("[1,2]");
    expect(canonicalJson(Object.freeze([1, Object.freeze([2])]))).toBe(
      "[1,[2]]",
    );
    expect(canonicalJson([[], [[]]])).toBe("[[],[[]]]");
  });
});

describe("R5 leaves the object branch alone for numeric-looking keys", () => {
  it("sorts numeric-looking object keys by code unit, not by integer order", () => {
    const value = { 1: "a", "01": "b", 4294967295: "c", 10: "d", 2: "e" };
    expect(canonicalJson(value)).toBe(
      '{"01":"b","1":"a","10":"d","2":"e","4294967295":"c"}',
    );
    const bare = Object.create(null) as Record<string, number>;
    bare.a = 2;
    bare["1"] = 1;
    expect(canonicalJson(bare)).toBe('{"1":1,"a":2}');
  });

  it("names a refused value under a numeric-looking object key in bracket form", () => {
    expect(pathOf(() => canonicalJson({ 4294967295: 0.5 }))).toBe(
      '$["4294967295"]',
    );
    expect(pathOf(() => canonicalJson({ "-0": 1, 0: 0.5 }))).toBe('$["0"]');
  });

  it("refuses typed arrays and other built-ins with their normal prototype", () => {
    for (const value of [
      new Uint8Array([1, 2]),
      new Float64Array([1]),
      new ArrayBuffer(2),
      new Map([[1, 2]]),
      new Set([1]),
      new Date(0),
    ]) {
      expect(pathOf(() => canonicalJson(value))).toBe("$");
    }
  });
});

describe("R6 refusal names stay RangeErrors raised before any scaling", () => {
  const all = [formatAmount, formatWeight, formatQuantity];

  it.each([
    [Object.create(null) as unknown, "cannot format an object"],
    [new Number(0.5), "cannot format an object"],
    [new Proxy([], {}), "cannot format an array"],
    [NaN, "cannot format NaN"],
    [Infinity, "cannot format Infinity"],
    [-Infinity, "cannot format -Infinity"],
  ])("names %s as expected", (x, text) => {
    for (const format of all) {
      expect(() => format(x as number)).toThrow(RangeError);
      expect(() => format(x as number)).toThrow(text);
    }
  });

  it("never converts a refused object: valueOf and toString are not called", () => {
    let calls = 0;
    const hostile = {
      valueOf(): number {
        calls++;
        throw new Error("valueOf called");
      },
      toString(): string {
        calls++;
        throw new Error("toString called");
      },
    };
    for (const format of all) {
      expect(() => format(hostile as unknown as number)).toThrow(
        "cannot format an object",
      );
    }
    expect(calls).toBe(0);
  });
});
