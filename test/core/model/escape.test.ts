// The output escape set and the two text-mode escapes (ADR-0002 rule 4 and
// ADR-0007 Output, gf-arch15). Characters are written as \u{...} or built from
// their code point, and escape text from a backslash character, so this file
// holds no raw member of the set (CAP-055 criterion 19).
import { describe, expect, it } from "vitest";
import {
  ESCAPE_SET,
  escapeDocument,
  escapeValue,
  inEscapeSet,
} from "../../../src/core/model/escape.js";

const BS = String.fromCharCode(92);
const ch = (cp: number) => String.fromCodePoint(cp);

// ADR-0002 rule 4, the 11 ranges as the ADR lists them, rebuilt here
// independently of escape.ts (CAP-055 test note on criterion 2).
const ADR_RANGES: [number, number][] = [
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
];
const expand = (ranges: readonly (readonly [number, number])[]) =>
  ranges.flatMap(([a, b]) =>
    Array.from({ length: b - a + 1 }, (_, i) => a + i),
  );
const ADR_SET = expand(ADR_RANGES);

// Just outside the ranges (CAP-055 criterion 2).
const NEIGHBOURS = [
  0x7e, 0xa0, 0x200a, 0x2027, 0x202f, 0x2065, 0x2070, 0xfffc, 0xe0080,
];

describe("the output escape set (ADR-0002 rule 4)", () => {
  it("holds exactly the 195 code points of the ADR list", () => {
    expect(ADR_SET).toHaveLength(195);
    expect(expand(ESCAPE_SET)).toEqual(ADR_SET);
  });

  it("matches every member and none of the boundary neighbours", () => {
    for (const cp of ADR_SET)
      expect(inEscapeSet(cp), cp.toString(16)).toBe(true);
    for (const cp of NEIGHBOURS)
      expect(inEscapeSet(cp), cp.toString(16)).toBe(false);
    expect(inEscapeSet(0x1b)).toBe(false); // C0 is not in the set
  });

  it("cannot be changed at run time", () => {
    expect(Object.isFrozen(ESCAPE_SET)).toBe(true);
    expect(ESCAPE_SET.every((r) => Object.isFrozen(r))).toBe(true);
  });
});

describe("the value escape (ADR-0007 Output, level 1)", () => {
  it("writes C0 and C1 controls as \\xNN, tab, LF and CR included", () => {
    expect(escapeValue("\t\n\r\x1b\x00\x1f")).toBe(
      `${BS}x09${BS}x0a${BS}x0d${BS}x1b${BS}x00${BS}x1f`,
    );
    expect(escapeValue(ch(0x7f) + ch(0x9b))).toBe(`${BS}x7f${BS}x9b`);
  });

  it("writes every other member as \\u{...}, lowercase, at least 4 digits", () => {
    expect(escapeValue(ch(0x202e))).toBe(`${BS}u{202e}`);
    expect(escapeValue(ch(0xe0041))).toBe(`${BS}u{e0041}`);
    expect(escapeValue(ch(0xad))).toBe(`${BS}u{00ad}`);
    expect(escapeValue(ch(0xfeff))).toBe(`${BS}u{feff}`);
  });

  it("leaves everything else unchanged, a backslash and a lone surrogate included", () => {
    const plain = `a${BS}b é \u{1f600} ${ch(0xd800)} ${ch(0xa0)}`;
    expect(escapeValue(plain)).toBe(plain);
  });

  it("leaves no raw member and no C0 control in any output", () => {
    const all = ADR_SET.map(ch).join("") + "\t\n\r\x01";
    const out = escapeValue(all);
    const bad = [...out]
      .map((c) => c.codePointAt(0) ?? 0)
      .filter((cp) => cp <= 0x1f || ADR_SET.includes(cp));
    expect(bad).toEqual([]);
  });
});

describe("the document pass (ADR-0007 Output, level 2)", () => {
  it("keeps LF and tab, and escapes the rest as the value escape does", () => {
    const input = `a\tb\nc\r\x1b${ch(0x9b)}${ch(0x202e)}${ch(0xe0041)}${BS}`;
    expect(escapeDocument(input)).toBe(
      `a\tb\nc${BS}x0d${BS}x1b${BS}x9b${BS}u{202e}${BS}u{e0041}${BS}`,
    );
  });
});
