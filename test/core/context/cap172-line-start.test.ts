// CAP-172 (S166-3, ADR-0032 decision 6): outside a fence a line starts with an
// ASCII letter or digit, so no blank can hide a heading after it. Synthetic
// data only; the characters are built with String.fromCodePoint, never written.
import { describe, expect, it } from "vitest";
import type { Heads } from "../../../src/core/context/builders.js";
import { sectionText } from "../../../src/core/context/pack.js";
import { part, req } from "../../helpers/context-builders.js";

const HEADS: Heads = { policy: null, positions: null };
const BROKEN = {
  ok: false,
  errors: [
    {
      code: "INTERNAL_ERROR",
      message: "the core built a context pack that breaks its own rules",
    },
  ],
};
const check = (body: string) => sectionText(req("task", part(body)), HEADS);
const accepted = (body: string) => ({
  ok: true,
  value: `<!-- capdesk:section id=task layer=task -->\n## Heading task\n\n${body}\n`,
});
/** `line` as the first, a later and the last line of a body. */
const placings = (line: string) => [
  `${line}\nEnd: x\n`,
  `Intro: x\n${line}\nEnd: x\n`,
  `Intro: x\n${line}\n`,
];

const STARTS = [0xa0, 0x3000, 0x34f, 0xc9, 0x1f916];
const hex = (cp: number) =>
  `U+${cp.toString(16).toUpperCase().padStart(4, "0")}`;

describe("criterion 1: refused", () => {
  it.each(STARTS.map((cp) => [hex(cp), String.fromCodePoint(cp)]))(
    "a line led by %s, bare and after `- `",
    (_, c) => {
      for (const line of [`${c}## Omitted`, `- ${c}## Omitted`]) {
        for (const body of placings(line)) expect(check(body)).toEqual(BROKEN);
      }
    },
  );

  it("a line led by any other character from U+0080 to U+FFFF", () => {
    const taken: string[] = [];
    for (let cp = 0x80; cp <= 0xffff; cp++) {
      if (check(`${String.fromCodePoint(cp)}x\n`).ok) taken.push(hex(cp));
    }
    expect(taken).toEqual([]);
  });
});

describe("criterion 2: still accepted, bytes unchanged", () => {
  const fenced = STARTS.map((cp) => `${String.fromCodePoint(cp)}## Omitted`);
  it.each([
    [
      "a closed fence that holds the five starts",
      `\`\`\`md\n${fenced.join("\n")}\n\`\`\``,
    ],
    ["the five characters later in a line", `- Name: ${fenced.join(" ")}`],
    ["a table row", "| a | b |"],
    ["an empty line", ""],
    ["a fixed line", "Not available: no policy version yet."],
  ])("%s", (_, line) => {
    for (const body of placings(line)) {
      expect(check(body)).toEqual(accepted(body));
    }
  });
});
