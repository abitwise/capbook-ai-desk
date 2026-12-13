// CAP-039 criteria 6 and 8 (ADR-0028 decision 3, ADR-0031 decision 4, CAP-034 QE
// G7): the generator's role reader refuses a bad role file with no file set, and
// agrees with the merged CAP-034 checker. The checker and its VALID file and
// negative cases are file-local to test/kit/role-files.test.ts, so this file reads
// that file's text, slices them out and runs that exact code (the CAP-063 QE
// method of test/build/src-layout-qe.test.ts); it copies no rule and edits no
// merged test.
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { runInThisContext } from "node:vm";
import ts from "typescript";
import { describe, expect, it } from "vitest";
import { Lexer, parseDocument, visit } from "yaml";
import { generateClaudeCode } from "../../../src/core/adapters/claude-code.js";
import {
  M0_COMMANDS,
  readRoles,
  type KitRefusal,
} from "../../../src/core/adapters/kit.js";
import { parseBook } from "../../../src/core/model/yaml.js";
import { fromRecords } from "../../helpers/file-records.js";

interface Checker {
  roleFileProblems: (stem: string, text: string) => string[];
  unusedCommands: (text: string, commands: readonly string[]) => string[];
  frontMatter: (text: string) => { yaml: string } | { problem: string };
  M0_COMMANDS: ReadonlySet<string>;
  VALID: string;
  cases: [string, string, RegExp][];
}

const source = readFileSync(
  fileURLToPath(new URL("../../kit/role-files.test.ts", import.meta.url)),
  "utf8",
);

/** The text from `startMark` to the end of the first `endMark` after `afterMark`. */
function between(
  startMark: string,
  afterMark: string,
  endMark: string,
): string {
  const start = source.indexOf(startMark);
  const end = source.indexOf(endMark, source.indexOf(afterMark, start));
  if (start === -1 || end === -1)
    throw new Error(`mark not found: ${startMark}`);
  return source.slice(start, end + endMark.length);
}

function loadChecker(): Checker {
  // The rules: KEYS through unusedCommands. The fixtures: VALID through the
  // cases table (it holds one `it` call, given a no-op here).
  const code =
    between("const KEYS", "function unusedCommands", "\n}\n") +
    between("  const VALID = [", "const cases", "\n  ];\n");
  const js = ts.transpileModule(code, {
    compilerOptions: { target: ts.ScriptTarget.ES2022 },
  }).outputText;
  const factory = runInThisContext(
    `(function (Lexer, parseDocument, visit, parseBook, it) {\n${js}\nreturn { roleFileProblems, unusedCommands, frontMatter, M0_COMMANDS, VALID, cases };\n})`,
  ) as (...args: unknown[]) => Checker;
  return factory(Lexer, parseDocument, visit, parseBook, () => undefined);
}

const checker = loadChecker();

/** The CAP-034 checker's verdict on `roles/desk-lead.md`: true when it accepts. */
function checkerAccepts(text: string): boolean {
  if (checker.roleFileProblems("desk-lead", text).length > 0) return false;
  const fm = checker.frontMatter(text);
  if (!("yaml" in fm)) return false;
  const parsed = parseBook(fm.yaml);
  const commands =
    parsed.ok && typeof parsed.value === "object" && parsed.value !== null
      ? (parsed.value as { core_commands?: unknown }).core_commands
      : undefined;
  return (
    Array.isArray(commands) &&
    checker.unusedCommands(text, commands as string[]).length === 0
  );
}

const kitOf = (text: string) => new Map([["roles/desk-lead.md", text]]);

function refusalOf(text: string): KitRefusal {
  const read = readRoles(kitOf(text));
  if (read.ok) throw new Error("expected a refusal");
  return read;
}

const { VALID } = checker;
const swap = (from: string, to: string): string => {
  if (!VALID.includes(from)) throw new Error(`not in VALID: ${from}`);
  return VALID.replace(from, to);
};

describe("CAP-039: the checker under test is the one in role-files.test.ts", () => {
  it("finds the rules, VALID and the negative cases", () => {
    expect(VALID.startsWith("---\n")).toBe(true);
    expect(checker.cases.length).toBeGreaterThanOrEqual(28);
    expect(checker.roleFileProblems("desk-lead", VALID)).toEqual([]);
  });

  it("the generator's M0 command list equals the checker's", () => {
    expect([...M0_COMMANDS].sort()).toEqual([...checker.M0_COMMANDS].sort());
  });
});

describe("CAP-039: readRoles reads a valid role file", () => {
  it("gives the name and job of the CAP-034 VALID file", () => {
    expect(readRoles(kitOf(VALID))).toEqual({
      ok: true,
      roles: [{ name: "desk-lead", job: "Routes each request." }],
    });
  });

  it("skips kit files that are not roles/<stem>.md", () => {
    const kit = new Map([
      ["charter.md", "# Charter\n"],
      ["roles/sub/x.md", "no front matter\n"],
    ]);
    expect(readRoles(kit)).toEqual({ ok: true, roles: [] });
  });
});

describe("CAP-039 criterion 6: a bad role file refuses the whole kit", () => {
  // Fixture kits as `=== <path> ===` records (ADR-0005 rule 3): a good role
  // beside the bad one, so a partial file set would be visible.
  const kitWith = (bad: string) =>
    fromRecords(
      `=== charter.md ===\n# Charter\n=== roles/desk-lead.md ===\n${bad}=== roles/strategist.md ===\n${VALID.replace('"desk-lead"', '"strategist"')}`,
    );

  it.each([
    ["a missing key", swap('effort: "medium"\n', ""), "effort"],
    [
      "an extra key",
      swap("web: false", 'web: false\ncore-commands:\n  - "init"'),
      "core-commands",
    ],
    ["a quoted web", swap("web: false", 'web: "false"'), "web"],
    ["effort max", swap('"medium"', '"max"'), "effort"],
  ])("%s: no file set, the refusal names the file and %s", (_, bad, key) => {
    const kit = kitWith(bad);
    expect(readRoles(kit).ok).toBe(false);
    const out = generateClaudeCode(kit);
    expect(out).not.toHaveProperty("files");
    expect(out).toMatchObject({ ok: false, file: "roles/desk-lead.md", key });
  });
});

describe("CAP-039: strict forms the CAP-034 checker leaves to role-files-qe.test.ts", () => {
  it.each([
    ["web: False", swap("web: false", "web: False"), "web"],
    ["a float budget", swap("12288", "12288.0"), "pack_budget_bytes"],
    [
      "a flow list",
      swap(
        'workflows:\n  - "setup"\n  - "status"',
        'workflows: ["setup", "status"]',
      ),
      "workflows",
    ],
    [
      "a block scalar",
      swap('job: "Routes each request."', "job: |\n  Routes."),
      "job",
    ],
    [
      "a name that is not the stem",
      swap('"desk-lead"', '"strategist"'),
      "name",
    ],
    [
      "a listed command the body never uses",
      swap('  - "run start"', '  - "run finish"\n  - "run start"'),
      "core_commands",
    ],
  ])("refuses %s, naming the key %s", (_, text, key) => {
    expect(refusalOf(text)).toMatchObject({ file: "roles/desk-lead.md", key });
  });
});

describe("CAP-039 criterion 8: the reader and the CAP-034 checker agree", () => {
  const noLf = VALID.slice(0, VALID.indexOf("\n---\n") + 4);
  // The fixture set beyond the checker's own cases, as records.
  const extra = fromRecords(
    `=== only-front-matter-no-lf ===\n${noLf}\n=== closing-lf-then-body ===\n${VALID}`,
  );
  const onlyFrontMatter = (extra.get("only-front-matter-no-lf") ?? "").slice(
    0,
    -1,
  );

  it("the no-LF fixture is front matter only, closing --- last with no LF", () => {
    expect(onlyFrontMatter.endsWith("\n---")).toBe(true);
    expect(onlyFrontMatter.startsWith("---\n")).toBe(true);
  });

  const fixtures: [string, string, boolean][] = [
    ["the VALID file", VALID, true],
    [
      "closing --- then LF and a body",
      extra.get("closing-lf-then-body") ?? "",
      true,
    ],
    ["front matter only, closing --- with no LF", onlyFrontMatter, false],
    ...checker.cases.map(([label, text]): [string, string, boolean] => [
      label,
      text,
      false,
    ]),
  ];

  it.each(fixtures)("%s: both give the same verdict", (_, text, accepted) => {
    expect(checkerAccepts(text)).toBe(accepted);
    expect(readRoles(kitOf(text)).ok).toBe(accepted);
  });

  it("both refuse the no-LF case with front matter not closed, naming the file", () => {
    expect(checker.roleFileProblems("desk-lead", onlyFrontMatter)).toEqual([
      "front matter not closed",
    ]);
    expect(refusalOf(onlyFrontMatter)).toEqual({
      ok: false,
      file: "roles/desk-lead.md",
      key: null,
      reason: "front matter not closed",
    });
  });
});
