// CAP-103 QE, criterion 4 widened (guard, never skipped): the first-error parse
// against yaml's own parseDocument (ADR-0001 "YAML parse work (P4)" part f,
// gf-arch65) on generators the criterion 4 alphabets do not reach: nested and
// mixed flow and block structures, deep nesting up to 300 levels, every
// directive and document-marker form, block-scalar indentation and chomping
// indicators, lone CR, NEL, LS, PS, BOM inside the text, tabs, NUL and control
// characters, lone and paired surrogates, and arbitrary UTF-16 strings. For
// every text the code and line equal parseDocument(text, the fixed options)'s
// errors[0] ?? warnings[0], and for every text both accept the toJS value and
// the document range are equal. parseDocument is the oracle, used only here.
// Seeds are recorded. QE ran these generators at 40000 texts each (seed 103),
// and also compared parseBook at this head with parseBook at 8333e22: 0
// differences. A yaml upgrade re-runs this test (R-103-1).
import fc from "fast-check";
import { LineCounter, parseDocument, type Document } from "yaml";
import { describe, expect, it } from "vitest";
import { firstErrorParse } from "../../../src/core/model/yaml.js";

const OPTIONS = {
  schema: "core",
  version: "1.2",
  uniqueKeys: false,
  merge: false,
} as const;

type Outcome =
  | { code: string; line?: number }
  | { js: unknown; range: unknown }
  | { threw: string };

function value(doc: Document): unknown {
  try {
    return { value: doc.toJS() as unknown };
  } catch (err) {
    return { toJS: err instanceof Error ? err.name : "?" };
  }
}

function oracle(text: string): Outcome {
  try {
    const doc = parseDocument(text, {
      ...OPTIONS,
      lineCounter: new LineCounter(),
    });
    const first = doc.errors[0] ?? doc.warnings[0];
    if (first === undefined) return { js: value(doc), range: doc.range };
    const line = first.linePos?.[0].line;
    return line === undefined
      ? { code: first.code }
      : { code: first.code, line };
  } catch (err) {
    return { threw: err instanceof Error ? err.name : "?" };
  }
}

function firstError(text: string): Outcome {
  try {
    const r = firstErrorParse(text, new LineCounter());
    if (r.ok) return { js: value(r.doc), range: r.doc.range };
    return r.line === undefined
      ? { code: r.code }
      : { code: r.code, line: r.line };
  } catch (err) {
    return { threw: err instanceof Error ? err.name : "?" };
  }
}

const ch = fc.constantFrom;
// Every character is an escape (invisible-chars guard).
const special = ch(
  "\ufeff",
  "\u0085",
  "\u2028",
  "\u2029",
  "\x00",
  "\x07",
  "\x7f",
  "\ud800",
  "\udc00",
  "\ud83d\ude00",
  "\r",
  "\t",
  "\v",
  "\f",
  "\u00a0",
  "\u200b",
  "\ue000",
  "\uffff",
  "\ufffe",
);
const word = fc.oneof(
  ch("a", "b", "k", "x", "1", "-1", "0x1", ".nan", "~", "null", "true"),
  ch("NO", "<<", "a b", "a#b", "a:b", "@", "`", "%x"),
  special,
);
const indicator = ch(
  "[",
  "]",
  "{",
  "}",
  ",",
  ":",
  ": ",
  "- ",
  "? ",
  "#c",
  " #c",
  "&a ",
  "&b ",
  "*a",
  "*b",
  "!a ",
  "!!str ",
  "!<x> ",
  "!e!x ",
  "! ",
  "|",
  "|2",
  "|-",
  "|+",
  ">1-",
  ">\n",
  "|\n",
  '"',
  "'",
  '"q"',
  "'s'",
  '"a\\x41\\u00e9\\U0001F600"',
  '"\\q"',
  '"\\ud800"',
  "''''",
  '"a\nb"',
  "'a\n\nb'",
);
const space = ch(
  " ",
  "  ",
  "    ",
  "\t",
  " \t",
  "\n",
  "\r\n",
  "\r",
  "\n  ",
  "\n    ",
  "\n\t",
);
const marker = ch(
  "---\n",
  "--- ",
  "...\n",
  "... ",
  "---",
  "...",
  "%YAML 1.2\n",
  "%YAML 1.1\n",
  "%YAML 2.0\n",
  "%YAML 1.2 x\n",
  "%YAML\n",
  "%TAG ! !x\n",
  "%TAG !e! tag:x,2000:\n",
  "%TAG !e!\n",
  "%FOO bar\n",
  "%\n",
  "% x\n",
  "--- |\n",
  "--- >\n",
  "--- # c\n",
  "--- [\n",
  "--- a: b\n",
);

const tokenTexts = fc
  .array(
    fc.oneof(
      { arbitrary: word, weight: 3 },
      { arbitrary: indicator, weight: 4 },
      { arbitrary: space, weight: 4 },
      { arbitrary: marker, weight: 1 },
    ),
    { minLength: 1, maxLength: 24 },
  )
  .map((parts) => parts.join(""));

const nested = fc.letrec<{ node: string }>((tie) => ({
  node: fc.oneof(
    { depthSize: "small" },
    word,
    fc
      .tuple(
        ch("[", "{"),
        fc.array(tie("node"), { maxLength: 4 }),
        ch(", ", ",", ",\n", "\n,", " , ", ": "),
        ch("]", "}", "", "]]", "}]", ")"),
      )
      .map(([open, items, sep, close]) => open + items.join(sep) + close),
    fc
      .tuple(
        fc.array(fc.tuple(tie("node"), tie("node")), { maxLength: 3 }),
        ch("\n", "\n  ", "\n    ", "\r\n", "\n\t"),
      )
      .map(([pairs, nl]) => pairs.map(([k, v]) => k + ": " + v).join(nl)),
    fc
      .tuple(
        fc.array(tie("node"), { maxLength: 3 }),
        ch("\n", "\n  ", "\n- ", "\r\n"),
      )
      .map(([items, nl]) => items.map((x) => "- " + x).join(nl)),
    fc.tuple(indicator, tie("node")).map(([i, n]) => i + n),
  ),
})).node;

const nestedTexts = fc
  .tuple(
    fc.option(marker, { nil: "" }),
    nested,
    fc.option(space, { nil: "" }),
    fc.option(
      fc.tuple(marker, nested).map(([m, n]) => m + n),
      { nil: "" },
    ),
  )
  .map((parts) => parts.join(""));

const deepTexts = fc
  .tuple(
    fc.integer({ min: 1, max: 300 }),
    ch("[", "{", "[{", "- ", "- [", "? ", "a:\n ", "&a [", "!t ["),
    ch("]", "}", "", "]}", "\n"),
    fc.boolean(),
  )
  .map(
    ([n, open, close, closed]) =>
      open.repeat(n) + "x" + (closed ? close.repeat(n) : close) + "\n",
  );

const lineAtom = fc.oneof(
  ch("a: 1", "- x", "k:", "  v", "    w", " odd", "\tt: 1", "? k", ": v"),
  ch("- - z", "a: b: c", "x", '"q"', "'s'", "*a", "&a x", "&a", "!t v"),
  ch("<<: *a", "<<: {a: 1}", "# c", "", "  ", "\t", "---", "...", "--- x"),
  ch("%YAML 1.2", "%TAG !e! tag:x:", "%FOO", "[a,", "  b]", "{a: [", "]}"),
  ch("k: |2", "k: |-", "k: >+", "k: |1+", "k: >2-", "k: |0", "k: |10"),
  ch("- |", "- >-", "   text", "  text", " text", "text", '"multi', ' line"'),
  ch("'multi", " line'", "? - a", "? |", ": - b", "- ? a", "  : b", "-", "?"),
  ch(":", "-\t- a", "k: \t v", "a:\tb", "\ufeffa: 1", "a: \ufeff"),
  ch("a\u0085b: 1", "\u2028", "a: \ud800", "k: !!binary aGk=", "k: !!int 1"),
  ch("k: !!map {}", "k: 2001-12-14", "k: 0o17", "k: 1_000", "k: .inf"),
  fc
    .tuple(ch("", "  ", "    ", " ", "\t"), word)
    .map(([indent, w]) => indent + w),
);

const lineTexts = fc
  .tuple(
    fc.array(lineAtom, { minLength: 1, maxLength: 14 }),
    ch("\n", "\n", "\n", "\r\n", "\r", "\n\r\n"),
    fc.boolean(),
    fc.boolean(),
  )
  .map(
    ([lines, nl, end, bom]) =>
      (bom ? "\ufeff" : "") + lines.join(nl) + (end ? nl : ""),
  );

const unicodeTexts = fc
  .array(
    fc.oneof(
      fc.string({ unit: "binary", maxLength: 6 }),
      indicator,
      space,
      special,
    ),
    { maxLength: 12 },
  )
  .map((parts) => parts.join(""));

describe("criterion 4, QE: the first-error parse equals parseDocument's first error on wider generators (yaml 2.9.1)", () => {
  const cases: [string, fc.Arbitrary<string>, number, number][] = [
    ["tokens with markers and special characters", tokenTexts, 10331, 4000],
    ["nested and mixed flow and block", nestedTexts, 10332, 3000],
    ["deep nesting up to 300 levels", deepTexts, 10333, 150],
    ["lines with BOM, CR, NEL, indicators", lineTexts, 10334, 4000],
    ["arbitrary UTF-16 with surrogates", unicodeTexts, 10335, 4000],
  ];
  for (const [name, arb, seed, numRuns] of cases) {
    it(`${String(numRuns)} texts: ${name} (seed ${String(seed)})`, () => {
      fc.assert(
        fc.property(arb, (text) => {
          expect(firstError(text)).toStrictEqual(oracle(text));
        }),
        { seed, numRuns },
      );
    }, 120_000);
  }
});
