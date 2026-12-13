// CAP-039 criteria 1 to 5, 7 and 9 to 11 (ADR-0005 rules 3, 5 and 6; ADR-0031):
// the Claude Code file set of the real kit, held in the golden file
// test/golden/adapters/claude-code.golden.txt. The golden was written once from a
// local run and checked by hand against criteria 3, 4, 5, 7, 10 and 11; there is
// no update flag. Fixture kits are `=== <path> ===` records held in this file.
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { generateClaudeCode } from "../../../src/core/adapters/claude-code.js";
import type { FileSet, KitFiles } from "../../../src/core/adapters/kit.js";
import { parseBook } from "../../../src/core/model/yaml.js";
import { fromRecords, toRecords } from "../../helpers/file-records.js";

const root = fileURLToPath(new URL("../../../", import.meta.url));
const golden = readFileSync(
  new URL("../../golden/adapters/claude-code.golden.txt", import.meta.url),
  "utf8",
);

const git = (...args: string[]): string[] =>
  execFileSync("git", ["-C", root, ...args], { encoding: "utf8" })
    .split("\0")
    .filter((p) => p !== "");

/** The real kit: every tracked file under kit/, by kit-relative path. */
function realKit(): KitFiles {
  return new Map(
    git("ls-files", "-z", "--", "kit").map((p) => [
      p.slice("kit/".length),
      readFileSync(`${root}${p}`, "utf8"),
    ]),
  );
}

function generate(kit: KitFiles): FileSet {
  const out = generateClaudeCode(kit);
  if (!out.ok) throw new Error(`refused: ${JSON.stringify(out)}`);
  return out.files;
}

const kit = realKit();
const files = generate(kit);
const roles = [...kit.keys()]
  .map((p) => /^roles\/([^/]+)\.md$/.exec(p)?.[1])
  .filter((s): s is string => s !== undefined);

/** A generated file's front matter, parsed, with its key order and body. */
function frontMatterOf(text: string): {
  keys: string[];
  value: Record<string, unknown>;
  body: string;
} {
  expect(text.startsWith("---\n")).toBe(true);
  const end = text.indexOf("\n---\n", 3);
  expect(end).toBeGreaterThan(-1);
  const parsed = parseBook(text.slice(4, end + 1));
  if (!parsed.ok) throw new Error(parsed.reason);
  const value = parsed.value as Record<string, unknown>;
  return { keys: Object.keys(value), value, body: text.slice(end + 5) };
}

const agentsMd = files.get("AGENTS.md") ?? "";
const agentsLines = agentsMd.split("\n").slice(0, -1);
/** The lines strictly between the begin and end marker lines. */
const between = agentsLines.slice(1, -1);

describe("CAP-039 criterion 1: determinism and the golden file", () => {
  it("two runs on unchanged kit sources both equal the golden, byte for byte", () => {
    const first = toRecords(generate(realKit()));
    const second = toRecords(generate(realKit()));
    expect(first).toBe(golden);
    expect(second).toBe(golden);
  });

  it("the golden reads back to the same file set, in code-unit path order", () => {
    const read = fromRecords(golden);
    expect([...read]).toEqual([...files]);
    const paths = [...files.keys()];
    expect(paths).toEqual([...paths].sort());
  });

  it("each kit file is copied byte for byte under .capdesk/kit/", () => {
    for (const [path, text] of kit) {
      expect(files.get(`.capdesk/kit/${path}`)).toBe(text);
    }
  });

  it("emits CLAUDE.md as @AGENTS.md", () => {
    expect(files.get("CLAUDE.md")).toBe("@AGENTS.md\n");
  });
});

describe("CAP-039 criterion 2: no discoverable harness file in this repository", () => {
  it("no .claude/ or .agents/ path and no SKILL.md outside the factory's own and kit/workflows/", () => {
    const paths = git(
      "ls-files",
      "-z",
      "--cached",
      "--others",
      "--exclude-standard",
    );
    // The factory's own harness files sit in the root .claude/ and .agents/
    // folders, and none is a capdesk one. kit/workflows/ holds source skills no
    // harness discovers (ADR-0005 rule 3: "discoverable").
    const factory = (p: string) =>
      (p.startsWith(".claude/") || p.startsWith(".agents/")) &&
      !p.includes("capdesk");
    const bad = paths.filter(
      (p) =>
        !factory(p) &&
        !p.startsWith("kit/workflows/") &&
        (/(^|\/)\.(claude|agents)\//.test(p) || /(^|\/)SKILL\.md$/.test(p)),
    );
    expect(bad).toEqual([]);
  });
});

describe("CAP-039 criterion 3: the one ask-rule", () => {
  const rule = "Bash(capdesk *--approval*)";

  it("settings.json is exactly the ADR-0031 decision 3 bytes", () => {
    expect(files.get(".claude/settings.json")).toBe(
      JSON.stringify({ permissions: { ask: [rule] } }, null, 2) + "\n",
    );
  });

  /**
   * The documented semantics (ADR-0031 decision 5): `*` matches any text,
   * spaces included; the rest is literal; the whole line must match; leading
   * environment assignments are skipped.
   */
  function matches(pattern: string, line: string): boolean {
    const inner = /^Bash\((.*)\)$/s.exec(pattern)?.[1];
    if (inner === undefined) throw new Error(`not a Bash rule: ${pattern}`);
    const literal = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const re = new RegExp(`^${inner.split("*").map(literal).join(".*")}$`, "s");
    return re.test(line.replace(/^(?:[A-Za-z_][A-Za-z0-9_]*=\S*\s+)*/, ""));
  }

  it("the matcher reads * as any text and anchors the whole line", () => {
    expect(matches("Bash(a *b)", "a x y b")).toBe(true);
    expect(matches("Bash(a *b)", "a x y bc")).toBe(false);
    expect(matches("Bash(a *b)", "xa x b")).toBe(false);
    expect(matches("Bash(a.b)", "axb")).toBe(false);
  });

  const commands = [
    "capdesk policy set policy.yaml",
    "capdesk instruments set instruments.yaml",
    "capdesk positions import broker.csv --account main",
    "capdesk positions add --account main --instrument FUND-A --quantity 1",
    "capdesk artifact submit --kind strategy strategy.md",
    "capdesk artifact submit --kind strategy-digest digest.md",
    "capdesk artifact submit --kind profile profile.md",
    "capdesk ledger adopt strategy.md",
  ];
  const applies = commands.flatMap((c) => [
    `${c} --approval "owner ok"`,
    `${c} '--approval-file=/tmp/approval.txt'`,
  ]);

  it.each([
    ...applies,
    'capdesk --book /tmp/book policy set policy.yaml --approval "owner ok"',
    'FOO=1 capdesk ledger adopt strategy.md --approval "owner ok"',
  ])("matches %s", (line) => {
    expect(matches(rule, line)).toBe(true);
  });

  it("covers 16 apply lines, each of the 8 gated commands with both flags", () => {
    expect(applies).toHaveLength(16);
  });

  it.each([
    "capdesk positions import broker.csv --account main --dry-run",
    "capdesk positions add --account main --instrument FUND-A --quantity 1 --dry-run",
    "capdesk prices set prices.csv",
    "capdesk run start --workflow status --dispatch spawn",
    "capdesk context --run r1 --role bookkeeper",
    "capdesk doctor",
    "capdesk artifact submit --kind status-pack pack.md",
    "capdesk artifact submit --kind compliance-verdict verdict.md",
  ])("does not match %s", (line) => {
    expect(matches(rule, line)).toBe(false);
  });
});

describe("CAP-039 criterion 4: no instruction file or harness folder under .capdesk/", () => {
  it("lists no CLAUDE.md, AGENTS.md or GEMINI.md and no .claude or .agents folder there", () => {
    const under = [...files.keys()].filter((p) => p.startsWith(".capdesk/"));
    expect(under.length).toBeGreaterThan(0);
    for (const p of under) {
      const parts = p.split("/");
      expect(["CLAUDE.md", "AGENTS.md", "GEMINI.md"]).not.toContain(
        parts.at(-1),
      );
      expect(parts.slice(0, -1)).not.toContain(".claude");
      expect(parts.slice(0, -1)).not.toContain(".agents");
    }
  });
});

describe("CAP-039 criterion 5: markers only, never named, no comment text", () => {
  it("the only HTML comments are the begin and end marker lines", () => {
    expect(agentsMd.match(/<!--/g)).toHaveLength(2);
    expect(agentsLines[0]).toBe("<!-- capdesk:begin adapter -->");
    expect(agentsLines.at(-1)).toBe("<!-- capdesk:end adapter -->");
    const inside = between.join("\n");
    expect(inside).not.toContain("<!--");
    expect(inside).not.toContain("-->");
    expect(inside).not.toContain("capdesk:begin");
    expect(inside).not.toContain("capdesk:end");
  });
});

describe("CAP-039 criterion 7: one subagent file per role", () => {
  const agentPaths = [...files.keys()].filter((p) =>
    p.startsWith(".claude/agents/"),
  );

  it("there are exactly 5, capdesk-<name>.md for each M0 role", () => {
    expect(roles).toHaveLength(5);
    expect(agentPaths).toEqual(
      roles.map((r) => `.claude/agents/capdesk-${r}.md`),
    );
  });

  for (const name of roles) {
    it(`capdesk-${name}.md: name then description, job byte for byte, the pointer only`, () => {
      const text = files.get(`.claude/agents/capdesk-${name}.md`) ?? "";
      const role = kit.get(`roles/${name}.md`) ?? "";
      const roleFm = frontMatterOf(role);
      const { keys, value, body } = frontMatterOf(text);
      expect(keys).toEqual(["name", "description"]);
      expect(value.name).toBe(`capdesk-${name}`);
      expect(value.description).toBe(roleFm.value.job);
      // One empty line, one paragraph, one final LF.
      expect(body).toMatch(/^\n[^\n]+\n$/);
      const paragraph = body.slice(1, -1);
      expect(paragraph).toBe(
        `You are the capdesk ${name} role. Before anything else, read the file \`.capdesk/kit/roles/${name}.md\` in full and take on that role. Follow its procedure, its bar and its stop conditions exactly.`,
      );
      for (const other of roles.filter((r) => r !== name)) {
        expect(text).not.toContain(`.capdesk/kit/roles/${other}.md`);
      }
      // No line of the role body appears; `---` is the front-matter fence both share.
      const lines = new Set(text.split("\n"));
      for (const line of roleFm.body.split("\n")) {
        if (line !== "" && line !== "---") expect(lines).not.toContain(line);
      }
    });
  }
});

describe("CAP-039 criterion 9: a kit workflow becomes a capdesk skill", () => {
  const role = [
    "---",
    'name: "desk-lead"',
    'job: "Routes each request."',
    "workflows:",
    '  - "status"',
    "core_commands:",
    '  - "context"',
    "web: false",
    'effort: "medium"',
    "pack_budget_bytes: 12288",
    "---",
    "",
    "Run `capdesk context`.",
    "",
  ].join("\n");
  const fixture = (skill: string) =>
    fromRecords(
      `=== roles/desk-lead.md ===\n${role}=== workflows/status/SKILL.md ===\n${skill}`,
    );

  it("writes .claude/skills/capdesk-status/SKILL.md with name and description only", () => {
    const skill =
      '---\nname: "status"\ndescription: "Say where the book stands."\n---\n\n# Status\n\nSteps.\n';
    const out = generate(fixture(skill));
    const text = out.get(".claude/skills/capdesk-status/SKILL.md") ?? "";
    const { keys, value, body } = frontMatterOf(text);
    expect(keys).toEqual(["name", "description"]);
    expect(value).toEqual({
      name: "capdesk-status",
      description: "Say where the book stands.",
    });
    expect(body).toBe("\n# Status\n\nSteps.\n");
    expect(out.get(".capdesk/kit/workflows/status/SKILL.md")).toBe(skill);
  });

  it.each([
    ['---\nname: "status"\n---\n\nBody.\n', "description"],
    [
      '---\nname: "status"\ndescription: "D."\nextra: "x"\n---\n\nBody.\n',
      "extra",
    ],
  ])(
    "refuses a skill whose keys are not name and description (%#)",
    (skill, key) => {
      expect(generateClaudeCode(fixture(skill))).toEqual(
        expect.objectContaining({
          ok: false,
          file: "workflows/status/SKILL.md",
          key,
        }),
      );
    },
  );
});

describe("CAP-039 criterion 10: the capability statement", () => {
  it("one heading, then exactly the two verified lines, and no capability file", () => {
    const headings = between.filter((l) => /^#+ /.test(l));
    expect(
      headings.filter((h) => /^#+ Capability statement$/.test(h)),
    ).toHaveLength(1);
    const at = between.findIndex((l) => /^#+ Capability statement$/.test(l));
    const next = between.findIndex((l, i) => i > at && /^#+ /.test(l));
    const section = between.slice(at + 1, next === -1 ? undefined : next);
    expect(section.filter((l) => l.startsWith("- "))).toEqual([
      "- Can spawn subagents: yes",
      "- Can run headless: yes",
    ]);
    expect(agentsMd).not.toContain("Can limit tools per role");
    expect(agentsMd).not.toContain("Has a web tool");
    expect([...files.keys()].filter((p) => p.includes("capabilit"))).toEqual(
      [],
    );
  });
});

describe("CAP-039 criterion 11: the subagent sentence", () => {
  it("appears exactly once, between the markers and outside any comment", () => {
    const sentence =
      "A capdesk subagent follows its own role file, and only the main conversation acts as the Desk Lead.";
    expect(agentsMd.split(sentence)).toHaveLength(2);
    expect(between).toContain(sentence);
  });
});
