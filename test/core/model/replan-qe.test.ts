// QE/E2E re-review cases for the CAP-005 re-plan R1-R4 (ADR-0002 rules 4 and 5).
// The engineer's tests cover each Given/When/Then; these hold the corners around
// them: path notation for keys that look like indices or carry escapes, values that
// are kept (not refused) because JSON output keeps them, and non-numbers that
// TypeScript would reject but a caller could still pass.
import { describe, expect, it } from "vitest";
import {
  CanonicalJsonError,
  canonicalJson,
} from "../../../src/core/model/canonical.js";
import { sha256, sha256Canonical } from "../../../src/core/model/hash.js";
import {
  formatAmount,
  formatQuantity,
  formatWeight,
} from "../../../src/core/model/num.js";
import { stringifyBook } from "../../../src/core/model/yaml.js";

function pathOf(run: () => unknown): string {
  try {
    run();
  } catch (error) {
    expect(error).toBeInstanceOf(CanonicalJsonError);
    return (error as CanonicalJsonError).path;
  }
  throw new Error("expected a CanonicalJsonError");
}

describe("R1 error paths stay unambiguous (gap 6)", () => {
  it.each([
    // An object key "0" must not read like array index [0].
    [{ 0: 0.5 }, '$["0"]'],
    [[0.5], "$[0]"],
    [{ 'a"b': 0.5 }, '$["a\\"b"]'],
    [{ "a\nb": 0.5 }, '$["a\\nb"]'],
    [{ é: 0.5 }, '$["é"]'],
    [{ "\uD800": 0.5 }, '$["\\ud800"]'],
    [{ $: { _: 0.5 } }, "$.$._"],
    [{ "1a": 0.5 }, '$["1a"]'],
  ])("%j -> %s", (value, path) => {
    expect(pathOf(() => canonicalJson(value))).toBe(path);
  });

  it("names an array key that only looks like an index ('01', '-0') at its own path", () => {
    expect(pathOf(() => canonicalJson(Object.assign([1], { "01": 2 })))).toBe(
      '$["01"]',
    );
    expect(pathOf(() => canonicalJson(Object.assign([1], { "-0": 2 })))).toBe(
      '$["-0"]',
    );
  });
});

describe("R1 keeps what JSON output keeps", () => {
  it("serialises a non-enumerable array index, since the array walk reads it", () => {
    const a = [1, 2];
    Object.defineProperty(a, "1", { value: 9, enumerable: false });
    expect(canonicalJson(a)).toBe("[1,9]");
  });

  it("still refuses a hole in an array whose length was set directly", () => {
    const a: unknown[] = [];
    a.length = 2;
    expect(pathOf(() => canonicalJson(a))).toBe("$[0]");
  });

  it("refuses a non-enumerable getter at its path", () => {
    const o = {};
    Object.defineProperty(o, "g", { get: () => 1, enumerable: false });
    expect(pathOf(() => canonicalJson(o))).toBe("$.g");
  });
});

describe("R2 formatters refuse non-numbers a caller could still pass", () => {
  const all = [formatAmount, formatWeight, formatQuantity];

  it.each([
    ["a boxed Number", new Number(0.5)],
    ["a symbol", Symbol("q")],
    ["NaN", Number.NaN],
    ["-Infinity", Number.NEGATIVE_INFINITY],
  ])("refuses %s in all three formatters", (_label, x) => {
    for (const format of all) {
      expect(() => format(x as number)).toThrow(RangeError);
    }
  });
});

describe("R3 sha256 input contract", () => {
  it("refuses a lone surrogate at the start, middle and end of a string", () => {
    for (const s of ["\uDC00abc", "ab\uD83Dc", "abc\uD83D"]) {
      expect(() => sha256(s)).toThrow("not well-formed");
    }
  });

  it("keeps sha256Canonical total over strings: canonical JSON escapes lone surrogates", () => {
    expect(sha256Canonical({ "\uD800": "\uDBFF" })).toMatch(
      /^sha256:[0-9a-f]{64}$/,
    );
    expect(sha256Canonical("\uD800")).not.toBe(sha256Canonical("\uDBFF"));
  });
});

describe("R4 stringifyBook never returns a non-string", () => {
  it("throws for a top-level symbol (yaml's own error) and undefined (TypeError)", () => {
    expect(() => stringifyBook(Symbol("x"))).toThrow();
    expect(() => stringifyBook(undefined)).toThrow(TypeError);
  });

  it("returns a string ending in one newline for top-level null and scalars", () => {
    for (const v of [null, "x", 0, true]) {
      const out = stringifyBook(v);
      expect(typeof out).toBe("string");
      expect(out.endsWith("\n") && !out.endsWith("\n\n")).toBe(true);
    }
  });
});
