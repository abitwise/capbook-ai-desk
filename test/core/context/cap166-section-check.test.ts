// CAP-166 criteria 1 and 3 at engine level (ADR-0032 decision 6, ADR-0002 rule
// 4): each section is checked before it is placed or shown. A fault is the one
// guard error; a body built as rule 4 asks keeps its bytes and id. Synthetic
// data only; raw controls are built with String.fromCodePoint, never written.
import { readdirSync, readFileSync } from "node:fs";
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

  it("the 7 CAP-030 golden blocks' bodies are accepted", () => {
    expect(goldens).toHaveLength(7);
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
