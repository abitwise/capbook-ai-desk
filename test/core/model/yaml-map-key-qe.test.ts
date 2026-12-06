// CAP-075 criterion 8 (K1), QE cap-075-qe4: every way a map key can be a list or
// map, beyond the 12-shape table, gives exactly the K1 refusal at the key node's
// line with no key text and no warning (Q1, Q2, red before K1). An older pass
// still wins when its hit comes later in the file than the K1 key (Q3, a guard:
// those files were refused the same way before K1). Q4 and Q5 are bounded
// properties: files whose keys are all scalars parse exactly as before (no false
// positive), and a list or map placed as a key anywhere is refused at its line.
// No shape here nests keys inside keys more than 3 deep, so nothing is slow
// before K1.
import fc from "fast-check";
import { stringify } from "yaml";
import { afterEach, describe, expect, it, vi } from "vitest";
import { parseBook } from "../../../src/core/model/yaml.js";

const K1 = { ok: false, reason: "a map key is a list or map" } as const;
const MARK = "ZZMARK";

afterEach(() => {
  vi.restoreAllMocks();
});

/** [text, the key node's line]; each key holds MARK, never a value. */
const MORE_SHAPES: [string, number][] = [
  // flow: a map key inside a flow map, a flow pair in a flow sequence
  [`{? {${MARK}: 1} : 1}\n`, 1],
  [`[ {${MARK}: 1}: b ]\n`, 1],
  [`[ x, ? [${MARK}] : b ]\n`, 1],
  [`{a: 1, [${MARK}]: 2}\n`, 1],
  [`{a: 1,\n [${MARK}]: 2}\n`, 2],
  [`{? [${MARK}]}\n`, 1],
  // implicit block keys
  [`[${MARK}]: 1\n`, 1],
  [`x: 1\n[${MARK}]: 1\n`, 2],
  [`{${MARK}: 1}: 2\n`, 1],
  [`[${MARK}]:\n`, 1],
  // keys in a sequence of maps
  [`- [${MARK}]: 1\n`, 1],
  [`- ? [${MARK}]\n  : 1\n`, 1],
  [`- a: 1\n  ? {${MARK}: 2}\n  : 3\n`, 2],
  [`a:\n  - b: 1\n  - ? [${MARK}]\n    : 2\n`, 3],
  // keys deep inside values
  [`{a: {b: {[${MARK}]: 1}}}\n`, 1],
  [`a:\n  b:\n    c:\n      ? - ${MARK}\n      : 1\n`, 4],
  // anchored collection keys (the anchor is accepted, the key is not)
  [`&k [${MARK}]: 1\n`, 1],
  [`? &k {${MARK}: 1}\n: 1\n`, 1],
  // a block list inside a block list as a key; an empty key value
  [`? - - ${MARK}\n: 1\n`, 1],
  [`? [${MARK}]\n`, 1],
  // the line counts directives, document markers, comments, CRLF and non-ASCII
  [`%YAML 1.2\n---\n? [${MARK}]\n: 1\n`, 3],
  [`---\n? [${MARK}]\n: 1\n...\n`, 2],
  [`# c\n\n? [${MARK}]\n: 1\n`, 3],
  [`x: 1\r\n? [${MARK}]\r\n: 1\r\n`, 2],
  ["\u00e9: 1\n\u{1f600}: 2\n" + `? [${MARK}]\n: 1\n`, 3],
  // two collection keys with equal text: K1 at the first, not a duplicate
  [`? [${MARK}]\n: 1\n? [${MARK}]\n: 2\n`, 1],
  // a merge-key look-alike inside a list key is a list key
  [`? [<<, ${MARK}]\n: 1\n`, 1],
];

describe("K1 completeness (QE)", () => {
  it("Q1: every further list or map key shape gives exactly K1 at the key node's line", () => {
    for (const [text, line] of MORE_SHAPES) {
      expect(parseBook(text), JSON.stringify(text)).toEqual({ ...K1, line });
    }
  });

  it("Q2: no result holds key text, and 0 process.emitWarning calls", () => {
    const spy = vi
      .spyOn(process, "emitWarning")
      .mockImplementation(() => undefined);
    for (const [text] of MORE_SHAPES) {
      expect(JSON.stringify(parseBook(text))).not.toContain(MARK);
    }
    expect(spy).not.toHaveBeenCalled();
  });
});

describe("K1 pass order across the file (QE guards)", () => {
  it("Q3: a later tag, merge key, surrogate, alias, duplicate key or parser error beats an earlier list key", () => {
    const key = `? [${MARK}]\n: 1\n`;
    expect(parseBook(`${key}b: !!str x\n`)).toEqual({
      ok: false,
      reason: "explicit YAML tags are not allowed",
      line: 3,
    });
    expect(parseBook(`${key}<<: {a: 1}\n`)).toEqual({
      ok: false,
      reason: "merge keys (<<) are not allowed",
      line: 3,
    });
    expect(parseBook(`${key}b: "\\uD800"\n`)).toEqual({
      ok: false,
      reason: "a string holds an unpaired surrogate escape",
      line: 3,
    });
    expect(parseBook(`${key}b: &x 1\nc: *x\n`)).toEqual({
      ok: false,
      reason: "YAML aliases (*name) are not allowed",
      line: 4,
    });
    expect(parseBook(`${key}a: 1\na: 2\n`)).toEqual({
      ok: false,
      reason: "a key appears twice in one map",
      line: 4,
    });
    expect(parseBook(`${key}---\nb: 1\n`)).toEqual({
      ok: false,
      reason: "the file holds more than one YAML document",
      line: 3,
    });
    expect(parseBook(`${key}  bad: indent\n`)).toMatchObject({
      ok: false,
      reason: "the file is not valid YAML",
    });
    // A tag on the collection key itself, and an alias used as a key.
    expect(parseBook(`? !!seq [${MARK}]\n: 1\n`)).toEqual({
      ok: false,
      reason: "explicit YAML tags are not allowed",
      line: 1,
    });
    expect(parseBook(`a: &x [1]\n? *x\n: 1\n`)).toEqual({
      ok: false,
      reason: "YAML aliases (*name) are not allowed",
      line: 2,
    });
    // A block scalar key that reads like a list is a scalar key.
    expect(parseBook("? |\n  [a]\n: 1\n")).toEqual({
      ok: true,
      value: { "[a]\n": 1 },
    });
  });
});

type Tree = string | number | boolean | null | Tree[] | { [k: string]: Tree };

/** Small trees whose map keys are plain lowercase words, values any JSON. */
const tree: fc.Arbitrary<Tree> = fc.letrec<{ t: Tree }>((tie) => ({
  t: fc.oneof(
    { depthSize: "small", withCrossShrink: true },
    fc.oneof(
      fc.stringMatching(/^[a-z ]{0,6}$/),
      fc.integer({ min: -1000, max: 1000 }),
      fc.boolean(),
      fc.constant(null),
    ),
    fc.array(tie("t"), { maxLength: 3 }),
    fc.dictionary(fc.stringMatching(/^[a-z]{1,4}$/), tie("t"), {
      maxKeys: 3,
    }),
  ),
})).t;

/** yaml's own writer, flow style on one line, so the line arithmetic holds. */
const ONE_LINE = {
  collectionStyle: "flow",
  aliasDuplicateObjects: false,
  lineWidth: 0,
  minContentWidth: 0,
} as const;

const collection = tree.filter((t) => typeof t === "object" && t !== null);

describe("K1 properties (QE, bounded)", () => {
  it("Q4: a file whose keys are all scalars parses to its value, in flow and block style", () => {
    fc.assert(
      fc.property(tree, fc.boolean(), (value, flow) => {
        const text = stringify(value, {
          collectionStyle: flow ? "flow" : "block",
          aliasDuplicateObjects: false,
        });
        expect(parseBook(text)).toEqual({ ok: true, value });
      }),
      { numRuns: 300 },
    );
  });

  it("Q5: a list or map as a key, after n scalar lines and inside m nested maps, is K1 at line n + m + 1", () => {
    fc.assert(
      fc.property(
        collection,
        fc.nat({ max: 4 }),
        fc.nat({ max: 3 }),
        tree,
        (key, n, m, after) => {
          const flowKey = stringify(key, ONE_LINE).trimEnd();
          let text = "";
          for (let i = 0; i < n; i++) text += `s${String(i)}: 1\n`;
          for (let i = 0; i < m; i++)
            text += `${"  ".repeat(i)}m${String(i)}:\n`;
          const pad = "  ".repeat(m);
          const value = stringify({ v: after }, ONE_LINE).trimEnd();
          text += `${pad}? ${flowKey}\n${pad}: ${value}\n`;
          expect(parseBook(text)).toEqual({ ...K1, line: n + m + 1 });
        },
      ),
      { numRuns: 300 },
    );
  });
});
