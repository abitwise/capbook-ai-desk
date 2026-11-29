// ADR-0001 gf-arch42 (CAP-010): parseBookNoAliases refuses every alias before any
// value is built, naming the alias's line; an anchor alone is accepted. parseBook
// keeps resolving aliases (config.yaml, state.yaml, instruments.yaml, positions).
import { describe, expect, it } from "vitest";
import { parseBook, parseBookNoAliases } from "../../../src/core/model/yaml.js";

const ALIAS = "YAML aliases (*name) are not allowed";

describe("parseBookNoAliases (ADR-0001 gf-arch42)", () => {
  it("refuses an alias with the fixed reason and the alias's line", () => {
    expect(parseBookNoAliases("a: &v [1, 2]\nb: 1\nc: *v\n")).toEqual({
      ok: false,
      reason: ALIAS,
      line: 3,
    });
  });

  it("accepts an anchor with no alias, and parseBook still resolves aliases", () => {
    expect(parseBookNoAliases("a: &v [1, 2]\nb: [1, 2]\n")).toEqual({
      ok: true,
      value: { a: [1, 2], b: [1, 2] },
    });
    expect(parseBook("a: &v [1]\nc: *v\n")).toEqual({
      ok: true,
      value: { a: [1], c: [1] },
    });
  });

  it("keeps a tag or merge-key refusal ahead of an alias", () => {
    expect(parseBookNoAliases("a: &v 1\nb: *v\nc: !foo 1\n")).toMatchObject({
      ok: false,
      reason: "explicit YAML tags are not allowed",
      line: 3,
    });
  });

  it("reports an unpaired surrogate inside an anchored node at the anchor, the first in document order", () => {
    const text = 'a: &v "\\uD800"\nb: *v\n';
    expect(parseBookNoAliases(text)).toEqual({
      ok: false,
      reason: "a string holds an unpaired surrogate escape",
      line: 1,
    });
    expect(parseBookNoAliases('a: &v 1\nb: *v\nc: "\\uD800"\n')).toEqual({
      ok: false,
      reason: ALIAS,
      line: 2,
    });
  });

  it("refuses an alias used as a key", () => {
    expect(parseBookNoAliases("a: &k x\n? *k\n: 1\n")).toMatchObject({
      ok: false,
      reason: ALIAS,
      line: 2,
    });
  });
});
