// CAP-172 QE (cap172-qe): the gaps cap172-line-start.test.ts leaves open. The
// characters that may lead a line are listed over all of Unicode, bare and after
// `- `, so a character let in only after `- `, or only past U+FFFF, is found, as
// is `* ` or a table row after `- `. And the refusal reaches the commands:
// `context` and `show` give no text. Synthetic data only; the characters are
// built with String.fromCodePoint, never written.
import { describe, expect, it } from "vitest";
import type { Heads } from "../../../src/core/context/builders.js";
import { sectionText } from "../../../src/core/context/pack.js";
import { makeBook } from "../../helpers/book.js";
import { AS_OF } from "../../helpers/compute-book.js";
import {
  builderOf,
  jsonWith,
  opt,
  part,
  req,
  ROLE,
} from "../../helpers/context-builders.js";

const HEADS: Heads = { policy: null, positions: null };
const LETTERS_AND_DIGITS = [
  ..."0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz",
];

/** The characters from U+0000 to `last` accepted in `before`, the character, `after`. */
function leads(before: string, after: string, last: number): string[] {
  const taken: string[] = [];
  for (let cp = 0; cp <= last; cp++) {
    if (cp === 0x0a) continue; // LF ends the line, so it leads none
    const c = String.fromCodePoint(cp);
    const body = `Intro: x\n${before}${c}${after}\n`;
    if (sectionText(req("task", part(body)), HEADS).ok) taken.push(c);
  }
  return taken;
}

describe("cap172-qe: the characters that may lead a line", () => {
  it.each([
    ["bare", ""],
    ["after `- `", "- "],
  ])(
    "over all of Unicode, %s: the 62 ASCII letters and digits, and no other",
    (_, before) => {
      expect(leads(before, "x", 0x10ffff)).toEqual(LETTERS_AND_DIGITS);
    },
  );

  it("before a space: `-` and `|` too, but after `- ` only letters and digits", () => {
    expect(leads("", " x", 0x7f).sort()).toEqual(
      [...LETTERS_AND_DIGITS, "-", "|"].sort(),
    );
    expect(leads("- ", " x", 0x7f)).toEqual(LETTERS_AND_DIGITS);
  });
});

describe("cap172-qe: a refused line start reaches neither command's output", () => {
  it.each([0xa0, 0x3000, 0x34f, 0xc9, 0x1f916])(
    "code point %i: context and show are the one INTERNAL_ERROR, with no text",
    async (cp) => {
      const line = `- ${String.fromCodePoint(cp)}## Omitted`;
      const builder = builderOf({
        sections: () => [req("task", part("x")), opt("a", [part(line)])],
      });
      const root = makeBook();
      for (const argv of [
        ["context", ROLE, "--workflow", "status", "--as-of", AS_OF],
        ["show", "part:a@0123456789abcdef", "--as-of", AS_OF],
      ]) {
        const r = await jsonWith([builder], root, argv);
        expect(r.code).toBe(1);
        expect(r.body.errors).toEqual([
          {
            code: "INTERNAL_ERROR",
            message: "the core built a context pack that breaks its own rules",
          },
        ]);
        expect(r.body.data).toEqual({});
      }
    },
  );
});
