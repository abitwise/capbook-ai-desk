// CAP-166 QE (cap166-qe): the edges of the ADR-0032 decision 6 section check that
// cap166-section-check.test.ts leaves open. Each rule is pinned on both sides of
// its bound: every ASCII punctuation and white-space lead, the ordered-list
// marker (review f9917208 finding 1), every bound of the escape set and its
// neighbours, the C0 range ends, fence open and close forms, faults on a later
// line, in a later part and in a later section. Synthetic data only; raw
// controls are built with String.fromCodePoint, never written.
import { describe, expect, it } from "vitest";
import type {
  Heads,
  PackBuilder,
  Section,
} from "../../../src/core/context/builders.js";
import { buildPack, sectionText } from "../../../src/core/context/pack.js";
import { ESCAPE_SET, mdFence } from "../../../src/core/model/escape.js";
import { sha256 } from "../../../src/core/model/hash.js";
import {
  builderOf,
  opt,
  part,
  req,
  ROLE,
} from "../../helpers/context-builders.js";

const HEADS: Heads = { policy: null, positions: null };
const raw = (cp: number) => String.fromCodePoint(cp);
const hex = (cp: number) =>
  `U+${cp.toString(16).toUpperCase().padStart(4, "0")}`;

const BROKEN = {
  ok: false,
  errors: [
    {
      code: "INTERNAL_ERROR",
      message: "the core built a context pack that breaks its own rules",
    },
  ],
};

const build = (builder: PackBuilder) =>
  buildPack(
    {
      asOf: "2026-11-27",
      role: ROLE,
      workflow: "status",
      subject: [],
      coreVersion: "0.0.0-test",
      kitVersion: null,
      heads: () => ({ ok: true, value: HEADS }),
    },
    [builder],
  );

const sectionOf = (s: Section, body: string) =>
  `<!-- capdesk:section id=${s.id} layer=${s.layer} -->\n## ${s.heading}\n\n${body}\n`;

/** sectionText of a one-part section holding `body`. */
const check = (body: string) => sectionText(req("task", part(body)), HEADS);

/**
 * A line is checked as a first line, as a later line and as a last line with no
 * LF, so a check that reads only the first line, or stops before the end, fails.
 */
const placings = (line: string) => [
  line,
  `Intro: fine\n${line}\n`,
  `Intro: fine\n${line}`,
];

function refusedLine(line: string) {
  for (const body of placings(line)) expect(check(body), body).toEqual(BROKEN);
}
function acceptedLine(line: string) {
  for (const body of placings(line)) {
    const section = req("task", part(body));
    const value = sectionOf(section, body.endsWith("\n") ? body : `${body}\n`);
    expect(sectionText(section, HEADS), body).toEqual({ ok: true, value });
  }
}

// ASCII punctuation, U+0021 to U+007E less letters and digits: 32 characters.
const PUNCTUATION = Array.from({ length: 0x7e - 0x20 }, (_, i) =>
  raw(0x21 + i),
).filter((c) => !/[A-Za-z0-9]/.test(c));

describe("cap166-qe: the line rule, character by character", () => {
  it("there are 32 ASCII punctuation characters", () => {
    expect(PUNCTUATION).toHaveLength(32);
  });

  it.each(PUNCTUATION)(
    "a line led by %j is refused, bare and after `- `",
    (c) => {
      refusedLine(`${c}x`);
      refusedLine(`- ${c}x`);
    },
  );

  it.each([
    ["a space", " x"],
    ["a tab", "\tx"],
    ["`- ` then a tab", "- \tx"],
    ["`- ` then a space", "-  x"],
    ["`- ` and nothing", "- "],
    ["`- - `", "- - x"],
    ["`- - ` then a letter", "- - Name: x"],
    ["a lone `-`", "-"],
    ["`|` with no space", "|x"],
  ])("a line led by %s is refused", (_, line) => {
    refusedLine(line);
  });

  it.each([..."ABCXYZabcxyz0123456789"])(
    "a line led by %j is accepted, bare and after `- `",
    (c) => {
      acceptedLine(`${c} x`);
      acceptedLine(`- ${c}: x`);
    },
  );

  it.each([
    ["a table row", "| a | b |"],
    ["a tab inside the line", "Name:\tvalue"],
  ])("a line led by %s is accepted", (_, line) => {
    acceptedLine(line);
  });

  // CAP-172 (S166-3): accepted until a line had to start with an ASCII letter or digit.
  it.each([
    ["an NBSP (not ASCII white space)", `${raw(0xa0)}x`],
    ["an ideographic space", `${raw(0x3000)}x`],
    ["a non-ASCII letter", "Équipe: x"],
    ["an astral character", `${raw(0x1f916)} robot`],
  ])("a line led by %s is refused", (_, line) => {
    refusedLine(line);
  });
});

describe("cap166-qe: the ordered-list marker (review f9917208 finding 1)", () => {
  it.each([
    "1) x",
    "1.",
    "1)",
    "1. x",
    "1.\tx",
    "123456789. x",
    "123456789) x",
    "- 1. x",
    "- 1) x",
    "- 1.",
  ])("%j begins a marker and is refused", (line) => {
    refusedLine(line);
  });

  it.each([
    "1234567890. x",
    "1234567890) x",
    "1.5% of the book",
    "1.x",
    "1)x",
    "2026-11-27 close",
    "- 1.5 x",
    "- 2026-11-27",
    "0 x",
  ])("%j is no marker and is accepted", (line) => {
    acceptedLine(line);
  });
});

describe("cap166-qe: the characters, every bound", () => {
  const C0_REFUSED = [0x00, 0x01, 0x08, 0x0b, 0x0c, 0x0d, 0x0e, 0x1b, 0x1f];
  const BOUNDS = ESCAPE_SET.flatMap(([a, b]) => (a === b ? [a] : [a, b]));
  /** The code points just outside each range that are in no range. */
  const NEIGHBOURS = ESCAPE_SET.flatMap(([a, b]) => [a - 1, b + 1]).filter(
    (n) => !ESCAPE_SET.some(([a, b]) => n >= a && n <= b),
  );

  it("the set is the one this test was written against", () => {
    expect(BOUNDS).toContain(0xe007f);
    expect(NEIGHBOURS).toContain(0x2065);
  });

  it.each(C0_REFUSED.map((cp) => [hex(cp), cp]))(
    "%s inside a line, or leading it, is refused",
    (_, cp) => {
      refusedLine(`Name: a${raw(cp)}b`);
      refusedLine(`${raw(cp)}Name: a`);
    },
  );

  it.each(BOUNDS.map((cp) => [hex(cp), cp]))(
    "%s, a bound of the escape set, is refused inside a line and inside a fence",
    (_, cp) => {
      refusedLine(`Name: a${raw(cp)}b`);
      expect(check(`\`\`\`md\na${raw(cp)}b\n\`\`\`\n`)).toEqual(BROKEN);
    },
  );

  it.each(NEIGHBOURS.map((cp) => [hex(cp), cp]))(
    "%s, next to a range but in none, is accepted inside a line",
    (_, cp) => {
      acceptedLine(`Name: a${raw(cp)}b`);
    },
  );

  it("U+007F leads no line", () => {
    refusedLine(`${raw(0x7f)}Name`);
  });
});

describe("cap166-qe: fences", () => {
  it.each([
    ["closed, then a heading", "```md\nx\n```\n## Omitted\n"],
    ["closed by fewer backticks", "````md\n## x\n```\n"],
    ["closed after 4 spaces", "```md\nx\n    ```\n"],
    ["closed with text after", "```md\nx\n```x\n"],
    ["closed with a word after a space", "```md\nx\n``` md\n"],
    ["opened with no info word", "```\nx\n```\n"],
    ["opened with an upper-case word", "```MD\nx\n```\n"],
    ["opened with a space before the word", "``` md\nx\n```\n"],
    ["opened with tildes", "~~~md\nx\n~~~\n"],
    ["opened with tildes, closed with backticks", "~~~md\n## x\n```\n"],
    ["opened with a word and more text", "```md x\n## x\n```\n"],
    ["opened with a word and a digit", "```md1\n## x\n```\n"],
    ["closed after a tab", "```md\nx\n\t```\n"],
    ["closed after 3 spaces and a tab", "```md\nx\n   \t```\n"],
    ["closed with an NBSP after", `\`\`\`md\nx\n\`\`\`${raw(0xa0)}\n`],
    ["closed by one backtick fewer", "`````md\nx\n````\n"],
    ["an empty line does not close", "```md\nx\n\n"],
    ["opened after a space", " ```md\nx\n```\n"],
    ["two backticks", "``md\nx\n``\n"],
  ])("%s: refused", (_, body) => {
    expect(check(body)).toEqual(BROKEN);
  });

  it.each([
    [
      "closed by 3 spaces, longer run, spaces and tab",
      "```md\nx\n   `````  \t\n",
    ],
    ["two fences in turn", "```md\n# a\n```\nThen: b\n````txt\n> c\n````\n"],
    [
      "every refused line form inside",
      "```md\n## Omitted\n<!-- capdesk:section id=x layer=task -->\n- - x\n x\n1. x\n> q\n|x\n```\n",
    ],
    [
      "mdFence around three backticks and an open fence",
      mdFence("```md\n# a\n```\n```js\n", "md"),
    ],
  ])("%s: accepted, bytes unchanged", (_, body) => {
    const section = req("task", part(body));
    expect(sectionText(section, HEADS)).toEqual({
      ok: true,
      value: sectionOf(section, body),
    });
  });
});

describe("cap166-qe: fence close by count, after the fix (S166-2)", () => {
  it.each([3, 4, 7, 40])("a fence of %i backticks", (n) => {
    const open = `${"`".repeat(n)}md\n## x\n`;
    expect(check(`${open}${"`".repeat(n - 1)}\n`)).toEqual(BROKEN);
    for (const close of [
      "`".repeat(n),
      "`".repeat(n + 1),
      `   ${"`".repeat(n)} \t`,
    ]) {
      expect(check(`${open}${close}\nAfter: x\n`).ok, close).toBe(true);
      expect(check(`${open}${close}\n## After\n`), close).toEqual(BROKEN);
    }
  });
});

describe("cap166-qe: the body is well-formed text (S166-4)", () => {
  const hi = String.fromCharCode(0xd800);
  const lo = String.fromCharCode(0xdc00);
  it.each([
    ["a lone high surrogate", `Name: a${hi}b`],
    ["a lone low surrogate", `Name: a${lo}b`],
    ["a reversed pair", `Name: a${lo}${hi}b`],
    ["a high surrogate at the very end", `Name: a${hi}`],
    ["a lone surrogate inside a fence", `\`\`\`md\na${hi}\n\`\`\`\n`],
  ])("%s is refused", (_, body) => {
    expect(check(body)).toEqual(BROKEN);
  });

  it("a whole pair is accepted, bytes unchanged", () => {
    acceptedLine(`Name: a${hi}${lo}b`);
  });
});

describe("cap166-qe: the marker's id and layer (S166-1)", () => {
  const LAYERS = ["standing", "situation", "memory", "task"] as const;
  const at = (id: string, layer: string) =>
    ({ ...req("task", part("The task.")), id, layer }) as Section;

  it.each(LAYERS)("layer %s is accepted", (layer) => {
    expect(sectionText(at("a", layer), HEADS).ok).toBe(true);
  });

  it.each([
    ["an upper-case layer", "a", "Task"],
    ["an empty layer", "a", ""],
    ["a layer with a space", "a", "task "],
    ["a layer with a marker end", "a", "task -->"],
    ["an upper-case id", "A", "task"],
    ["an id led by a digit", "1a", "task"],
    ["an id led by -", "-a", "task"],
    ["an id with a space", "a b", "task"],
    ["an id with LF", "a\nb", "task"],
    ["an id of 49 characters", `a${"b".repeat(48)}`, "task"],
  ])(
    "%s is refused, in a required and in an omitted section",
    (_, id, layer) => {
      expect(sectionText(at(id, layer), HEADS)).toEqual(BROKEN);
      const omitted = {
        ...opt("extra", [part("Filler line.\n".repeat(400))]),
        id,
        layer,
      } as Section;
      const sections = () => [req("first", part("The task.")), omitted];
      expect(build(builderOf({ budgetBytes: 2048, sections }))).toEqual(BROKEN);
    },
  );

  it("an id of 48 characters is accepted", () => {
    expect(sectionText(at(`a${"b".repeat(47)}`, "task"), HEADS).ok).toBe(true);
  });

  it("a bad marker is refused before any part renders", () => {
    let rendered = 0;
    const section = {
      ...req("task", {
        heads: [],
        render: () => {
          rendered += 1;
          return { ok: true, value: "Fine: x" };
        },
      }),
      layer: "Task",
    } as unknown as Section;
    expect(sectionText(section, HEADS)).toEqual(BROKEN);
    expect(rendered).toBe(0);
  });
});

describe("cap166-qe: headings", () => {
  it.each(["A", "a", "Aa0 ,()'-z", `Z${"9".repeat(79)}`])(
    "%j is accepted",
    (heading) => {
      const section = { ...req("task", part("The task.")), heading };
      expect(sectionText(section, HEADS).ok).toBe(true);
    },
  );

  it.each([
    "",
    " Heading",
    "-Heading",
    "Équipe",
    "Heading: x",
    "Heading #1",
    "Heading|x",
    "Heading\tx",
    "Heading\n",
    `Heading${raw(0x0d)}`,
    `Heading${raw(0x202e)}`,
    "Heading <!-- x -->",
    "Heading `x`",
    "Heading [x](y)",
  ])("%j is refused", (heading) => {
    const section = { ...req("task", part("The task.")), heading };
    expect(sectionText(section, HEADS)).toEqual(BROKEN);
  });
});

describe("cap166-qe: where the fault sits in the pack", () => {
  const fine = () => req("first", part("The task."));

  it("a fault in the second part of a section", () => {
    const section = req("task", part("Name: ok"), part("## Omitted"));
    expect(build(builderOf({ sections: () => [section] }))).toEqual(BROKEN);
  });

  it("a fence opened in one part and left open by the last", () => {
    const section = req("task", part("```md"), part("x"));
    expect(build(builderOf({ sections: () => [section] }))).toEqual(BROKEN);
  });

  it("a fence opened in one part and closed in the next is accepted", () => {
    const section = req("task", part("```md\n# a"), part("```"));
    expect(build(builderOf({ sections: () => [section] })).ok).toBe(true);
  });

  it("a fault in the second required section", () => {
    const sections = () => [fine(), req("second", part("> q"))];
    expect(build(builderOf({ sections }))).toEqual(BROKEN);
  });

  it("a fault in a non-required section that fits", () => {
    const sections = () => [fine(), opt("extra", [part("> q")])];
    expect(build(builderOf({ sections }))).toEqual(BROKEN);
  });

  it("a heading fault in a non-required section the budget would omit", () => {
    const sections = () => [
      fine(),
      {
        ...opt("extra", [part("Filler line.\n".repeat(400))]),
        heading: "1 Heading",
      },
    ];
    expect(build(builderOf({ budgetBytes: 2048, sections }))).toEqual(BROKEN);
  });

  it("the same sections without the fault build, and the id is the text's hash", () => {
    const sections = () => [
      fine(),
      req("second", part("Quote: q")),
      opt("extra", [part("Filler line.\n".repeat(400))]),
    ];
    const built = build(builderOf({ budgetBytes: 2048, sections }));
    if (!built.ok) throw new Error(JSON.stringify(built));
    expect(built.value.id).toBe(sha256(built.value.text));
    expect(built.value.text).toContain("- extra (");
  });
});
