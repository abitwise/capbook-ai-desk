// CAP-034 QE (ADR-0028 decisions 1 and 2): front-matter rules the role-file checker in
// role-files.test.ts does not enforce. Under the YAML 1.2 core schema the checker accepts
// `web: False` or `web: FALSE` (decision 1: "`true` or `false` only"), a float budget such
// as `12288.0` or `1.2288e4` (decision 1: an integer), and flow collections such as
// `workflows: ["setup"]` (decision 2: "The YAML is block style"). These guards pin the
// real kit files to the stringifyBook form decision 2 names, each with negative cases.
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { isCollection, parseDocument, visit } from "yaml";

const root = fileURLToPath(new URL("../../", import.meta.url));
const ROLES_DIR = `${root}kit/roles/`;

/** The YAML between the opening `---` line and the closing `---` line, or null. */
function frontMatterYaml(text: string): string | null {
  if (!text.startsWith("---\n")) return null;
  const end = text.indexOf("\n---\n", 3);
  return end === -1 ? null : text.slice(4, end + 1);
}

/** Decision 1 and 2 forms: plain `true`/`false`, plain decimal integer, block style only. */
function strictFormProblems(yaml: string): string[] {
  const out: string[] = [];
  const lines = yaml.split("\n");
  const webLines = lines.filter((l) => l.startsWith("web:"));
  if (
    webLines.length > 0 &&
    !webLines.every((l) => /^web: (true|false)$/.test(l))
  ) {
    out.push("web: not written as plain true or false");
  }
  const budgetLines = lines.filter((l) => l.startsWith("pack_budget_bytes:"));
  if (
    budgetLines.length > 0 &&
    !budgetLines.every((l) => /^pack_budget_bytes: [1-9][0-9]*$/.test(l))
  ) {
    out.push("pack_budget_bytes: not written as a plain decimal integer");
  }
  visit(parseDocument(yaml), {
    Node(_key, node) {
      if (isCollection(node) && node.flow === true) {
        out.push("front matter holds a flow collection");
      }
    },
  });
  return out;
}

const stems = existsSync(ROLES_DIR)
  ? readdirSync(ROLES_DIR)
      .filter((f) => f.endsWith(".md"))
      .map((f) => f.slice(0, -3))
      .sort()
  : [];

describe("kit role files: strict scalar and block forms (CAP-034 QE, ADR-0028)", () => {
  it("finds the five M0 role files", () => {
    expect(stems).toEqual(
      expect.arrayContaining([
        "bookkeeper",
        "compliance-checker",
        "desk-lead",
        "portfolio-analyst",
        "strategist",
      ]),
    );
  });

  for (const stem of stems) {
    it(`${stem}.md writes web, the budget and every collection in the decision 2 form`, () => {
      const yaml = frontMatterYaml(
        readFileSync(`${ROLES_DIR}${stem}.md`, "utf8"),
      );
      expect(yaml).not.toBeNull();
      expect(strictFormProblems(yaml ?? "")).toEqual([]);
    });
  }
});

describe("the strict-form guard can fail (negative cases)", () => {
  const VALID = [
    'name: "desk-lead"',
    'job: "Routes each request."',
    "workflows:",
    '  - "setup"',
    '  - "status"',
    "core_commands:",
    '  - "context"',
    "web: false",
    'effort: "medium"',
    "pack_budget_bytes: 12288",
    "",
  ].join("\n");
  const swap = (from: string, to: string): string => {
    if (!VALID.includes(from)) throw new Error(`not in VALID: ${from}`);
    return VALID.replace(from, to);
  };

  it("accepts the valid front matter, and web: true", () => {
    expect(strictFormProblems(VALID)).toEqual([]);
    expect(strictFormProblems(swap("web: false", "web: true"))).toEqual([]);
  });

  it("the frontMatterYaml helper reads a role file's front matter", () => {
    expect(frontMatterYaml(`---\n${VALID}---\n\nBody.\n`)).toBe(VALID);
    expect(frontMatterYaml("# No front matter\n")).toBeNull();
    expect(frontMatterYaml(`---\n${VALID}`)).toBeNull();
  });

  const cases: [string, string, RegExp][] = [
    ["web: False", swap("web: false", "web: False"), /web: not written/],
    ["web: FALSE", swap("web: false", "web: FALSE"), /web: not written/],
    ["web: TRUE", swap("web: false", "web: TRUE"), /web: not written/],
    [
      "a float budget 12288.0",
      swap("12288", "12288.0"),
      /pack_budget_bytes: not/,
    ],
    [
      "an exponent budget 1.2288e4",
      swap("12288", "1.2288e4"),
      /pack_budget_bytes: not/,
    ],
    ["a hex budget 0x3000", swap("12288", "0x3000"), /pack_budget_bytes: not/],
    [
      "a signed budget +12288",
      swap("12288", "+12288"),
      /pack_budget_bytes: not/,
    ],
    [
      "a flow workflows list",
      swap(
        'workflows:\n  - "setup"\n  - "status"',
        'workflows: ["setup", "status"]',
      ),
      /flow collection/,
    ],
    [
      "a flow core_commands list",
      swap('core_commands:\n  - "context"', 'core_commands: ["context"]'),
      /flow collection/,
    ],
  ];

  for (const [label, text, want] of cases) {
    it(`refuses ${label}`, () => {
      expect(strictFormProblems(text).join("\n")).toMatch(want);
    });
  }
});
