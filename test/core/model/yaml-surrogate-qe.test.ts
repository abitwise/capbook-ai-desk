// CAP-072 QE (cap-072-qe): parseBook's unpaired-surrogate refusal across YAML
// forms, escape kinds and refusal order (ADR-0001 "YAML strings", gf-arch37;
// R-066-1). Every fixture holds the backslash escape as source text, never a raw
// lone surrogate, except the one case that pins a code-built string.
import { describe, expect, it } from "vitest";
import { parseBook } from "../../../src/core/model/yaml.js";

const B = String.fromCharCode(92);
const REASON = "a string holds an unpaired surrogate escape";
const refused = (line: number) => ({ ok: false, reason: REASON, line });

describe("parseBook refuses a lone surrogate in every collection form", () => {
  it.each([
    ["a block map value", `"z": 1\n"a": "x${B}uD83D"\n`, 2],
    ["a block list item", `- "ok"\n- "x${B}uD83D"\n`, 2],
    ["a flow map key", `{"k${B}uD83D": 1}\n`, 1],
    [
      "a flow map key on line 2",
      `"a": 1\n"b": {"ok": 1, "k${B}uD83D": 1}\n`,
      2,
    ],
    ["a flow list item", `"a": ["ok", "x${B}uDC00"]\n`, 1],
    [
      "a flow list item on its own line",
      `"a": [\n  "ok",\n  "x${B}uDC00"\n]\n`,
      3,
    ],
    ["a value under a non-string key", `1: "${B}uD800"\n`, 1],
    ["a value after a document start marker", `---\n"a": "${B}uD800"\n`, 2],
  ])("refuses %s", (_, text, line) => {
    expect(parseBook(text)).toEqual(refused(line));
  });
});

describe("parseBook names the offending scalar's line", () => {
  it("names the anchor line, not the alias line", () => {
    expect(parseBook(`"z": 1\n"a": &x "${B}uD800"\n"b": *x\n`)).toEqual(
      refused(2),
    );
  });

  it("names the first of two offending scalars", () => {
    expect(parseBook(`"a": 1\n"b": "${B}uD800"\n"c": "${B}uDC00"\n`)).toEqual(
      refused(2),
    );
  });

  it("names line 4 for a lone surrogate at the end of a 5000-character string", () => {
    const text = `"z": 1\n"y": 2\n"x": 3\n"a": "${"y".repeat(5000)}${B}uDBFF"\n`;
    expect(parseBook(text)).toEqual(refused(4));
  });

  it("names the scalar's first line when the escape sits on a later line of a multi-line string", () => {
    expect(parseBook(`"a": "first\n  second\n  x${B}uD83D"\n`)).toEqual(
      refused(1),
    );
  });

  it("refuses an 8-digit escape of a low surrogate", () => {
    expect(parseBook(`"a": "${B}U0000DFFF"\n`)).toEqual(refused(1));
  });

  it("refuses a code-built string that holds a raw lone surrogate", () => {
    const raw = `"a": "${String.fromCharCode(0xd800)}"\n`;
    expect(parseBook(raw)).toEqual(refused(1));
  });
});

describe("parseBook accepts text where no escape applies or the pair is whole", () => {
  it.each([
    ["a plain value", `"a": x${B}uD83D\n`, { a: `x${B}uD83D` }],
    ["a plain key", `k${B}uD83D: 1\n`, { [`k${B}uD83D`]: 1 }],
    ["a single-quoted value", `"a": 'x${B}uD83D'\n`, { a: `x${B}uD83D` }],
    ["a literal block scalar", `"a": |\n  x${B}uD83D\n`, { a: `x${B}uD83D\n` }],
    ["a folded block scalar", `"a": >\n  x${B}uD83D\n`, { a: `x${B}uD83D\n` }],
    ["comments", `# ${B}uD83D\n"a": 1 # ${B}uDC00\n`, { a: 1 }],
    [
      "x escapes",
      `"a": "${B}x41${B}xff"\n`,
      { a: `A${String.fromCharCode(0xff)}` },
    ],
    [
      "the named escapes",
      `"a": "${B}N${B}_${B}L${B}P${B}0${B}e"\n`,
      { a: String.fromCharCode(0x85, 0xa0, 0x2028, 0x2029, 0, 0x1b) },
    ],
    [
      "a pair joined across an escaped line break",
      `"a": "${B}uD83D${B}\n  ${B}uDE00"\n`,
      { a: "\u{1f600}" },
    ],
  ])("accepts %s", (_, text, value) => {
    expect(parseBook(text)).toEqual({ ok: true, value });
  });

  it("refuses a pair split by a line fold, which joins with a space", () => {
    expect(parseBook(`"a": "${B}uD83D\n  ${B}uDE00"\n`)).toEqual(refused(1));
  });

  it("refuses a reversed pair (low then high)", () => {
    expect(parseBook(`"a": "${B}uDE00${B}uD83D"\n`)).toEqual(refused(1));
  });
});

describe("parseBook refusal order: parse errors, then tag and merge key, then surrogate", () => {
  it.each([
    [
      "an explicit tag on the same scalar",
      `"a": !!str "${B}uD800"\n`,
      { reason: "explicit YAML tags are not allowed", line: 1 },
    ],
    [
      "a merge key after an earlier surrogate",
      `"a": "${B}uD800"\n<<: {"b": 1}\n`,
      { reason: "merge keys (<<) are not allowed", line: 2 },
    ],
    [
      "a nested merge key after an earlier surrogate",
      `"a": "${B}uD800"\n"m": {<<: {"b": 1}}\n`,
      { reason: "merge keys (<<) are not allowed", line: 2 },
    ],
    [
      "a duplicate key after an earlier surrogate",
      `"a": "${B}uD800"\n"a": 1\n`,
      { reason: "a key appears twice in one map", line: 2 },
    ],
    [
      "a syntax error after an earlier surrogate",
      `"a": "${B}uD800"\n"b": [\n`,
      { reason: "the file is not valid YAML", line: 3 },
    ],
    [
      "a second document holding the surrogate",
      `"a": 1\n---\n"b": "${B}uD800"\n`,
      { reason: "the file holds more than one YAML document", line: 2 },
    ],
  ])("lets %s win", (_, text, want) => {
    expect(parseBook(text)).toEqual({ ok: false, ...want });
  });

  it("never carries file text in the reason", () => {
    const r = parseBook(`"a": "secret-${B}uD800"\n`);
    expect(r.ok).toBe(false);
    expect(!r.ok && r.reason).toBe(REASON);
    expect(JSON.stringify(r)).not.toContain("secret");
  });
});
