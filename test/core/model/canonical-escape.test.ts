// canonicalJson writes the output escape set as lowercase JSON escapes (ADR-0002
// rule 4, gf-arch15, vectors repaired by gf-arch19). Characters are written as
// \u{...} or built from their code point, and every expected escape is built from
// a backslash character, so this file holds no raw member of the set (CAP-055
// criterion 19).
import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { canonicalJson } from "../../../src/core/model/canonical.js";

const BS = String.fromCharCode(92);
/** ADR cell text with `~` standing for the literal backslash. */
const t = (s: string) => s.replaceAll("~", BS);
const ch = (cp: number) => String.fromCodePoint(cp);
const hex4 = (n: number) => n.toString(16).padStart(4, "0");

// ADR-0002 rule 4, the 11 ranges, rebuilt independently of escape.ts.
const ADR_SET = [
  [0x7f, 0x9f],
  [0xad, 0xad],
  [0x61c, 0x61c],
  [0x180e, 0x180e],
  [0x200b, 0x200f],
  [0x2028, 0x202e],
  [0x2060, 0x2064],
  [0x2066, 0x206f],
  [0xfeff, 0xfeff],
  [0xfff9, 0xfffb],
  [0xe0000, 0xe007f],
].flatMap(([a, b]) =>
  Array.from(
    { length: (b as number) - (a as number) + 1 },
    (_, i) => (a as number) + i,
  ),
);
const rawMembers = (s: string) =>
  [...s].map((c) => c.codePointAt(0) ?? 0).filter((cp) => ADR_SET.includes(cp));

/** The JSON escape the ADR names: 4 lowercase hex digits, or two surrogate escapes above U+FFFF. */
function jsonEscape(cp: number): string {
  if (cp <= 0xffff) return `${BS}u${hex4(cp)}`;
  const hi = 0xd800 + ((cp - 0x10000) >> 10);
  const lo = 0xdc00 + ((cp - 0x10000) & 0x3ff);
  return `${BS}u${hex4(hi)}${BS}u${hex4(lo)}`;
}

describe("canonicalJson escape vectors (ADR-0002 rule 4, gf-arch19, criterion 1)", () => {
  // The 8 normative rows, in table order. Input: the JavaScript value of the ADR's
  // input cell. Output: the ADR's output cell, `~` for each literal backslash.
  const rows: [string, unknown, string][] = [
    ["a\\u009b31m", `a${ch(0x9b)}31m`, t('"a~u009b31m"')],
    ["\\u007f", ch(0x7f), t('"~u007f"')],
    ["x\\u202ey", `x\u{202e}y`, t('"x~u202ey"')],
    ["\\u2028", "\u{2028}", t('"~u2028"')],
    ["\\u{e0041}", "\u{e0041}", t('"~udb40~udc41"')],
    ["\\u001b", "\x1b", t('"~u001b"')],
    ["é", "é", '"é"'],
    ['{"\\u200b": 1}', { "\u{200b}": 1 }, t('{"~u200b":1}')],
  ];

  it.each(rows)("row %s", (_label, input, output) => {
    expect(canonicalJson(input)).toBe(output);
  });

  it("writes the escape rows as ASCII text and é as raw bytes c3 a9", () => {
    expect(
      Buffer.from(canonicalJson(`a${ch(0x9b)}31m`), "utf8").toString("hex"),
    ).toBe(Buffer.from(t('"a~u009b31m"'), "ascii").toString("hex"));
    expect(canonicalJson("\u{e0041}")).toHaveLength(14); // 12 ASCII characters inside quotes
    expect(Buffer.from(canonicalJson("é"), "utf8").toString("hex")).toBe(
      "22c3a922",
    );
  });

  it("sorts keys on the unescaped key, not on its escape", () => {
    // Unescaped code-unit order: z (7a) < y-diaeresis (ff) < U+200B. The escape
    // starts with a backslash (5c), which would sort before z.
    const value = { "\u{200b}": 1, "\u{ff}": 2, z: 3 };
    expect(canonicalJson(value)).toBe(t('{"z":3,"\u{ff}":2,"~u200b":1}'));
  });
});

describe("canonicalJson over the whole set (criterion 2)", () => {
  it("writes each of the 195 code points as its lowercase escape", () => {
    expect(ADR_SET).toHaveLength(195);
    for (const cp of ADR_SET) {
      expect(canonicalJson(ch(cp)), cp.toString(16)).toBe(
        `"${jsonEscape(cp)}"`,
      );
    }
    expect(jsonEscape(0xe0041)).toBe(t("~udb40~udc41"));
  });

  it("writes the code points just outside the ranges raw", () => {
    for (const cp of [
      0x7e, 0xa0, 0x200a, 0x2027, 0x202f, 0x2065, 0x2070, 0xfffc, 0xe0080,
    ]) {
      expect(canonicalJson(ch(cp)), cp.toString(16)).toBe(`"${ch(cp)}"`);
    }
  });
});

describe("canonicalJson escape round trip (criterion 3)", () => {
  // Units: the whole set, astral code points, lone surrogates and ASCII.
  const unit = fc.oneof(
    fc.constantFrom(...ADR_SET).map(ch),
    fc.integer({ min: 0x10000, max: 0x10ffff }).map(ch),
    fc.integer({ min: 0xd800, max: 0xdfff }).map((n) => String.fromCharCode(n)),
    fc.integer({ min: 0, max: 0x7f }).map(ch),
  );
  const str = fc.array(unit, { maxLength: 8 }).map((units) => units.join(""));
  const value = fc.oneof(
    str,
    fc.array(str, { maxLength: 4 }),
    fc.dictionary(str, fc.oneof(str, fc.array(str, { maxLength: 3 })), {
      maxKeys: 4,
    }),
  );

  it("parses back to the same value and writes no member raw", () => {
    fc.assert(
      fc.property(value, (v) => {
        const out = canonicalJson(v);
        expect(JSON.parse(out)).toEqual(v);
        expect(rawMembers(out)).toEqual([]);
      }),
      { seed: 55, numRuns: 1000 },
    );
  });
});
