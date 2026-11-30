// CAP-075 QE (cap-075-qe): parseBook's alias refusal across YAML forms and the
// refusal order (ADR-0001 "YAML aliases (gf-arch42)", owner-approved 2026-11-29;
// "(gf-arch43, correction)": tag or merge key, then surrogate, then the first
// alias). Fixtures are synthetic source text.
import { describe, expect, it } from "vitest";
import { parseBook } from "../../../src/core/model/yaml.js";

const B = String.fromCharCode(92);
const ALIAS = "YAML aliases (*name) are not allowed";
const refused = (line: number) => ({ ok: false, reason: ALIAS, line });

describe("parseBook refuses an alias in every form", () => {
  it.each([
    ["an implicit key", "a: &k x\n*k : 1\n", 2],
    ["a flow map value", "a: &x 1\nb: {c: *x}\n", 2],
    ["a flow map key", "a: &x 1\nb: {*x : 2}\n", 2],
    ["a flow sequence item", "a: &x 1\nb: [1, 2, *x]\n", 2],
    [
      "a flow sequence item on its own line",
      "a: &x 1\nb: [\n  1,\n  *x\n]\n",
      4,
    ],
    [
      "deep nesting",
      "a: &x 1\nb:\n  c:\n    d:\n      - e:\n          - [f, {g: *x}]\n",
      6,
    ],
    ["an alias to a scalar", "a: &x hello\nb: *x\n", 2],
    ["an alias to a map", "a: &x {k: v}\nb: *x\n", 2],
    ["an alias to a list", "a: &x [1, 2]\nb: *x\n", 2],
    ["an undefined alias on line 2", "a: 1\nb: *nope\n", 2],
    ["an alias to an anchored key", "&k a: 1\nb: *k\n", 2],
    ["a top-level alias", "*x\n", 1],
    ["a self-referential alias", "a: &x [1, *x]\n", 1],
    ["an alias in a CRLF file", "a: &x 1\r\nb: 2\r\nc: *x\r\n", 3],
    ["an alias after a byte order mark", "\uFEFFa: &x 1\nb: *x\n", 2],
  ])("refuses %s", (_, text, line) => {
    expect(parseBook(text)).toEqual(refused(line));
  });

  it("an alias in a second document gets the multi-document reason first", () => {
    expect(parseBook("a: &x 1\n---\nb: *x\n")).toEqual({
      ok: false,
      reason: "the file holds more than one YAML document",
      line: 2,
    });
  });

  it.each([
    ["an anchor on a key", "&k a: 1\nb: 2\n", { a: 1, b: 2 }],
    ["an anchor on a map", "a: &m {k: v}\n", { a: { k: "v" } }],
    [
      "a star or ampersand inside quotes",
      'a: "*x"\nb: "&x"\n',
      { a: "*x", b: "&x" },
    ],
    ["a star in a comment", "a: 1 # *x\n", { a: 1 }],
    ["a star in a block scalar", "a: |\n  *x\n", { a: "*x\n" }],
  ])("accepts %s (nothing is an alias)", (_, text, value) => {
    expect(parseBook(text)).toEqual({ ok: true, value });
  });

  it("holds no anchor name in the reason for a key, flow or deep alias", () => {
    for (const text of [
      "a: &ZZMARKk x\n*ZZMARKk : 1\n",
      "a: &ZZMARKf 1\nb: {c: [*ZZMARKf]}\n",
      "a: 1\nb: *ZZMARKundefined\n",
    ]) {
      expect(JSON.stringify(parseBook(text))).not.toContain("ZZMARK");
    }
  });
});

describe("refusal order: tag or merge key, then surrogate, then alias", () => {
  it("a core tag after the alias wins, at its own line", () => {
    expect(parseBook("a: &x 1\nb: *x\nc: !!str v\n")).toEqual({
      ok: false,
      reason: "explicit YAML tags are not allowed",
      line: 3,
    });
  });

  it("a merge key after the alias wins, at its own line", () => {
    expect(parseBook("x: &a 1\ny: *a\nc:\n  <<: {k: 1}\n")).toEqual({
      ok: false,
      reason: "merge keys (<<) are not allowed",
      line: 4,
    });
  });

  it("a merge key whose value is the alias gives the merge reason", () => {
    expect(parseBook("b: &a {k: 1}\n<<: *a\n")).toEqual({
      ok: false,
      reason: "merge keys (<<) are not allowed",
      line: 2,
    });
  });

  it("a surrogate after the alias wins over the alias", () => {
    expect(parseBook(`a: &v 1\nb: *v\nc: d\ne: "${B}uDC00"\n`)).toEqual({
      ok: false,
      reason: "a string holds an unpaired surrogate escape",
      line: 4,
    });
  });

  it("a merge key after both the alias and the surrogate wins over both", () => {
    expect(
      parseBook(`a: &v 1\nb: *v\nc: "${B}uD800"\nd:\n  <<: {k: 1}\n`),
    ).toEqual({
      ok: false,
      reason: "merge keys (<<) are not allowed",
      line: 5,
    });
  });
});
