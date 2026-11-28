import { describe, expect, it } from "vitest";
import { stringifyBook } from "../../../src/core/model/yaml.js";

const long = `${"x".repeat(60)} ${"y".repeat(59)}`; // 120 characters with a space to fold at

describe("stringifyBook", () => {
  it("writes a committed object byte for byte", () => {
    const value = {
      price: "1.00",
      count: 3,
      note: long,
      two: "line one\nline two",
      nested: { b: { c: "d" }, a: ["p", "q"] },
      rows: [
        { id: "A", w: "0.50" },
        { id: "B", w: "0.50" },
      ],
    };
    // ADR-0002 rule 4 (gf-arch18): every string double-quoted, LF as \n on one line.
    const expected = [
      '"price": "1.00"',
      '"count": 3',
      `"note": "${long}"`,
      '"two": "line one\\nline two"',
      '"nested":',
      '  "b":',
      '    "c": "d"',
      '  "a":',
      '    - "p"',
      '    - "q"',
      '"rows":',
      '  - "id": "A"',
      '    "w": "0.50"',
      '  - "id": "B"',
      '    "w": "0.50"',
      "",
    ].join("\n");
    expect(long).toHaveLength(120);
    expect(stringifyBook(value)).toBe(expected);
  });

  it("writes a repeated object in full, with no anchor or alias", () => {
    const shared = { k: "v" };
    const out = stringifyBook({ first: shared, second: shared });
    expect(out).toBe('"first":\n  "k": "v"\n"second":\n  "k": "v"\n');
    expect(out).not.toMatch(/[&*]/);
  });

  it("keeps the caller's key order", () => {
    expect(stringifyBook({ b: 1, a: 2 })).toBe('"b": 1\n"a": 2\n');
  });

  it("ends with exactly one LF and has no CR", () => {
    const out = stringifyBook({ text: "a\r\nb", list: [1] });
    expect(out.endsWith("\n")).toBe(true);
    expect(out.endsWith("\n\n")).toBe(false);
    expect(out).not.toContain("\r");
  });

  it("throws instead of returning undefined for a value with no YAML form", () => {
    expect(() => stringifyBook(undefined)).toThrow(TypeError);
    // yaml 2.9.1 throws its own Error ("Tag not resolved for Function value") for a function.
    expect(() => stringifyBook(() => 1)).toThrow("Tag not resolved");
  });
});
