import { describe, expect, it } from "vitest";
import { parseBook, stringifyBook } from "../../../src/core/model/yaml.js";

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

describe("parseBook (CAP-007, ADR-0001 parse options)", () => {
  it.each([
    ["an unclosed flow sequence", "a: [", 1],
    ["a duplicate key", "a: 1\na: 2\n", 2],
    ["a custom tag", "x: !foo 1\n", 1],
    ["a standard explicit tag", "x: !!binary aGk=\n", 1],
    ["a merge key", "b: &a {k: 1}\nc:\n  <<: *a\n", 3],
    ["two documents", "a: 1\n---\nb: 2\n", 2],
  ])("refuses %s, naming the line", (_, text, line) => {
    expect(parseBook(text)).toMatchObject({ ok: false, line });
  });

  it("refuses an alias bomb instead of expanding it", () => {
    const row = (name: string, of: string) =>
      `${name}: &${name} [${Array(10).fill(of).join(", ")}]\n`;
    const text =
      row("a", "1") + row("b", "*a") + row("c", "*b") + row("d", "*c");
    expect(parseBook(text)).toEqual({
      ok: false,
      reason: "YAML aliases (*name) are not allowed",
      line: 2,
    });
  });

  it("gives a fixed reason that echoes no file content", () => {
    const result = parseBook("x: !secret-tag 1\n");
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.reason).not.toContain("secret");
  });

  it("returns the exact object for a 4-key config", () => {
    const text =
      "schema: 1\napproval_mode: chat\ndispatch: auto\ngit:\n  autocommit: true\n";
    expect(parseBook(text)).toEqual({
      ok: true,
      value: {
        schema: 1,
        approval_mode: "chat",
        dispatch: "auto",
        git: { autocommit: true },
      },
    });
  });

  it("round-trips the config stringifyBook writes (the case CAP-055 must keep)", () => {
    const config = {
      schema: 1,
      approval_mode: "chat",
      dispatch: "role-load",
      git: { autocommit: true },
    };
    expect(parseBook(stringifyBook(config))).toEqual({
      ok: true,
      value: config,
    });
  });

  it("reads NO as a string, not a boolean (YAML 1.2 core schema)", () => {
    expect(parseBook("country: NO\n")).toEqual({
      ok: true,
      value: { country: "NO" },
    });
  });
});
