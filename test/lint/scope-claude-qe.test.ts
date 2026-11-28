// QE/E2E re-check of CAP-059 (ADR-0002 rule 2, gf-arch23). scope-claude.test.ts holds
// the ticket's criterion 1 and 2 paths. These cases add the other paths the ADR names,
// path shapes near `.claude` that a looser or misspelt pattern would hide, and a pin
// on the global ignores list itself: `".claude/**"`, `".claude"` and `".claude/*"`
// give the same isPathIgnored answers as `".claude/"`, so only the pin tells them apart.
import { fileURLToPath } from "node:url";
import { ESLint } from "eslint";
import { describe, expect, it } from "vitest";

const root = fileURLToPath(new URL("../../", import.meta.url));
const eslint = new ESLint({ cwd: root });

describe("lint scope: .claude/, QE edge cases", () => {
  it.each([
    ".claude/skills/s/run.mjs",
    ".claude/settings.js",
    ".claude/.hidden.js",
    ".claude/a/b/c/d.cts",
    ".claude/worktrees/agent-x/eslint.config.js",
    ".claude/worktrees/agent-x/.claude/y.js",
  ])("ignores %s", async (path) => {
    expect(await eslint.isPathIgnored(`${root}${path}`)).toBe(true);
  });

  it.each([
    // Named in ADR-0002 gf-arch23 as staying linted.
    "test/.claude/x.ts",
    "x/.claude/y.js",
    ".claudex.js",
    "eslint.config.js",
    // A .claude folder deeper below the root.
    "src/core/model/.claude/x.ts",
    "tools/.claude/x.js",
    // Root dot files and dot folders that only look like .claude.
    ".claude.js",
    ".claude.config.mjs",
    ".claudex/y.js",
    "x.claude/y.js",
    ".github/x.js",
    // Case differs: the pattern is case-sensitive.
    ".CLAUDE/x.js",
  ])("lints %s", async (path) => {
    expect(await eslint.isPathIgnored(`${root}${path}`)).toBe(false);
  });

  it("lints a .claude folder below the root as a real lint run, not as ignored", async () => {
    const [result] = await eslint.lintText("export const a = 1;\n", {
      filePath: `${root}test/.claude/x.js`,
    });
    const messages = result?.messages ?? [];
    expect(messages.filter((m) => m.message.includes("File ignored"))).toEqual(
      [],
    );
  });

  it("reports a root .claude file as ignored in a lint run", async () => {
    const [result] = await eslint.lintText("export const a = 1;\n", {
      filePath: `${root}.claude/x.js`,
    });
    const messages = result?.messages ?? [];
    expect(messages.some((m) => m.message.includes("File ignored"))).toBe(true);
  });

  it("keeps the global ignores exactly as ADR-0002 rule 2 lists them", async () => {
    // A computed specifier keeps the config file out of the typecheck program.
    const configUrl = new URL("../../eslint.config.js", import.meta.url).href;
    const mod = (await import(configUrl)) as {
      default: Record<string, unknown>[];
    };
    const globalIgnores = mod.default.filter(
      (entry) =>
        "ignores" in entry &&
        Object.keys(entry).every((key) => key === "ignores" || key === "name"),
    );
    expect(globalIgnores.flatMap((entry) => entry.ignores)).toEqual([
      "dist/",
      "coverage/",
      "test/fixtures/",
      "tools/grugops/",
      ".claude/",
    ]);
  });
});
