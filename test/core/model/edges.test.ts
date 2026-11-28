// QE edge cases for the CAP-005 primitives (ADR-0002 rules 3, 4 and 5): the corners
// the per-module tests do not reach. Each expected value comes from an oracle outside
// the code under test (a pinned sha256sum digest, the yaml parser, the ADR text).
import { parse } from "yaml";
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
import { stringifyBook } from "../../../src/core/model/yaml.js";

describe("canonicalJson corners", () => {
  it("sorts integer-like keys by code unit, not in JS enumeration order", () => {
    // Object.keys yields "2" before "10"; code-unit order puts "10" first.
    expect(canonicalJson({ b: 1, 2: "x", 10: "y", a: 0 })).toBe(
      '{"10":"y","2":"x","a":0,"b":1}',
    );
  });

  it("keeps an own __proto__ key from parsed input as data", () => {
    const parsed = JSON.parse('{"a":1,"__proto__":{"z":1}}') as unknown;
    expect(canonicalJson(parsed)).toBe('{"__proto__":{"z":1},"a":1}');
  });

  it("escapes a lone surrogate, so distinct strings keep distinct hashes", () => {
    expect(canonicalJson("\uD800")).toBe('"\\ud800"');
    expect(sha256Canonical("\uD800")).not.toBe(sha256Canonical("\uDBFF"));
  });

  it("accepts both safe-integer bounds and refuses one past each", () => {
    expect(
      canonicalJson([Number.MIN_SAFE_INTEGER, Number.MAX_SAFE_INTEGER]),
    ).toBe("[-9007199254740991,9007199254740991]");
    for (const n of [
      Number.MIN_SAFE_INTEGER - 1,
      Number.MAX_SAFE_INTEGER + 1,
    ]) {
      expect(() => canonicalJson({ n })).toThrow(CanonicalJsonError);
    }
  });
});

describe("hash over canonical bytes (independent oracle)", () => {
  it("matches a digest pinned with sha256sum over the expected canonical bytes", () => {
    const value = { b: "\u{1F600}", a: { z: true, y: "é" }, B: [3, -1, null] };
    const bytes = '{"B":[3,-1,null],"a":{"y":"é","z":true},"b":"\u{1F600}"}';
    expect(canonicalJson(value)).toBe(bytes);
    // printf '%s' '<bytes>' | sha256sum, run outside the code under test.
    expect(sha256Canonical(value)).toBe(
      "sha256:3272e3df8fe669ff5fde0ca2ae693e5dc5907f629df9baf6dd8e9ea5872a36e3",
    );
  });
});

describe("stringifyBook output stability", () => {
  // Strings that a YAML 1.2 core reader would take as another type if unquoted.
  const lookalikes = [
    "1.00",
    "0.10",
    "-0",
    "012",
    "+1",
    "1e3",
    "0x1F",
    "0o7",
    ".inf",
    ".nan",
    "true",
    "null",
    "~",
    "",
    " lead",
    "trail ",
    "#c",
    "a: b",
    "- x",
  ];

  it.each(lookalikes)("quotes %j so it reads back as the same string", (s) => {
    const out = stringifyBook({ k: s });
    // ADR-0002 rule 4 (gf-arch18): the key is double-quoted too.
    expect(out.startsWith('"k": ') && /^"k": ["']/.test(out)).toBe(true);
    expect(parse(out)).toEqual({ k: s });
  });

  it("gives byte-identical output on repeated calls for the same value", () => {
    const value = { n: { b: ["x", { c: "1.50" }], a: "line\nbreak" }, m: 2 };
    const first = stringifyBook(value);
    for (let i = 0; i < 5; i++) expect(stringifyBook(value)).toBe(first);
    expect(parse(first)).toEqual(value);
  });
});

describe("num.ts range boundaries (ADR-0002 rule 5)", () => {
  it("formats the largest double below 1e21 without exponent notation", () => {
    const x = 999999999999999900000; // nextDown(1e21)
    expect(x + 131072).toBe(1e21); // the ulp in [2^69, 2^70) is 131072
    expect(formatAmount(x)).toBe("999999999999999868928.00");
    expect(formatQuantity(x)).toBe("999999999999999868928");
  });

  it("formatWeight formats the largest double below 1e19 without exponent notation", () => {
    const x = 1e19 - 2048; // nextDown(1e19): the ulp in [2^63, 2^64) is 2048
    expect(x + 2048).toBe(1e19);
    expect(formatWeight(x)).toBe("999999999999999737856.00");
    expect(() => formatWeight(1e19)).toThrow(RangeError);
  });

  it("formatAmount and formatQuantity refuse a non-number instead of coercing it", () => {
    // formatWeight refuses the same inputs; pinned in num.test.ts.
    for (const bad of ["1.5", null, undefined, true]) {
      const x = bad as unknown as number;
      expect(() => formatAmount(x)).toThrow(RangeError);
      expect(() => formatQuantity(x)).toThrow(RangeError);
    }
  });
});
