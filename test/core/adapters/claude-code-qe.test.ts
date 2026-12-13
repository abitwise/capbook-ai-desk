// CAP-039 QE (cap039-qe): cases the engineer's tests leave open. The ADR-0028
// strict forms that test/kit/role-files-qe.test.ts pins (criteria 6 and 8), the
// direction that matters for a reader (the generator never accepts a role file
// either merged checker refuses), the input-order independence of the file set
// (criterion 1, NFR-01), `description` = `job` under YAML escapes (criterion 7),
// the front-matter end rule on skills (criterion 9, ADR-0031 decision 4), and the
// ADR-0005 rule 1 import rule, which tier (a) lint does not check. The merged
// checkers are read as text and run as they are, by the CAP-063 QE method of
// test/build/src-layout-qe.test.ts; no merged test is edited.
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { runInThisContext } from "node:vm";
import ts from "typescript";
import { describe, expect, it } from "vitest";
import { isCollection, Lexer, parseDocument, visit } from "yaml";
import { generateClaudeCode } from "../../../src/core/adapters/claude-code.js";
import { readRoles, type KitFiles } from "../../../src/core/adapters/kit.js";
import { parseBook } from "../../../src/core/model/yaml.js";
import { toRecords } from "../../helpers/file-records.js";

const root = fileURLToPath(new URL("../../../", import.meta.url));
const read = (rel: string) => readFileSync(`${root}${rel}`, "utf8");

/** The text from `startMark` to the end of the first `endMark` after `afterMark`. */
function slice(
  source: string,
  startMark: string,
  afterMark: string,
  endMark: string,
): string {
  const start = source.indexOf(startMark);
  const after = source.indexOf(afterMark, start);
  const end = source.indexOf(endMark, after);
  if (start === -1 || after === -1 || end === -1) {
    throw new Error(`mark not found: ${startMark}`);
  }
  return source.slice(start, end + endMark.length);
}

/** Transpiles `code` and runs it with `names` bound to `values`; returns `result`. */
function run<T>(
  code: string,
  names: string[],
  values: unknown[],
  result: string,
): T {
  const js = ts.transpileModule(code, {
    compilerOptions: { target: ts.ScriptTarget.ES2022 },
  }).outputText;
  const factory = runInThisContext(
    `(function (${names.join(", ")}) {\n${js}\nreturn ${result};\n})`,
  ) as (...args: unknown[]) => T;
  return factory(...values);
}

const noop = () => undefined;

/** The CAP-034 checker (role-files.test.ts): rules only. */
const checker = run<{
  roleFileProblems: (stem: string, text: string) => string[];
  unusedCommands: (text: string, commands: readonly string[]) => string[];
}>(
  slice(
    read("test/kit/role-files.test.ts"),
    "const KEYS",
    "function unusedCommands",
    "\n}\n",
  ),
  ["Lexer", "parseDocument", "visit", "parseBook"],
  [Lexer, parseDocument, visit, parseBook],
  "{ roleFileProblems, unusedCommands }",
);

/** The CAP-034 QE strict-form guard (role-files-qe.test.ts): rule, VALID and cases. */
const qeSource = read("test/kit/role-files-qe.test.ts");
const strict = run<{
  strictFormProblems: (yaml: string) => string[];
  VALID: string;
  cases: [string, string, RegExp][];
}>(
  slice(qeSource, "function strictFormProblems", "visit(", "\n}\n") +
    slice(qeSource, "  const VALID = [", "const cases", "\n  ];\n"),
  ["parseDocument", "visit", "isCollection", "it", "expect"],
  [parseDocument, visit, isCollection, noop, noop],
  "{ strictFormProblems, VALID, cases }",
);

/** A whole role file around front-matter YAML; the body uses `capdesk context`. */
const roleFile = (yaml: string) =>
  `---\n${yaml}---\n\nRun \`capdesk context\`.\n`;
const kitOf = (text: string): KitFiles =>
  new Map([["roles/desk-lead.md", text]]);

/** Both merged checkers accept the file (rules, body commands, strict forms). */
function checkersAccept(text: string): boolean {
  if (checker.roleFileProblems("desk-lead", text).length > 0) return false;
  const end = text.indexOf("\n---\n", 3);
  const yaml = text.slice(4, end + 1);
  const parsed = parseBook(yaml);
  if (!parsed.ok) return false;
  const commands = (parsed.value as { core_commands: string[] }).core_commands;
  return (
    checker.unusedCommands(text, commands).length === 0 &&
    strict.strictFormProblems(yaml).length === 0
  );
}

describe("CAP-039 QE: the merged checkers load", () => {
  it("finds the strict-form rule, its VALID and at least 9 cases", () => {
    expect(strict.VALID.startsWith('name: "desk-lead"\n')).toBe(true);
    expect(strict.cases.length).toBeGreaterThanOrEqual(9);
    expect(strict.strictFormProblems(strict.VALID)).toEqual([]);
    expect(checkersAccept(roleFile(strict.VALID))).toBe(true);
  });
});

describe("CAP-039 QE criteria 6 and 8: every ADR-0028 strict-form case refuses the kit", () => {
  it("accepts the strict guard's VALID file, and web: true", () => {
    expect(readRoles(kitOf(roleFile(strict.VALID))).ok).toBe(true);
    const webTrue = strict.VALID.replace("web: false", "web: true");
    expect(readRoles(kitOf(roleFile(webTrue))).ok).toBe(true);
  });

  /** The key the refusal must name, from the strict guard's case label. */
  const keyOf = (label: string): string =>
    label.startsWith("web")
      ? "web"
      : label.includes("budget")
        ? "pack_budget_bytes"
        : label.includes("core_commands")
          ? "core_commands"
          : "workflows";

  it.each(strict.cases.map(([label, yaml]) => [label, keyOf(label), yaml]))(
    "%s: no file set, the refusal names the file and %s",
    (_, key, yaml) => {
      const kit = new Map([
        ["charter.md", "# Charter\n"],
        ["roles/desk-lead.md", roleFile(yaml)],
      ]);
      const out = generateClaudeCode(kit);
      expect(out).not.toHaveProperty("files");
      expect(out).toMatchObject({ ok: false, file: "roles/desk-lead.md", key });
    },
  );
});

describe("CAP-039 QE criterion 8: the reader never accepts what a merged checker refuses", () => {
  const swap = (from: string, to: string): string => {
    if (!strict.VALID.includes(from)) throw new Error(`not in VALID: ${from}`);
    return strict.VALID.replace(from, to);
  };
  // Forms outside both fixture tables. A file the generator accepts must pass
  // role-files.test.ts and role-files-qe.test.ts; the generator may be stricter.
  const fixtures: [string, string][] = [
    ["a double-quoted key", swap('name: "desk-lead"', '"name": "desk-lead"')],
    ["a single-quoted key", swap("web: false", "'web': false")],
    ["an explicit ? key", swap("web: false", "? web\n: false")],
    [
      "a duplicate key",
      swap('effort: "medium"', 'effort: "medium"\neffort: "high"'),
    ],
    ["a %YAML directive", `%YAML 1.2\n${strict.VALID}`],
    ["a document end marker", `${strict.VALID}...\n`],
    ["a leading-zero budget", swap("12288", "012288")],
    ["an octal budget", swap("12288", "0o30000")],
    ["a null list entry", swap('  - "setup"', "  - null")],
    ["a tab-indented list entry", swap('  - "setup"', '\t- "setup"')],
    ["every line indented one space", strict.VALID.replace(/^(?=.)/gm, " ")],
    [
      "a job with a \\u0041 escape",
      swap('"Routes each request."', '"Routes\\u0041"'),
    ],
    [
      "a job with a \\u00e9 escape",
      swap('"Routes each request."', '"Routes\\u00e9"'),
    ],
    [
      "a job with a \\t escape",
      swap('"Routes each request."', '"Routes\\tnow"'),
    ],
    [
      "a job with quote, backslash, colon, hash",
      swap('"Routes each request."', '"Say \\"hi\\" \\\\ now: # ok \'x\'"'),
    ],
  ];

  it.each(fixtures)("%s", (_, yaml) => {
    const text = roleFile(yaml);
    if (readRoles(kitOf(text)).ok) expect(checkersAccept(text)).toBe(true);
  });

  it("refuses the forms ADR-0028 decision 2 rules out that the CAP-034 checker reads as valid", () => {
    // Under the YAML 1.2 core schema these parse to the valid values; the
    // generator refuses them by form, as the strict guard does.
    for (const yaml of [swap("12288", "012288"), swap("12288", "0o30000")]) {
      expect(readRoles(kitOf(roleFile(yaml)))).toMatchObject({
        ok: false,
        key: "pack_budget_bytes",
      });
    }
  });
});

describe("CAP-039 QE criterion 7: description is job byte for byte under YAML escapes", () => {
  it.each([
    "Say \\\"hi\\\" \\\\ now: # ok 'x'",
    "Gate: no broken rule, missing check or untraceable number.",
    "50% of {all} [items] & *more* | ! ? - > @ `tick`",
  ])("job %s", (quoted) => {
    const text = roleFile(
      strict.VALID.replace('"Routes each request."', `"${quoted}"`),
    );
    const role = readRoles(kitOf(text));
    if (!role.ok) throw new Error(JSON.stringify(role));
    const out = generateClaudeCode(kitOf(text));
    if (!out.ok) throw new Error(JSON.stringify(out));
    const agent = out.files.get(".claude/agents/capdesk-desk-lead.md") ?? "";
    const end = agent.indexOf("\n---\n", 3);
    const fm = parseBook(agent.slice(4, end + 1));
    expect(fm.ok && fm.value).toEqual({
      name: "capdesk-desk-lead",
      description: role.roles[0]?.job,
    });
  });
});

describe("CAP-039 QE criterion 1: the file set does not depend on the kit's Map order", () => {
  const golden = read("test/golden/adapters/claude-code.golden.txt");
  const paths = execFileSync(
    "git",
    ["-C", root, "ls-files", "-z", "--", "kit"],
    {
      encoding: "utf8",
    },
  )
    .split("\0")
    .filter((p) => p !== "");
  const entries = paths.map((p): [string, string] => [
    p.slice("kit/".length),
    read(p),
  ]);

  it.each([
    ["reversed", [...entries].reverse()],
    ["rotated", [...entries.slice(3), ...entries.slice(0, 3)]],
  ])(
    "%s kit order: the golden, byte for byte, and the kit Map unchanged",
    (_, order) => {
      const kit = new Map(order);
      const before = [...kit];
      const out = generateClaudeCode(kit);
      if (!out.ok) throw new Error(JSON.stringify(out));
      expect(toRecords(out.files)).toBe(golden);
      expect([...kit]).toEqual(before);
    },
  );
});

describe("CAP-039 QE criterion 9: skill front matter follows the same end rule", () => {
  const role = roleFile(strict.VALID);
  const withSkill = (skill: string): KitFiles =>
    new Map([
      ["roles/desk-lead.md", role],
      ["workflows/status/SKILL.md", skill],
    ]);

  it.each([
    [
      '---\nname: "status"\ndescription: "D."\n---',
      "front matter not closed",
      null,
    ],
    ['name: "status"\ndescription: "D."\n\nBody.\n', "no front matter", null],
    [
      '---\nname: "status"\ndescription: 12\n---\n\nBody.\n',
      "not a string",
      "description",
    ],
  ])("refuses %j: %s, naming the skill file", (skill, reason, key) => {
    const out = generateClaudeCode(withSkill(skill));
    expect(out).not.toHaveProperty("files");
    expect(out).toMatchObject({
      ok: false,
      file: "workflows/status/SKILL.md",
      key,
      reason: expect.stringContaining(reason) as unknown,
    });
  });

  it("keeps the skill body byte for byte, HTML comments included, and escapes the description", () => {
    const body =
      "\n# Status\n\n<!-- placeholder -->\n\nRun `capdesk context`.\n";
    const skill = `---\nname: "status"\ndescription: "Say \\"where\\": #1"\n---\n${body}`;
    const out = generateClaudeCode(withSkill(skill));
    if (!out.ok) throw new Error(JSON.stringify(out));
    const text = out.files.get(".claude/skills/capdesk-status/SKILL.md") ?? "";
    const end = text.indexOf("\n---\n", 3);
    expect(text.slice(end + 5)).toBe(body);
    const fm = parseBook(text.slice(4, end + 1));
    expect(fm.ok && fm.value).toEqual({
      name: "capdesk-status",
      description: 'Say "where": #1',
    });
  });
});

describe("CAP-039 QE: ADR-0005 rule 1 import rule (review-enforced; tier (a) does not check it)", () => {
  // kit.ts and each <harness>.ts import only each other, src/core/model/,
  // src/core/codes.ts, src/core/result.ts and bare yaml. No node: specifier.
  const allowed =
    /^(?:yaml|\.\.\/model\/[a-z-]+\.js|\.\.\/codes\.js|\.\.\/result\.js|\.\/(?:kit|claude-code|antigravity)\.js)$/;

  it.each(["src/core/adapters/kit.ts", "src/core/adapters/claude-code.ts"])(
    "%s imports only what the rule allows",
    (file) => {
      const specifiers = [
        ...read(file).matchAll(
          /^\s*(?:import|export)\b[^;]*?\bfrom\s+"([^"]+)"/gms,
        ),
      ].map((m) => m[1] ?? "");
      expect(specifiers.length).toBeGreaterThan(0);
      expect(specifiers.filter((s) => !allowed.test(s))).toEqual([]);
      expect(read(file)).not.toMatch(/\bimport\s*\(|\brequire\s*\(/);
    },
  );
});
