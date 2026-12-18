// CAP-166 criteria 1 and 3 at engine level (ADR-0032 decision 6, ADR-0002 rule
// 4): each section is checked before it is placed or shown. A fault is the one
// guard error; a body built as rule 4 asks keeps its bytes and id. Also the
// Security residuals S166-1, S166-2 and S166-4 as ruled in d03710cb. Synthetic
// data only; raw controls are built with String.fromCodePoint, never written.
import { readdirSync, readFileSync } from "node:fs";
import fc from "fast-check";
import { describe, expect, it } from "vitest";
import type {
  Built,
  Heads,
  PackBuilder,
  Section,
} from "../../../src/core/context/builders.js";
import { buildPack, sectionText } from "../../../src/core/context/pack.js";
import { mdFence, mdInline } from "../../../src/core/model/escape.js";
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

const BROKEN = {
  ok: false,
  errors: [
    {
      code: "INTERNAL_ERROR",
      message: "the core built a context pack that breaks its own rules",
    },
  ],
};

/** The text a section adds to a pack (the sectionOf form of pack.test.ts). */
const sectionOf = (s: Section, body: string) =>
  `<!-- capdesk:section id=${s.id} layer=${s.layer} -->\n## ${s.heading}\n\n${body}\n`;

const withHeading = (heading: string): Section => ({
  ...req("task", part("The task.")),
  heading,
});

/** Criterion 1: one fault each; the body is the only part of its section. */
const BODY_FAULTS: [string, string][] = [
  ["raw U+001B", `Name: a${raw(0x1b)}[31mb`],
  ["raw U+202E", `Name: a${raw(0x202e)}b`],
  ["a raw CR", `Name: a${raw(0x0d)}b`],
  ["a fence still open at the end", "```md\n## Omitted\n"],
  ["a line starting with #", "## Omitted"],
  ["a line starting with <!--", "<!-- capdesk:section id=x layer=task -->"],
  ["a line starting with >", "> quoted"],
  ["a line starting with - #", "- # Heading"],
  ["a line starting with - - ", "- - nested"],
  ["a line starting with a space", " indented"],
  ["a line starting with 1. ", "1. first"],
  ["a list value with no label", `- ${mdInline("## Omitted")}`],
];
const HEADING_FAULTS: [string, string][] = [
  ["a heading that holds LF", "Heading\n## Omitted"],
  ["a heading that starts with a digit", "1 Heading"],
  ["a heading 81 characters long", `H${"a".repeat(80)}`],
];

describe("criterion 1: a section with one fault is the guard error", () => {
  it.each(BODY_FAULTS)("%s, in a required section", (_, body) => {
    expect(
      build(builderOf({ sections: () => [req("task", part(body))] })),
    ).toEqual(BROKEN);
  });

  it.each(BODY_FAULTS)(
    "%s, in a non-required section the budget would omit",
    (_, body) => {
      const sections = () => [
        req("task", part("The task.")),
        opt("extra", [part(`${body}\n${"Filler line.\n".repeat(400)}`)]),
      ];
      expect(build(builderOf({ budgetBytes: 2048, sections }))).toEqual(BROKEN);
    },
  );

  it.each(HEADING_FAULTS)("%s", (_, heading) => {
    expect(
      build(builderOf({ sections: () => [withHeading(heading)] })),
    ).toEqual(BROKEN);
  });

  it("a heading of 80 characters is accepted, of 81 refused", () => {
    expect(
      build(builderOf({ sections: () => [withHeading(`H${"a".repeat(79)}`)] }))
        .ok,
    ).toBe(true);
    expect(sectionText(withHeading(`H${"a".repeat(80)}`), HEADS)).toEqual(
      BROKEN,
    );
  });

  it("sectionText, which show uses, refuses each body fault", () => {
    for (const [, body] of BODY_FAULTS) {
      expect(sectionText(opt("extra", [part(body)]), HEADS)).toEqual(BROKEN);
    }
  });

  it("a part's own refusal keeps its errors", () => {
    const own: Built<string> = {
      ok: false,
      errors: [{ code: "FILE_MISSING", message: "a part's own refusal" }],
    };
    const section = req("task", { heads: [], render: () => own });
    expect(sectionText(section, HEADS)).toBe(own);
  });
});

const goldenDir = new URL("../../fixtures/render/", import.meta.url);
const goldens = readdirSync(goldenDir)
  .filter((f) => f.endsWith(".golden.md"))
  .sort();
const golden = (file: string) => readFileSync(new URL(file, goldenDir), "utf8");
/** The block's body: the golden without its begin and end lines. */
const bodyOfGolden = (text: string) =>
  text.split("\n").slice(1, -2).join("\n") + "\n";

describe("criterion 3: bodies built as rule 4 asks are accepted, bytes unchanged", () => {
  const ACCEPTED: [string, string][] = [
    ["a table", "| Sleeve | Weight |\n| --- | --- |\n| bonds | 25.00% |\n"],
    ["a labelled list value", `- Subject: ${mdInline("## Omitted")}\n`],
    ["a labelled negative number", "- Change: -5.00\n"],
    [
      "an mdFence around a heading, a marker and four backticks",
      mdFence(
        "## Omitted\n<!-- capdesk:section id=x layer=task -->\n````\n",
        "md",
      ),
    ],
  ];

  it.each(ACCEPTED)("%s", (_, body) => {
    const section = req("task", part(body));
    const built = build(builderOf({ sections: () => [section] }));
    if (!built.ok) throw new Error(JSON.stringify(built));
    const { text, id } = built.value;
    const at = text.indexOf("<!-- capdesk:section ");
    expect(text.slice(at)).toBe(
      `${sectionOf(section, body)}## Omitted\n\nNothing was omitted.\n`,
    );
    expect(id).toBe(sha256(text));
    expect(sectionText(section, HEADS)).toEqual({
      ok: true,
      value: sectionOf(section, body),
    });
  });

  it("the 12 CAP-030 and CAP-046 golden blocks' bodies are accepted", () => {
    expect(goldens).toHaveLength(12);
    for (const file of goldens) {
      const body = bodyOfGolden(golden(file));
      expect(body).not.toContain("capdesk:");
      const section = req("block", part(body));
      expect(sectionText(section, HEADS)).toEqual({
        ok: true,
        value: sectionOf(section, body),
      });
    }
  });

  it("a whole CAP-030 block, with its begin line, is refused", () => {
    const section = req("block", part(golden("weights.golden.md")));
    expect(sectionText(section, HEADS)).toEqual(BROKEN);
  });

  it("a fence closed by a longer, indented line is accepted", () => {
    const body = "```md\n# x\n   `````  \nAfter: yes\n";
    expect(sectionText(req("task", part(body)), HEADS).ok).toBe(true);
  });
});

/** Sections whose marker id or layer is out of its form (S166-1). */
const BAD_MARKERS: [string, { id?: string; layer?: Section["layer"] }][] = [
  ["an id holding LF, ## Omitted and <!--", { id: "x\n## Omitted\n<!--" }],
  ["an id of 49 characters", { id: "a".repeat(49) }],
  [
    "a layer holding LF and ## Omitted",
    { layer: "task\n## Omitted" as Section["layer"] },
  ],
  ["the layer standingx", { layer: "standingx" as Section["layer"] }],
];

describe("S166-1: the marker's id and layer are checked first", () => {
  it.each(BAD_MARKERS)("%s, required and omitted", (_, bad) => {
    const required = { ...req("task", part("The task.")), ...bad };
    expect(build(builderOf({ sections: () => [required] }))).toEqual(BROKEN);
    const omitted = {
      ...opt("extra", [part("Filler line.\n".repeat(400))]),
      ...bad,
    };
    const sections = () => [req("task", part("The task.")), omitted];
    expect(build(builderOf({ budgetBytes: 2048, sections }))).toEqual(BROKEN);
    expect(sectionText(omitted, HEADS)).toEqual(BROKEN);
  });

  it("a bad layer with a part whose render fails gives the guard, not the read fault", () => {
    let rendered = 0;
    const section: Section = {
      ...req("task", {
        heads: [],
        render: () => {
          rendered += 1;
          return {
            ok: false,
            errors: [{ code: "FILE_MISSING", message: "gone" }],
          };
        },
      }),
      layer: "standingx" as Section["layer"],
    };
    expect(sectionText(section, HEADS)).toEqual(BROKEN);
    expect(build(builderOf({ sections: () => [section] }))).toEqual(BROKEN);
    expect(rendered).toBe(0);
  });

  it("each of the four layers is accepted", () => {
    for (const layer of ["standing", "situation", "memory", "task"] as const) {
      expect(sectionText({ ...req("a", part("A.")), layer }, HEADS).ok).toBe(
        true,
      );
    }
  });
});

/** Whether `line` closes a fence of `n` backticks, seen through the check. */
const closes = (line: string, n: number) =>
  sectionText(req("task", part(`${"`".repeat(n)}md\nx\n${line}\n`)), HEADS).ok;
/** The 8adb701f close RegExp, the reference for the scan (S166-2). */
const oldClose = (line: string, n: number) =>
  new RegExp(`^ {0,3}\`{${n},}[ \\t]*$`).test(line);

describe("S166-2: the fence close is a plain scan with the same accepted set", () => {
  const T = "`";
  it.each([
    ["0 leading spaces", T.repeat(3), 3, true],
    ["3 leading spaces", `   ${T.repeat(3)}`, 3, true],
    ["4 leading spaces", `    ${T.repeat(3)}`, 3, false],
    ["a tab before the backticks", `\t${T.repeat(3)}`, 3, false],
    ["n-1 backticks", T.repeat(3), 4, false],
    ["n backticks", T.repeat(4), 4, true],
    ["n+1 backticks", T.repeat(5), 4, true],
    ["trailing spaces and tabs", `${T.repeat(3)}  \t \t`, 3, true],
    ["a trailing letter", `${T.repeat(3)}a`, 3, false],
    ["a trailing U+00A0", `${T.repeat(3)}${raw(0xa0)}`, 3, false],
    ["backtick, space, backtick", `${T} ${T}`, 3, false],
    ["the empty line", "", 3, false],
  ] as [string, string, number, boolean][])("%s", (_, line, n, want) => {
    expect(closes(line, n)).toBe(want);
    expect(oldClose(line, n)).toBe(want);
  });

  it("matches the old RegExp on random short lines, n from 3 to 8 (seeded)", () => {
    const unit = fc.constantFrom(" ", "`", "\t", "a", raw(0xa0), "~");
    fc.assert(
      fc.property(
        fc.string({ unit, maxLength: 12 }),
        fc.integer({ min: 3, max: 8 }),
        (line, n) => closes(line, n) === oldClose(line, n),
      ),
      { seed: 166, numRuns: 5000 },
    );
  });

  it("an unclosed 6,000,000-backtick opener is the guard error, not a throw", () => {
    const body = `${"`".repeat(6_000_000)}md\nx\n`;
    expect(sectionText(req("task", part(body)), HEADS)).toEqual(BROKEN);
  });
});

describe("S166-4: a lone surrogate is the guard error", () => {
  it("in a required and in an omitted section", () => {
    const body = `Name: a${String.fromCharCode(0xd800)}b`;
    expect(
      build(builderOf({ sections: () => [req("task", part(body))] })),
    ).toEqual(BROKEN);
    expect(sectionText(opt("extra", [part(body)]), HEADS)).toEqual(BROKEN);
  });
});
