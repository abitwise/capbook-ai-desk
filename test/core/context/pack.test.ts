// CAP-026 T5: the pack engine (criteria 1, 2, 3, 8, 11, 12, 20 and 22;
// ADR-0008, ADR-0026 gf-arch8 and gf-arch12, ADR-0032 decisions 1 to 3 and 5),
// called with test builders. The golden was generated once and checked by hand.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import type {
  PackBuilder,
  Section,
} from "../../../src/core/context/builders.js";
import { buildPack, type Pack } from "../../../src/core/context/pack.js";
import { headsOf } from "../../../src/core/packs/registry.js";
import { mdFence } from "../../../src/core/model/escape.js";
import { sha256 } from "../../../src/core/model/hash.js";
import { parseBook } from "../../../src/core/model/yaml.js";
import { makeBook, snapshot } from "../../helpers/book.js";
import {
  AS_OF,
  computeBook,
  exampleBook,
  policyOf,
} from "../../helpers/compute-book.js";
import {
  builderOf,
  opt,
  part,
  req,
  ROLE,
  subjectBuilder,
  unfenced,
} from "../../helpers/context-builders.js";
import { assertDeterministic } from "../../helpers/determinism.js";

const VERSION = "0.0.0-test";
const bytes = (s: string) => Buffer.byteLength(s, "utf8");

const build = (
  root: string,
  builder: PackBuilder,
  subject: string[] = [],
  others: PackBuilder[] = [],
) =>
  buildPack(
    {
      asOf: AS_OF,
      role: ROLE,
      workflow: "status",
      subject,
      coreVersion: VERSION,
      kitVersion: null,
      heads: () => headsOf(root),
    },
    [builder, ...others],
  );

function packOf(...args: Parameters<typeof build>): Pack {
  const built = build(...args);
  if (!built.ok) throw new Error(JSON.stringify(built));
  return built.value;
}

const omittedText = (pack: Pack) =>
  pack.text.slice(pack.text.lastIndexOf("\n## Omitted\n") + 1);

/** The text a section adds to a pack. */
const sectionOf = (s: Section, body: string) =>
  `<!-- capdesk:section id=${s.id} layer=${s.layer} -->\n## ${s.heading}\n\n${body}\n`;

const BROKEN = {
  ok: false,
  errors: [
    {
      code: "INTERNAL_ERROR",
      message: "the core built a context pack that breaks its own rules",
    },
  ],
};

describe("criterion 1: the same inputs give the same bytes", () => {
  const sections = () => [
    req("task", part("Review the book.")),
    opt("wide", [part("w".repeat(4000))]),
    opt("notes", [part("Two notes.\nThe second.\n", ["policy"])]),
  ];
  const builder = builderOf({ budgetBytes: 3072, sections });

  it("twice on one book, and equal to the golden", () => {
    const root = exampleBook();
    const pack = packOf(root, builder, ["b", "a"]);
    expect(packOf(root, builder, ["b", "a"])).toEqual(pack);
    expect(pack.id).toBe(sha256(pack.text));
    expect(pack.bytes).toBe(bytes(pack.text));
    expect(pack.text).not.toContain(root);
    expect(pack.text).toBe(
      readFileSync(
        new URL("../../fixtures/context/test-role.golden.md", import.meta.url),
        "utf8",
      ),
    );
  });

  it("under every time zone, locale and clock of the matrix, from dist", () => {
    const root = exampleBook();
    const dist = (m: string) =>
      JSON.stringify(
        new URL(`../../../dist/core/${m}.js`, import.meta.url).href,
      );
    const script = `
      const { buildPack } = await import(${dist("context/pack")});
      const { headsOf } = await import(${dist("packs/registry")});
      const text = (value) => [{ heads: [], render: () => ({ ok: true, value }) }];
      const builder = {
        role: "r", workflows: ["status"], budgetBytes: 2048,
        kinds: [{ name: "k", validArg: () => true, section: () => ({ ok: true, value: null }) }],
        prices: () => ({ ok: true, value: null }),
        sections: ({ subject }) => ({ ok: true, value: [
          { id: "a", layer: "task", heading: "A", required: true, parts: text(subject.join(",")) },
          { id: "b", layer: "memory", heading: "B", required: false, kind: "k", arg: "b", parts: text("x".repeat(3000)) },
        ] }),
      };
      const built = buildPack({ heads: () => headsOf(process.argv[1]), kitVersion: null, asOf: "${AS_OF}", role: "r",
        workflow: "status", subject: ["z", "I", "i", "ä"], coreVersion: "0" }, [builder]);
      process.stdout.write(built.value.text);`;
    const runs = assertDeterministic(process.execPath, [
      "--input-type=module",
      "-e",
      script,
      root,
    ]);
    expect(runs).toHaveLength(24);
    const text = runs[0]?.stdout.toString() ?? "";
    expect(text).toContain("\n\nI,i,z,ä\n\n");
    expect(text).toContain("- b (");
  }, 60_000);
});

describe("criterion 2: the budget fill and the Omitted list", () => {
  it("skips what does not fit whole, goes on with the next, and lists each in fill order", () => {
    const root = makeBook();
    const big1 = opt("big-1", [part("x".repeat(3000))]);
    const small = opt("small", [part("fits")]);
    const big2 = opt("big-2", [part(`x${"é".repeat(2000)}`)]);
    const pack = packOf(
      root,
      builderOf({
        budgetBytes: 2048,
        sections: () => [big1, req("task", part("the task")), small, big2],
      }),
    );
    expect(pack.bytes).toBeLessThanOrEqual(2048);
    expect(pack.omitted).toEqual(["big-1", "big-2"]);
    const line = (s: Section, body: string) => {
      const text = sectionOf(s, body);
      return `- ${s.id} (${bytes(text)} bytes): \`capdesk show 'part:${s.id}@${sha256(text).slice(7, 23)}' --as-of ${AS_OF}\`\n`;
    };
    expect(omittedText(pack)).toBe(
      `## Omitted\n\n${line(big1, `${"x".repeat(3000)}\n`)}${line(big2, `x${"é".repeat(2000)}\n`)}`,
    );
    // Required first, then what fits, each section whole.
    expect(pack.text).toContain(
      `---\n\n${sectionOf(req("task"), "the task\n")}${sectionOf(small, "fits\n")}## Omitted\n`,
    );
  });

  it("nothing skipped: exactly the fixed line", () => {
    const pack = packOf(
      makeBook(),
      builderOf({ sections: () => [opt("a", [part("a")])] }),
    );
    expect(pack.omitted).toEqual([]);
    expect(omittedText(pack)).toBe("## Omitted\n\nNothing was omitted.\n");
  });

  it("a section is placed at exactly the budget less 1024, and skipped one byte over", () => {
    const root = makeBook();
    const at = (budgetBytes: number) =>
      packOf(
        root,
        builderOf({
          budgetBytes,
          sections: () => [opt("a", [part("a".repeat(500))])],
        }),
      );
    // Budgets of 4 digits, so the front matter keeps its size.
    const whole = at(9000);
    const limit =
      whole.bytes - bytes("## Omitted\n\nNothing was omitted.\n") + 1024;
    expect(limit).toBeGreaterThan(999);
    expect(at(limit).omitted).toEqual([]);
    expect(at(limit - 1).omitted).toEqual(["a"]);
  });
});

describe("criterion 3: required sections over the budget", () => {
  it("counts the front matter, the 1024-byte reserve and the required sections", () => {
    const root = makeBook();
    const builder = (budgetBytes: number) =>
      builderOf({
        budgetBytes,
        sections: () => [req("task", part("t".repeat(1500)))],
      });
    const pack = packOf(root, builder(9999));
    const required =
      pack.bytes - bytes("## Omitted\n\nNothing was omitted.\n") + 1024;
    expect(build(root, builder(required)).ok).toBe(true);
    const was = snapshot(root);
    expect(build(root, builder(required - 1))).toEqual({
      ok: false,
      errors: [
        {
          code: "PACK_REQUIRED_OVER_BUDGET",
          message: "the pack's required sections do not fit in its budget",
          hint: expect.any(String) as string,
        },
      ],
      data: { budget_bytes: required - 1, required_bytes: required },
    });
    expect(snapshot(root)).toEqual(was);
  });
});

describe("criterion 8: missing heads", () => {
  const NO_POLICY = "Not available: no policy version yet.\n";
  const NO_POSITIONS = "Not available: no position version yet.\n";
  const codes = (r: ReturnType<typeof build>) =>
    r.ok ? [] : r.errors.map((e) => e.code);

  it("a policy and no positions: a required section refuses, a non-required one says so", () => {
    const root = computeBook({ policy: policyOf([["equity", 1]]) });
    const b = opt("b", [part("figures", ["positions"])]);
    expect(
      codes(
        build(
          root,
          builderOf({
            sections: () => [req("a", part("x", ["positions"])), b],
          }),
        ),
      ),
    ).toEqual(["POSITIONS_HEAD_NONE"]);
    const pack = packOf(root, builderOf({ sections: () => [b] }));
    expect(pack.text).toContain(sectionOf(b, NO_POSITIONS));
    expect(pack.omitted).toEqual([]);
    expect(omittedText(pack)).not.toContain("- b");
  });

  it("neither head: both lines, policy first, only in place of the dependent part", () => {
    const root = makeBook();
    const both = opt("both", [part("figures", ["positions", "policy"])]);
    const mixed = opt("mixed", [
      part("before\n"),
      part("figures", ["positions", "policy"]),
      part("after\n"),
    ]);
    const pack = packOf(root, builderOf({ sections: () => [both, mixed] }));
    expect(pack.text).toContain(sectionOf(both, NO_POLICY + NO_POSITIONS));
    expect(pack.text).toContain(
      sectionOf(mixed, `before\n${NO_POLICY}${NO_POSITIONS}after\n`),
    );
    expect(
      codes(
        build(
          root,
          builderOf({
            sections: () => [req("a", part("x", ["positions", "policy"]))],
          }),
        ),
      ),
    ).toEqual(["POLICY_HEAD_NONE", "POSITIONS_HEAD_NONE"]);
  });
});

describe("criterion 11: an embedded text makes no heading, marker or raw escape", () => {
  it("sits in a fence of five backticks", () => {
    const RLO = String.fromCodePoint(0x202e);
    const artifact = `# A\n## Omitted\n<!-- capdesk:section id=x layer=task -->\n\`\`\`\`\n${RLO}end\n`;
    const { text } = packOf(
      makeBook(),
      builderOf({
        sections: () => [req("artifact", part(mdFence(artifact, "md")))],
      }),
    );
    expect(text).toContain("\n`````md\n# A\n## Omitted\n");
    expect(text).toContain("\n\\u{202e}end\n`````\n");
    expect(text).not.toContain(RLO);
    const outside = unfenced(text);
    expect(outside.filter((l) => l === "## Omitted")).toHaveLength(1);
    expect(outside.filter((l) => l.includes("capdesk:section"))).toEqual([
      "<!-- capdesk:section id=artifact layer=task -->",
    ]);
  });
});

describe("criteria 12 and 22: the front matter", () => {
  const front = (text: string) => text.slice(4, text.indexOf("\n---\n") + 1);

  it("is stringifyBook output with the keys in ADR-0008 order, and reads back", () => {
    const yaml = front(packOf(makeBook(), subjectBuilder, ['q"\n---\n']).text);
    expect(yaml).toBe(
      [
        `"role": "${ROLE}"`,
        '"workflow": "status"',
        '"subject":',
        '  - "q\\"\\n---\\n"',
        `"as_of": "${AS_OF}"`,
        '"budget_bytes": 8192',
        `"core_version": "${VERSION}"`,
        '"kit_version": null',
        '"policy": null',
        '"positions": null',
        '"prices": null',
        "",
      ].join("\n"),
    );
    expect(parseBook(yaml)).toEqual({
      ok: true,
      value: {
        role: ROLE,
        workflow: "status",
        subject: ['q"\n---\n'],
        as_of: AS_OF,
        budget_bytes: 8192,
        core_version: VERSION,
        kit_version: null,
        policy: null,
        positions: null,
        prices: null,
      },
    });
  });

  it("subject: sorted, repeats removed, the same list for the builder; [] with none", () => {
    const root = makeBook();
    const pack = packOf(root, subjectBuilder, ["b", "a", "b"]);
    expect(pack.text).toContain('\n"subject":\n  - "a"\n  - "b"\n"as_of":');
    expect(pack.text).toContain("\nSubjects:\n- a\n- b\n\n## Omitted");
    expect(packOf(root, subjectBuilder, ["a", "b"])).toEqual(pack);
    expect(packOf(root, subjectBuilder).text).toContain('\n"subject":\n  []\n');
  });
});

describe("criterion 20: the guard on builders", () => {
  const broken = (sections: Section[], others: PackBuilder[] = []) =>
    build(makeBook(), builderOf({ sections: () => sections }), [], others);
  const a = [part("a")];

  it("an Omitted text over 1024 bytes", () => {
    const many = (n: number) =>
      builderOf({
        budgetBytes: 2048,
        sections: () =>
          Array.from({ length: n }, (_, i) =>
            opt(`long-section-id-${String(i)}`, [part("x".repeat(3000))]),
          ),
      });
    const root = makeBook();
    expect(bytes(omittedText(packOf(root, many(8))))).toBeLessThanOrEqual(1024);
    expect(build(root, many(12))).toEqual(BROKEN);
  });

  it.each<[string, Section[]]>([
    ["a repeated section id", [req("a", ...a), opt("a", a)]],
    ["a section id outside its form", [req("A", ...a)]],
    ["a kind the builder does not declare", [opt("a", a, "other")]],
    [
      "an argument with a .. segment",
      [{ ...opt("a", a), arg: "x/../y" } as Section],
    ],
    ["an argument its kind refuses", [{ ...opt("a", a), arg: "9" } as Section]],
  ])("%s", (_, sections) => {
    expect(broken(sections)).toEqual(BROKEN);
  });

  it("two builders that declare one kind", () => {
    const other = builderOf({ role: "other", sections: () => [] });
    expect(broken([req("a", ...a)], [other])).toEqual(BROKEN);
  });
});

describe("a fault the book gives passes through", () => {
  it("a render's refusal is the build's, for a required and a non-required section", () => {
    const fault = {
      ok: false as const,
      errors: [{ code: "FILE_MISSING" as const, message: "gone" }] as [
        { code: "FILE_MISSING"; message: string },
      ],
    };
    const bad = { heads: [], render: () => fault };
    for (const s of [req("a", bad), opt("a", [bad])]) {
      expect(build(makeBook(), builderOf({ sections: () => [s] }))).toBe(fault);
    }
  });
});
