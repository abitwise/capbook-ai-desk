// stringifyBook writes every string double-quoted and the output escape set as
// YAML escapes (ADR-0002 rule 4, "YAML and markdown the core writes", gf-arch18).
// Characters are written as \u{...} or built from their code point, and every
// expected escape is built from a backslash character, so this file holds no raw
// member of the set (CAP-055 criterion 19).
import fc from "fast-check";
import {
  isScalar,
  parse,
  parseDocument,
  visit,
  type DocumentOptions,
  type ParseOptions,
  type SchemaOptions,
} from "yaml";
import { describe, expect, it } from "vitest";
import { stringifyBook } from "../../../src/core/model/yaml.js";

const BS = String.fromCharCode(92);
/** ADR cell text with `~` standing for the literal backslash. */
const t = (s: string) => s.replaceAll("~", BS);
const ch = (cp: number) => String.fromCodePoint(cp);

// ADR-0002 rule 4, the 11 ranges, rebuilt independently of escape.ts.
const ADR_SET = (
  [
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
  ] as const
).flatMap(([a, b]) => Array.from({ length: b - a + 1 }, (_, i) => a + i));

/** ADR-0001: YAML 1.2 core schema, unique keys, no custom tags, no merge keys. */
const ADR_0001: ParseOptions & DocumentOptions & SchemaOptions = {
  version: "1.2",
  schema: "core",
  uniqueKeys: true,
  customTags: [],
  merge: false,
};

/** A raw member of the set, or a C0 control other than LF, in the output. */
const forbidden = (s: string) =>
  [...s]
    .map((c) => c.codePointAt(0) ?? 0)
    .filter((cp) => (cp <= 0x1f && cp !== 0x0a) || ADR_SET.includes(cp));

describe("stringifyBook escape vectors (ADR-0002 rule 4, gf-arch18, criterion 15)", () => {
  // The 8 normative rows, in table order. Input: the JavaScript value of the
  // ADR's input cell. Output: the ADR's output line, `~` for each backslash.
  const rows: [string, Record<string, unknown>, string][] = [
    ["x\\u202ey", { v: "x\u{202e}y" }, t('"v": "x~u202ey"')],
    ["\\u{e0041}", { v: "\u{e0041}" }, t('"v": "~U000e0041"')],
    ["a\\u009b31m", { v: `a${ch(0x9b)}31m` }, t('"v": "a~u009b31m"')],
    [
      "line\\ncapdesk: x",
      { v: "line\ncapdesk: x" },
      t('"v": "line~ncapdesk: x"'),
    ],
    ["NO", { v: "NO" }, '"v": "NO"'],
    ["a\\\\\\u202e", { v: `a${BS}\u{202e}` }, t('"v": "a~~~u202e"')],
    ["key x\\u200by", { "x\u{200b}y": 1 }, t('"x~u200by": 1')],
    ["é", { v: "é" }, '"v": "é"'],
  ];

  it.each(rows)("row %s", (_label, input, line) => {
    const out = stringifyBook(input);
    expect(out.split("\n")[0]).toBe(line);
    expect(out).toBe(`${line}\n`); // one line, exactly one trailing LF
  });

  it("writes the escape rows as ASCII text and é as raw bytes c3 a9", () => {
    expect(stringifyBook({ v: "\u{e0041}" }).split("\n")[0]).toHaveLength(17); // "v": + 10 ASCII + quotes
    expect(Buffer.from(stringifyBook({ v: "é" }), "utf8").toString("hex")).toBe(
      Buffer.from('"v": "', "ascii").toString("hex") + "c3a9220a",
    );
  });

  it("writes each of the 195 code points as its \\u or \\U escape", () => {
    for (const cp of ADR_SET) {
      const escape =
        cp > 0xffff
          ? `${BS}U${cp.toString(16).padStart(8, "0")}`
          : `${BS}u${cp.toString(16).padStart(4, "0")}`;
      expect(stringifyBook({ v: ch(cp) }), cp.toString(16)).toBe(
        `"v": "${escape}"\n`,
      );
    }
  });
});

// Every string scalar, keys included, double-quoted; numbers, booleans and null
// plain; no block scalar (criterion 17). Read from the parsed node types.
function expectQuotedForm(out: string) {
  expect(out).not.toMatch(/(^|[ :-])[|>][-+]?$/m);
  const doc = parseDocument(out, ADR_0001);
  visit(doc, {
    Scalar(_key, node) {
      const want = typeof node.value === "string" ? "QUOTE_DOUBLE" : "PLAIN";
      expect(node.type, JSON.stringify(node.value)).toBe(want);
    },
    Pair(_key, pair) {
      expect(isScalar(pair.key) && typeof pair.key.value === "string").toBe(
        true,
      );
    },
  });
}

const WORDS = ["NO", "yes", "on", "null", "~", "1.0", "2026-11-27", "1:20"];
const INDICATORS = [..."-?:,[]{}#&*!|>'\"%@`"];
const unit = fc.oneof(
  fc.constantFrom(...ADR_SET).map(ch),
  fc.integer({ min: 0, max: 0x1f }).map(ch),
  fc.integer({ min: 0xd800, max: 0xdfff }).map((n) => String.fromCharCode(n)),
  fc.integer({ min: 0x10000, max: 0x10ffff }).map(ch),
  fc.constantFrom(...INDICATORS, " ", "a", BS),
);
const str = fc.oneof(
  fc.constantFrom(...WORDS),
  fc.array(unit, { maxLength: 8 }).map((units) => units.join("")),
);
const leaf = fc.oneof(str, fc.integer(), fc.boolean(), fc.constant(null));
const book = fc.dictionary(
  str,
  fc.oneof(
    leaf,
    fc.array(leaf, { maxLength: 3 }),
    fc.dictionary(str, leaf, { maxKeys: 3 }),
  ),
  { maxKeys: 5 },
);

describe("stringifyBook round trip (criteria 16 and 17)", () => {
  it("parses back with the ADR-0001 options, deep-equal, with no raw member and no C0 but LF", () => {
    fc.assert(
      fc.property(book, (value) => {
        const out = stringifyBook(value);
        expect(parse(out, ADR_0001)).toEqual(value);
        expect(forbidden(out)).toEqual([]);
        expectQuotedForm(out);
      }),
      { seed: 55, numRuns: 1000 },
    );
  });

  it("writes the CAP-005 fixtures in the quoted form", () => {
    const long = `${"x".repeat(60)} ${"y".repeat(59)}`;
    const shared = { k: "v" };
    for (const value of [
      {
        price: "1.00",
        count: 3,
        note: long,
        two: "line one\nline two",
        nested: { b: { c: "d" }, a: ["p", "q"] },
        rows: [
          { id: "A", w: "0.50" },
          { id: "B", w: "0.50" },
        ],
      },
      { first: shared, second: shared },
      { b: 1, a: 2 },
      { text: "a\r\nb", list: [1] },
      { n: { b: ["x", { c: "1.50" }], a: "line\nbreak" }, m: 2 },
      Object.fromEntries(WORDS.map((w) => [w, w])),
    ]) {
      expectQuotedForm(stringifyBook(value));
    }
  });
});
