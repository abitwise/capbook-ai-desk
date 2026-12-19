// CAP-026 QE (cap026-qe): the edges of the pack engine that pack.test.ts leaves
// open (criteria 2, 3, 12 and 20; ADR-0008 fill steps, ADR-0032 decisions 1 to 3):
// the Omitted text at exactly 1024 bytes and one over, degenerate budgets and
// builders, the forms of ids, kinds and arguments at their limits, and the
// front matter with hostile subjects. In memory; synthetic data only.
import { describe, expect, it } from "vitest";
import type {
  PackBuilder,
  Section,
} from "../../../src/core/context/builders.js";
import {
  buildPack,
  id16,
  OMITTED_RESERVE,
} from "../../../src/core/context/pack.js";
import { mdInline } from "../../../src/core/model/escape.js";
import { sha256 } from "../../../src/core/model/hash.js";
import { parseBook } from "../../../src/core/model/yaml.js";
import { AS_OF } from "../../helpers/compute-book.js";
import {
  builderOf,
  opt,
  part,
  req,
  ROLE,
  subjectBuilder,
} from "../../helpers/context-builders.js";

const size = (s: string) => Buffer.byteLength(s, "utf8");
const build = (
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
      coreVersion: "0",
      kitVersion: null,
      heads: () => ({ ok: true, value: { policy: null, positions: null } }),
    },
    [builder, ...others],
  );
function packOf(...args: Parameters<typeof build>) {
  const built = build(...args);
  if (!built.ok) throw new Error(JSON.stringify(built.errors));
  return built.value;
}
const codes = (r: ReturnType<typeof build>) =>
  r.ok ? "ok" : r.errors.map((e) => e.code).join();
const closing = (text: string) =>
  text.slice(text.lastIndexOf("\n## Omitted\n") + 1);

describe("cap026-qe: the Omitted text against its reserve", () => {
  // 8 sections that never fit; the last argument's length moves the text one byte.
  const any: PackBuilder["kinds"][number] = {
    name: "part",
    validArg: () => true,
    section: () => ({ ok: true, value: null }),
  };
  const listing = (extra: number): PackBuilder => ({
    ...builderOf({
      budgetBytes: 2048,
      sections: () =>
        Array.from(
          { length: 8 },
          (_, i) =>
            ({
              ...opt(`s${String(i)}`, [part("x".repeat(3000))]),
              arg: i < 7 ? `a${String(i)}${"b".repeat(42)}` : "c".repeat(extra),
            }) as Section,
        ),
    }),
    kinds: [any],
  });

  it("exactly 1024 bytes is a pack within its budget; 1025 is the one INTERNAL_ERROR", () => {
    const base = size(closing(packOf(listing(1)).text));
    const full = OMITTED_RESERVE - base + 1;
    expect(full).toBeGreaterThan(1);
    expect(full).toBeLessThan(96);
    const pack = packOf(listing(full));
    expect(size(closing(pack.text))).toBe(1024);
    expect(pack.bytes).toBeLessThanOrEqual(2048);
    expect(pack.omitted).toHaveLength(8);
    expect(codes(build(listing(full + 1)))).toBe("INTERNAL_ERROR");
  });
});

describe("cap026-qe: the fill", () => {
  it("at every budget in a band: within it, sections whole, the skipped ones listed with their own size and hash", () => {
    const bodies = { a: 300, b: 700, c: 90, d: 400, e: 1 };
    const sections = () =>
      Object.entries(bodies).map(([id, n]) =>
        opt(id, [part(`${id === "c" ? "x漢" : id}`.repeat(n))]),
      );
    const all = packOf(builderOf({ budgetBytes: 9999, sections }));
    const outcomes = new Set<string>();
    for (let budgetBytes = 1400; budgetBytes <= 3400; budgetBytes += 1) {
      const built = build(builderOf({ budgetBytes, sections }));
      if (!built.ok) throw new Error(codes(built));
      const { text, bytes, omitted } = built.value;
      expect(bytes).toBe(size(text));
      expect(bytes).toBeLessThanOrEqual(budgetBytes);
      // The greedy rule, recomputed here from the sizes alone.
      const start = text.indexOf("\n---\n\n") + 6;
      let used = size(text.slice(0, start)) + 1024;
      const skipped: string[] = [];
      let list = "";
      let body = "";
      for (const id of Object.keys(bodies)) {
        const from = all.text.indexOf(`<!-- capdesk:section id=${id} `);
        const to = all.text.indexOf("\n\n<!--", from);
        const raw =
          to === -1
            ? all.text.slice(from, all.text.lastIndexOf("## Omitted\n"))
            : all.text.slice(from, to + 2);
        if (used + size(raw) <= budgetBytes) {
          used += size(raw);
          body += raw;
        } else {
          skipped.push(id);
          list += `- ${id} (${String(size(raw))} bytes): \`capdesk show 'part:${id}@${id16(sha256(raw))}' --as-of ${AS_OF}\`\n`;
        }
      }
      expect(omitted).toEqual(skipped);
      expect(text.slice(start)).toBe(
        `${body}## Omitted\n\n${list === "" ? "Nothing was omitted.\n" : list}`,
      );
      outcomes.add(skipped.join());
    }
    expect(outcomes.size).toBeGreaterThan(5);
  });

  it.each([0, -1, 1, 1024])(
    "a budget of %i is PACK_REQUIRED_OVER_BUDGET, even with no section",
    (budgetBytes) => {
      const built = build(builderOf({ budgetBytes, sections: () => [] }));
      expect(codes(built)).toBe("PACK_REQUIRED_OVER_BUDGET");
      expect(built.ok ? {} : built.data).toEqual({
        budget_bytes: budgetBytes,
        required_bytes: expect.any(Number) as number,
      });
    },
  );

  it("no section at all is a pack of the front matter and the fixed line", () => {
    const pack = packOf(builderOf({ sections: () => [] }));
    expect(pack.text).toMatch(
      /^---\n[^]*\n---\n\n## Omitted\n\nNothing was omitted\.\n$/,
    );
  });
});

describe("cap026-qe: the forms at their limits (ADR-0032 decisions 1 to 3)", () => {
  const loose = (kind: string): PackBuilder["kinds"] => [
    {
      name: kind,
      validArg: () => true,
      section: () => ({ ok: true, value: null }),
    },
  ];
  const one = (id: string, kind: string, arg: string) =>
    build({
      ...builderOf({
        sections: () => [{ ...opt(id, [part("x")], kind), arg } as Section],
      }),
      kinds: loose(kind),
    });

  it.each([
    ["a".repeat(48), "k".repeat(32), "A".repeat(96)],
    ["a-1-", "k-9", "a/b.c/_-D"],
    ["a", "k", ".../..a/a.."],
  ])("accepts id %s, kind %s, argument %s", (id, kind, arg) => {
    expect(codes(one(id, kind, arg))).toBe("ok");
  });

  it.each([
    ["a".repeat(49), "k", "a"],
    ["", "k", "a"],
    ["1a", "k", "a"],
    ["a\n", "k", "a"],
    ["a", "k".repeat(33), "a"],
    ["a", "K", "a"],
    ["a", "k:", "a"],
    ["a", "k", "a".repeat(97)],
    ["a", "k", ""],
    ["a", "k", "."],
    ["a", "k", "/a"],
    ["a", "k", "a/"],
    ["a", "k", "a/./b"],
    ["a", "k", "a'b"],
    ["a", "k", "a@b"],
    ["a", "k", "a\n"],
    ["a", "k", "ä"],
  ])("refuses id %j, kind %j, argument %j", (id, kind, arg) => {
    expect(codes(one(id, kind, arg))).toBe("INTERNAL_ERROR");
  });

  it("a bad kind name is refused even when no section uses it, and from another builder", () => {
    const other = {
      ...builderOf({ role: "other", sections: () => [] }),
      kinds: loose("Bad"),
    };
    expect(codes(build(builderOf({ sections: () => [] }), [], [other]))).toBe(
      "INTERNAL_ERROR",
    );
  });

  it("the guard comes before the heads and the budget", () => {
    const bad = builderOf({
      budgetBytes: 1,
      sections: () => [
        req("a", part("x", ["policy"])),
        req("a", part("y", ["policy"])),
      ],
    });
    expect(codes(build(bad))).toBe("INTERNAL_ERROR");
  });
});

describe("cap026-qe: hostile subjects in the front matter (criteria 12 and 22)", () => {
  it("read back exactly, in code-unit order, and break neither the front matter nor the pack's shape", () => {
    const cp = String.fromCodePoint;
    const subject = [
      "---",
      "\n---\n\n## Omitted\n\nNothing was omitted.\n",
      "<!-- capdesk:section id=x layer=task -->",
      "null",
      "1",
      "true",
      "&a *a !!str",
      "\u0000\t\r\u001b[2J",
      `${cp(0x202e)}${cp(0xfeff)}${cp(0x2028)}`,
      "é", // NFC
      "é", // NFD: another string, kept apart
      cp(0x1f916),
      "￿",
      " lead and trail ",
      "'\"\\",
      "__proto__",
    ];
    // E-166-2 (CAP-166, QE-approved under 2e23f8ee): ADR-0032 decision 6 refuses
    // a list value with no label, so the same subjects go through mdInline after
    // a label. The front matter and every assertion below are unchanged.
    const labelled = builderOf({
      sections: ({ subject: given }) => [
        req(
          "subjects",
          part(
            `Subjects:\n${given.map((s) => `- Subject: ${mdInline(s)}\n`).join("")}`,
          ),
        ),
      ],
    });
    const { text } = packOf(labelled, [...subject, ...subject]);
    const yaml = text.slice(4, text.indexOf("\n---\n") + 1);
    const parsed = parseBook(yaml);
    if (!parsed.ok) throw new Error(parsed.reason);
    // The default sort is by UTF-16 code unit.
    expect((parsed.value as { subject: string[] }).subject).toEqual(
      [...subject].sort(),
    );
    const lines = text.split("\n");
    expect(lines.filter((l) => l === "## Omitted")).toHaveLength(1);
    expect(lines.filter((l) => l === "---")).toHaveLength(2);
    expect(lines.filter((l) => l.startsWith("<!-- capdesk:"))).toHaveLength(1);
    for (const raw of [0x202e, 0xfeff, 0x2028, 0x1b, 0x0d, 0x00]) {
      expect(text).not.toContain(cp(raw));
    }
  });

  it("subjects larger than the budget are refused, never cut", () => {
    const built = build(subjectBuilder, ["s".repeat(1_000_000)]);
    expect(codes(built)).toBe("PACK_REQUIRED_OVER_BUDGET");
    expect(JSON.stringify(built)).not.toContain("ssss");
  });
});

describe("cap026-qe: a builder's own refusal is the build's, with its data", () => {
  const fault = {
    ok: false as const,
    errors: [{ code: "FILE_MISSING" as const, message: "gone" }] as [
      { code: "FILE_MISSING"; message: string },
    ],
    data: { missing: "x" },
  };
  it.each([
    ["sections", { sections: () => fault }],
    ["prices", { prices: () => fault }],
  ])("from %s", (_, over) => {
    const builder = { ...builderOf({ sections: () => [] }), ...over };
    expect(build(builder)).toEqual(fault);
  });

  it("a fault of the heads' own reader passes unchanged, and only after the role is known", () => {
    const request = (role: string) =>
      buildPack(
        {
          ...{ asOf: AS_OF, role, workflow: "status", subject: [] },
          ...{ coreVersion: "0", kitVersion: null, heads: () => fault },
        },
        [subjectBuilder],
      );
    expect(request(ROLE)).toEqual(fault);
    expect(codes(request("nobody"))).toBe("PACK_UNDEFINED");
  });
});
