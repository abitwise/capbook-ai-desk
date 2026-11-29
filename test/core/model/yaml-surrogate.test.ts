// CAP-072 T2: parseBook refuses a string scalar, key or value, that holds an
// unpaired surrogate escape (ADR-0001 "YAML strings", gf-arch37; R-066-1).
// Every fixture holds the backslash escape as source text, never a raw lone
// surrogate: a raw one fails the fatal UTF-8 decode first, a different path.
import { describe, expect, it } from "vitest";
import { parseBook } from "../../../src/core/model/yaml.js";

const REASON = "a string holds an unpaired surrogate escape";
const refused = (line: number) => ({ ok: false, reason: REASON, line });

// The four probe scalars of the ticket: one key and three values.
const KEY = '? "kk\\uD83D"';
const VALUES = ['"x\\uDC00y"', '"\\uDE00\\uD83D"', '"\\U0000D83D"'];

describe("parseBook refuses an unpaired surrogate escape (criterion 1)", () => {
  it.each([
    ["a key", `${KEY}\n: 1\n`],
    ...VALUES.map((v) => [`the value ${v}`, `"a": ${v}\n`]),
  ])("refuses %s on line 1", (_, text) => {
    expect(parseBook(text)).toEqual(refused(1));
  });

  it.each([
    ["a key", `"rows":\n  - "a": 1\n    ${KEY}\n    : 1\n`],
    ...VALUES.map((v) => [
      `the value ${v}`,
      `"rows":\n  - "a": 1\n    "b": ${v}\n`,
    ]),
  ])("refuses %s in a map inside a list item, naming line 3", (_, text) => {
    expect(parseBook(text)).toEqual(refused(3));
  });
});

describe("parseBook accepts well-formed text (criterion 2)", () => {
  it.each([
    ["a raw U+1F600", '"a": "\u{1f600}"\n', "\u{1f600}"],
    ["an 8-digit escape of U+1F600", '"a": "\\U0001F600"\n', "\u{1f600}"],
    [
      "a single-quoted \\uD83D, kept as 6 characters",
      "\"a\": '\\uD83D'\n",
      `${String.fromCharCode(92)}uD83D`,
    ],
    // A trap for a check that looks at each escape alone: the pair is whole.
    ["an escaped surrogate pair", '"a": "\\uD83D\\uDE00"\n', "\u{1f600}"],
  ])("accepts %s", (_, text, value) => {
    expect(parseBook(text)).toEqual({ ok: true, value: { a: value } });
  });

  it("keeps the single-quoted text at 6 characters", () => {
    const r = parseBook("\"a\": '\\uD83D'\n");
    expect(r.ok && (r.value as { a: string }).a).toHaveLength(6);
  });
});

describe("parseBook refusal edges", () => {
  it("lets an explicit tag win over an earlier surrogate (order)", () => {
    expect(parseBook('"a": "\\uD800"\n"b": !!str x\n')).toEqual({
      ok: false,
      reason: "explicit YAML tags are not allowed",
      line: 2,
    });
  });

  it("refuses an anchored surrogate at the anchor, before the alias", () => {
    expect(parseBook('"a": &x "\\uD800"\n"b": *x\n')).toEqual(refused(1));
  });
});
