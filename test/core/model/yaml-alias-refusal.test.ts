// CAP-075 criteria 1 and 5c: parseBook refuses every YAML alias, after the tag,
// merge-key and surrogate passes and before toJS (ADR-0001 "YAML aliases",
// gf-arch42 owner-approved, gf-arch43 order). Fixtures are source text.
import { describe, expect, it } from "vitest";
import { parseBook, stringifyBook } from "../../../src/core/model/yaml.js";

const B = String.fromCharCode(92);
const ALIAS = "YAML aliases (*name) are not allowed";

describe("parseBook refuses aliases (CAP-075 criterion 1)", () => {
  it.each([
    ["an alias as a map value", "a: &x 1\nb: *x\n", 2],
    ["an alias in a flow sequence on line 3", "a: &x 1\nb: 2\nc: [1, *x]\n", 3],
    ["two aliases: the first one's line", "a: &x 1\nb: *x\nc: *x\n", 2],
    ["an alias as a map key", "a: &k x\n? *k\n: 1\n", 2],
    ["an alias of an unresolved anchor", "a: *nope\n", 1],
  ])("refuses %s with the alias reason and its line", (_, text, line) => {
    expect(parseBook(text)).toEqual({ ok: false, reason: ALIAS, line });
  });

  it("accepts an anchor with no alias", () => {
    expect(parseBook("a: &x 1\nb: 2\n")).toEqual({
      ok: true,
      value: { a: 1, b: 2 },
    });
  });

  it("refuses the alias bomb at its first alias, expanding nothing", () => {
    const row = (name: string, of: string) =>
      `${name}: &${name} [${Array(10).fill(of).join(", ")}]\n`;
    const text =
      row("a", "1") + row("b", "*a") + row("c", "*b") + row("d", "*c");
    expect(parseBook(text)).toEqual({ ok: false, reason: ALIAS, line: 2 });
  });

  it("never carries the anchor name in the reason", () => {
    const result = parseBook("a: &secretname 1\nb: *secretname\n");
    expect(result.ok).toBe(false);
    expect(JSON.stringify(result)).not.toContain("secretname");
  });
});

describe("the alias pass runs after the other refusals (ADR-0001 order)", () => {
  it("gives the surrogate reason at line 1 when an alias follows (CAP-072 case)", () => {
    expect(parseBook(`"a": &x "${B}uD800"\n"b": *x\n`)).toEqual({
      ok: false,
      reason: "a string holds an unpaired surrogate escape",
      line: 1,
    });
  });

  it("gives the surrogate reason at line 3 when it comes after the alias (gf-arch43)", () => {
    expect(parseBook(`a: &v 1\nb: *v\nc: "${B}uD800"\n`)).toEqual({
      ok: false,
      reason: "a string holds an unpaired surrogate escape",
      line: 3,
    });
  });

  it("gives the tag reason at line 1 when an alias follows", () => {
    expect(parseBook("x: !!str &a v\ny: *a\n")).toEqual({
      ok: false,
      reason: "explicit YAML tags are not allowed",
      line: 1,
    });
  });

  it("gives the merge-key reason at line 3 when the merge key holds an alias", () => {
    expect(parseBook("b: &a {k: 1}\nc:\n  <<: *a\n")).toEqual({
      ok: false,
      reason: "merge keys (<<) are not allowed",
      line: 3,
    });
  });
});

describe("what the core writes still parses (criterion 5c)", () => {
  it("reads back an object holding one sub-object twice, with no anchor written", () => {
    const shared = { k: "v" };
    const text = stringifyBook({ first: shared, second: shared });
    expect(text).not.toMatch(/[&*]/);
    expect(parseBook(text)).toEqual({
      ok: true,
      value: { first: { k: "v" }, second: { k: "v" } },
    });
  });
});
