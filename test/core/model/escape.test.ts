// The output escape set and the two text-mode escapes (ADR-0002 rule 4 and
// ADR-0007 Output, gf-arch15). Characters are written as \u{...} or built from
// their code point, and escape text from a backslash character, so this file
// holds no raw member of the set (CAP-055 criterion 19).
import fc from "fast-check";
import { describe, expect, it } from "vitest";
import {
  ESCAPE_SET,
  escapeDocument,
  escapeValue,
  inEscapeSet,
  replaceEscapeSet,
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

// ADR-0002 gf-arch54: replaceEscapeSet may find members with one regular
// expression built from ESCAPE_SET. The oracle is a test-local copy of the loop
// it replaced (escape.ts at 2c1ca22), over the ADR's own ranges; the new pass
// must give the same string on every input (Architect note e1ded031).
function oldLoop(s: string, write: (c: string) => string): string {
  const member = (cp: number) =>
    ADR_RANGES.some(([first, last]) => cp >= first && cp <= last);
  let out = "";
  for (const c of s) out += member(c.codePointAt(0) as number) ? write(c) : c;
  return out;
}

// Shows each member's code units, so a member above U+FFFF must reach `write`
// whole, as its two code units, as the loop gave it.
const mark = (c: string) =>
  `<${String(c.length)}:${Array.from({ length: c.length }, (_, i) =>
    c.charCodeAt(i).toString(16),
  ).join(",")}>`;

describe("the regular-expression pass equals the old loop (ADR-0002 gf-arch54)", () => {
  it("on every code point 0 to 0x10FFFF as a one-code-point string, lone surrogates included", () => {
    const bad: string[] = [];
    for (let cp = 0; cp <= 0x10ffff; cp++) {
      const s = ch(cp);
      if (replaceEscapeSet(s, mark) !== oldLoop(s, mark))
        bad.push(cp.toString(16));
    }
    expect(bad).toEqual([]);
  });

  it("on each range bound plus or minus 1, and U+E0000, U+E007F, U+E0080, U+DFFFF", () => {
    const cps = [
      ...ADR_RANGES.flatMap(([a, b]) => [a - 1, a, a + 1, b - 1, b, b + 1]),
      0xe0000,
      0xe007f,
      0xe0080,
      0xdffff,
    ];
    for (const cp of cps) {
      const s = `a${ch(cp)}b${ch(cp)}`;
      expect(replaceEscapeSet(s, mark), cp.toString(16)).toBe(oldLoop(s, mark));
    }
    expect(replaceEscapeSet(ch(0xe0001), mark)).toBe("<2:db40,dc01>");
    expect(replaceEscapeSet(ch(0xdffff), mark)).toBe(ch(0xdffff));
  });

  it("on random full-Unicode strings, strings of lone surrogates, and strings built from the members", () => {
    const pool = [
      ...ADR_SET,
      ...NEIGHBOURS,
      ...ADR_RANGES.flatMap(([a, b]) => [a - 1, b + 1]),
      0xd800,
      0xdbff,
      0xdc00,
      0xdfff,
      0x1f600,
      0xdffff,
      0x41,
    ].map(ch);
    const strings = fc.oneof(
      fc.string({ unit: "binary", maxLength: 64 }),
      fc
        .array(fc.integer({ min: 0, max: 0xffff }), { maxLength: 64 })
        .map((units) => String.fromCharCode(...units)),
      fc
        .array(fc.constantFrom(...pool), { maxLength: 64 })
        .map((cs) => cs.join("")),
    );
    fc.assert(
      fc.property(strings, (s) => {
        expect(replaceEscapeSet(s, mark)).toBe(oldLoop(s, mark));
      }),
      { numRuns: 2000 },
    );
  });

  it("gives the same string on repeated calls (the global pattern keeps no state)", () => {
    const s = `x${ch(0xad)}y${ch(0x2028)}`;
    const first = replaceEscapeSet(s, mark);
    expect(replaceEscapeSet(s, mark)).toBe(first);
    expect(first).toBe(oldLoop(s, mark));
  });
});

// CAP-030 R1 (NFR-15): textEscape joins its unchanged runs instead of adding one
// character at a time. The oracle is a test-local copy of the character loop it
// replaced (escape.ts at d010ae15), over the ADR's own ranges; the join must give
// the same string on every input, for the value escape and the document pass.
function oldTextEscape(s: string, keepLfAndTab: boolean): string {
  const member = (cp: number) =>
    ADR_RANGES.some(([first, last]) => cp >= first && cp <= last);
  const hex = (n: number, digits: number) =>
    n.toString(16).padStart(digits, "0");
  let out = "";
  for (const c of s) {
    const cp = c.codePointAt(0) as number;
    if (keepLfAndTab && (cp === 0x0a || cp === 0x09)) out += c;
    else if (cp <= 0x1f || (cp >= 0x7f && cp <= 0x9f))
      out += `${BS}x${hex(cp, 2)}`;
    else if (member(cp)) out += `${BS}u{${hex(cp, 4)}}`;
    else out += c;
  }
  return out;
}

/** The inputs on which the two escapes differ from the oracle, as `name:value` strings. */
function differences(inputs: Iterable<string>): string[] {
  const bad: string[] = [];
  for (const s of inputs) {
    const shown = JSON.stringify([...s].map((c) => c.codePointAt(0)));
    if (escapeValue(s) !== oldTextEscape(s, false)) bad.push(`value:${shown}`);
    if (escapeDocument(s) !== oldTextEscape(s, true))
      bad.push(`document:${shown}`);
  }
  return bad;
}

function* everyCodePoint(): Generator<string> {
  for (let cp = 0; cp <= 0x10ffff; cp++) yield ch(cp);
}

function* everyCodeUnitInContext(): Generator<string> {
  for (let u = 0; u <= 0xffff; u++) {
    const unit = String.fromCharCode(u);
    yield `a${unit}b`;
    yield `${ch(0xd800)}${unit}`;
    yield `${unit}${ch(0xdc00)}`;
  }
}

describe("the run-joining text escape equals the old character loop (CAP-030 R1)", () => {
  it("on every code point 0 to 0x10FFFF as a one-code-point string, lone surrogates included", () => {
    expect(differences(everyCodePoint())).toEqual([]);
  });

  it("on every code unit 0 to 0xFFFF between a and b, after U+D800 and before U+DC00", () => {
    expect(differences(everyCodeUnitInContext())).toEqual([]);
  });

  it("on random full-Unicode strings, strings of lone surrogates, and strings built from the members and all of C0", () => {
    const pool = [
      ...ADR_SET,
      ...NEIGHBOURS,
      ...Array.from({ length: 0x20 }, (_, i) => i),
      ...ADR_RANGES.flatMap(([a, b]) => [a - 1, b + 1]),
      0xd800,
      0xdbff,
      0xdc00,
      0xdfff,
      0x1f600,
      0xdffff,
      0x41,
    ].map(ch);
    const strings = fc.oneof(
      fc.string({ unit: "binary", maxLength: 64 }),
      fc
        .array(fc.integer({ min: 0, max: 0xffff }), { maxLength: 64 })
        .map((units) => String.fromCharCode(...units)),
      fc
        .array(fc.constantFrom(...pool), { maxLength: 64 })
        .map((cs) => cs.join("")),
    );
    const bad: string[] = [];
    fc.assert(
      fc.property(strings, (s) => {
        bad.push(...differences([s]));
        return true;
      }),
      { numRuns: 2000 },
    );
    expect(bad).toEqual([]);
  });

  it("on the empty string, a member first, last, alone and twice in a row, and LF and tab beside a member", () => {
    const m = ch(0x202e);
    const cases = [
      "",
      m,
      m + m,
      `${m}abc`,
      `abc${m}`,
      `ab${m}cd`,
      `ab${m}${m}cd`,
      `\n${m}`,
      `${m}\n`,
      `a\t${m}\nb`,
      `${m}\t${m}\n${m}`,
      `a${ch(0xe0041)}b${ch(0x9b)}c\x1bd`,
    ];
    expect(differences(cases)).toEqual([]);
    expect(escapeDocument(`a\t${m}\nb`)).toBe(`a\t${BS}u{202e}\nb`);
  });
});
