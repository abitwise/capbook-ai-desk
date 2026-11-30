// CAP-103 criterion 4 (guard, never skipped): the first-error parse against
// yaml's own parseDocument (ADR-0001 "YAML parse work (P4)" part f, gf-arch65).
// For random small texts from the Architect's token alphabet and line
// alphabet, the code and line equal parseDocument(text, the fixed options)'s
// errors[0] ?? warnings[0]; for every text both accept, the toJS value and the
// document range are equal. parseDocument is the oracle, used only here.
// Seeds are recorded; each property runs 10000 texts in at most 120 s. A yaml
// upgrade re-runs this test with the calibration test (R-103-1: the
// composer's error callback is private).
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

// gf-arch65 fuzz.mjs ATOMS.
const ATOMS = [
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
  "&a ",
  "*a",
  "!a ",
  "!!str ",
  '"q"',
  "'s'",
  '"a\nb"',
  "|\n",
  ">\n",
  "a",
  "b",
  " ",
  "  ",
  "\t",
  "\n",
  "\n",
  "\r\n",
  "---\n",
  "...\n",
  "%YAML 1.2\n",
  "%TAG ! x\n",
  "%FOO\n",
  "\ufeff",
  "\\",
  "x: y\n",
  "  k: v\n",
  "<<: ",
  '"',
  "'",
  "@",
  "`",
  "%",
];

// gf-arch65 fuzz2.mjs LINES.
const LINES = [
  "a: 1",
  "- x",
  "  - y",
  "  k: v",
  "    deep: [1, 2]",
  "b:",
  "  \"q\": 'r'",
  "? k",
  ": v",
  "- [a",
  "]",
  "}",
  "{a: b}",
  "&x a: *x",
  "!t v",
  "c: |",
  "  text",
  "d: >-",
  "\tt: 1",
  'e: "multi',
  ' line"',
  "---",
  "...",
  "%YAML 1.2",
  "%TAG !e! tag:x,2000:",
  "# c",
  "",
  "x",
  '"x"',
  "- - z",
  "f: g: h",
  "  bad",
  " - odd",
  "<<: {a: 1}",
  "a: 1",
  "k: [x,",
  "  y]",
  "*x",
  "@x",
];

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
  const lineCounter = new LineCounter();
  try {
    const doc = parseDocument(text, { ...OPTIONS, lineCounter });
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

const tokenTexts = fc
  .array(fc.constantFrom(...ATOMS), { minLength: 1, maxLength: 14 })
  .map((parts) => parts.join(""));

const lineTexts = fc
  .tuple(
    fc.array(fc.constantFrom(...LINES), { minLength: 1, maxLength: 10 }),
    fc.integer({ min: 0, max: 9 }),
    fc.integer({ min: 0, max: 4 }),
  )
  .map(
    ([lines, crlf, end]) =>
      lines.join(crlf === 0 ? "\r\n" : "\n") + (end === 0 ? "" : "\n"),
  );

describe("criterion 4: the first-error parse equals parseDocument's first error (yaml 2.9.1)", () => {
  it("10000 texts from the token alphabet (seed 10301)", () => {
    fc.assert(
      fc.property(tokenTexts, (text) => {
        expect(firstError(text)).toStrictEqual(oracle(text));
      }),
      { seed: 10301, numRuns: 10000 },
    );
  }, 120_000);

  it("10000 texts from the line alphabet, about 10% CRLF and 80% with a final newline (seed 10302)", () => {
    let accepted = 0;
    fc.assert(
      fc.property(lineTexts, (text) => {
        const want = oracle(text);
        if ("js" in want) accepted++;
        expect(firstError(text)).toStrictEqual(want);
      }),
      { seed: 10302, numRuns: 10000 },
    );
    // Both accept a share of the texts, so the toJS and range half is exercised.
    expect(accepted).toBeGreaterThan(500);
  }, 120_000);
});
