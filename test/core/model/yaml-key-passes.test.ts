// CAP-093 (ADR-0001 "YAML pass order" steps 4 and 9, "YAML duplicate keys (R2)"
// and "YAML map keys (K1, K2)"): parseBook's own duplicate-key pass replaces
// yaml's quadratic uniqueKeys check, and two keys of one map that read as the
// same JS key are refused after K1. Red at the branch base: C2 (the declared
// precedence class), C5, the K2 half of C10 and C11 (empty keys, gf-arch59).
// Guards, green at the base: C1, C6, C7, C9 and the duplicate half of C10.
// Reasons are pinned as literals, never imported from src.
import { describe, expect, it } from "vitest";
import { parseBook, stringifyBook } from "../../../src/core/model/yaml.js";

const DUP = "a key appears twice in one map";
const K2 = "two keys in one map read as the same key";
const TAG = "explicit YAML tags are not allowed";

const refused = (reason: string, line: number) => ({
  ok: false,
  reason,
  line,
});

const DUPLICATES: [string, number][] = [
  ["a: 1\na: 2\n", 2],
  ['a: 1\n"a": 2\n', 2],
  ["true: a\nTrue: b\n", 2],
  ["~: a\nnull: b\n", 2],
  ["-0: a\n0: b\n", 2],
  ["0x10: a\n16: b\n", 2],
  ["1.0: a\n1: b\n", 2],
  ["9007199254740993: a\n9007199254740992: b\n", 2],
  ["1e400: a\n.inf: b\n", 2],
  ['"a\\u0000": 1\n"a\\x00": 2\n', 2],
  ["a:\n  x: 1\n  x: 2\nb: 1\nb: 2\n", 3],
  ["b: 1\nb: 2\na:\n  x: 1\n  x: 2\n", 2],
  ["? # c\n  a\n: 1\n? # c\n  a\n: 2\n", 5],
  ["{a: 1,\n &q\n a: 2}\n", 3],
  ["- a: 1\n  a: 2\n", 2],
  ["? a\n? a\n", 2],
  ["? {a: 1, a: 2}\n: x\n", 1],
];

const K2_CLASHES: string[] = [
  '1: a\n"1": b\n',
  'true: a\n"true": b\n',
  '~: a\n"": b\n',
  ': a\n"": b\n',
  ".nan: a\n.NaN: b\n",
  '.nan: a\n"NaN": b\n',
  '-0: a\n"0": b\n',
  '0o10: a\n"8": b\n',
  '"1": a\n1.0: b\n',
  '1e3: a\n"1000": b\n',
  '.inf: a\n"Infinity": b\n',
  '-.inf: a\n"-Infinity": b\n',
];

describe("C1: duplicate keys keep yaml's reason and line (criterion 1, guard)", () => {
  it.each(DUPLICATES)(
    "%j gives the duplicate reason at line %i",
    (text, line) => {
      expect(parseBook(text)).toEqual(refused(DUP, line));
    },
  );

  it("pairs in a list are separate maps, and an aliased key is refused as an alias", () => {
    expect(parseBook("[a: 1, a: 2]\n")).toEqual({
      ok: true,
      value: [{ a: 1 }, { a: 2 }],
    });
    expect(parseBook("&a k: 1\n*a : 2\n")).toEqual(
      refused("YAML aliases (*name) are not allowed", 2),
    );
  });
});

describe("C2: any parser error or warning beats a duplicate (criterion 2, ADR-0001 exception (ii))", () => {
  it("a syntax error after a duplicate gives the syntax error", () => {
    expect(parseBook("a: 1\na: 2\nb: [\n")).toEqual(
      refused("the file is not valid YAML", 4),
    );
  });

  it("an unknown tag after a duplicate gives the tag reason", () => {
    expect(parseBook("a: 1\na: 2\nb: !foo x\n")).toEqual(refused(TAG, 3));
  });

  it("an unknown tag before a duplicate gives the tag reason", () => {
    expect(parseBook("a: !foo 1\na: 2\n")).toEqual(refused(TAG, 1));
  });

  it("a second document after a duplicate gives the multiple-documents reason", () => {
    expect(parseBook("a: 1\na: 2\n---\nc: 1\n")).toEqual(
      refused("the file holds more than one YAML document", 3),
    );
  });
});

describe("C5: keys that read as the same JS key are refused (criterion 5, K2)", () => {
  it.each(K2_CLASHES)("%j gives the K2 reason at line 2", (text) => {
    expect(parseBook(text)).toEqual(refused(K2, 2));
  });

  it("a nested map gives the K2 reason at the later key's line", () => {
    expect(parseBook('a:\n  1: x\n  "1": y\n')).toEqual(refused(K2, 3));
  });
});

describe("C6: look-alike keys that stay distinct in JS still parse (criterion 6, guard)", () => {
  it('~ and "null" are two keys', () => {
    expect(parseBook('~: a\n"null": b\n')).toEqual({
      ok: true,
      value: { "": "a", null: "b" },
    });
  });

  it('~ and "~" are two keys', () => {
    expect(parseBook('~: a\n"~": b\n')).toEqual({
      ok: true,
      value: { "": "a", "~": "b" },
    });
  });
});

describe("C7: pass order around K2 (criterion 7, guard)", () => {
  it("a duplicate beats an earlier K2 clash", () => {
    expect(parseBook('"1": a\n1: b\n"1": c\n')).toEqual(refused(DUP, 3));
  });

  it("a tag beats K2", () => {
    expect(parseBook("!!str 1: a\n1: b\n")).toEqual(refused(TAG, 1));
  });

  it("a surrogate beats K2", () => {
    expect(parseBook('1: a\n"1": b\n"x": "\\uD800"\n')).toEqual(
      refused("a string holds an unpaired surrogate escape", 3),
    );
  });

  it("K1 beats K2", () => {
    expect(parseBook('1: a\n"1": b\n? [c]\n: d\n')).toEqual(
      refused("a map key is a list or map", 3),
    );
  });
});

describe("C9: files the core writes still parse (criterion 9, guard)", () => {
  it("stringifyBook of K2 look-alike string keys parses back to the same value", () => {
    const value = { "1": 1, true: 2, "": 3, null: 4, NaN: 5 };
    expect(parseBook(stringifyBook(value))).toEqual({ ok: true, value });
  });
});

describe("C10: no key text in either reason (criterion 10)", () => {
  it("a duplicate key carrying ZZMARK", () => {
    const result = parseBook("ZZMARK: 1\nZZMARK: 2\n");
    expect(result).toEqual(refused(DUP, 2));
    expect(JSON.stringify(result)).not.toContain("ZZMARK");
  });

  it("a K2 clash whose values carry ZZMARK", () => {
    const result = parseBook('1: ZZMARK\n"1": ZZMARK\n');
    expect(result).toEqual(refused(K2, 2));
    expect(JSON.stringify(result)).not.toContain("ZZMARK");
  });
});

describe("C11: an empty duplicate key reports its key node's line (gf-arch59, ADR-0001 exception (3))", () => {
  it("C11a: an empty explicit key after ~ gives line 2", () => {
    expect(parseBook("~: 1\n?\n: 2\n")).toEqual(refused(DUP, 2));
  });

  it("C11b: two empty flow keys give line 2", () => {
    expect(parseBook("{a: 1,\n: 2,\n: 3}\n")).toEqual(refused(DUP, 2));
  });
});
