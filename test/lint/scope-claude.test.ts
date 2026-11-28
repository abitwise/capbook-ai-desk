// Lint scope (ADR-0002 rule 2, gf-arch23): the repository-root `.claude/` folder
// (git-ignored agent worktrees) is ignored; `.claude` below the root is still linted.
import { fileURLToPath } from "node:url";
import { ESLint } from "eslint";
import { describe, expect, it } from "vitest";

const root = fileURLToPath(new URL("../../", import.meta.url));
const eslint = new ESLint({ cwd: root });

describe("lint scope: .claude/", () => {
  it.each([".claude/worktrees/agent-x/src/core/model/a.ts", ".claude/x.js"])(
    "ignores %s",
    async (path) => {
      expect(await eslint.isPathIgnored(`${root}${path}`)).toBe(true);
    },
  );

  it.each([
    "src/core/model/x.ts",
    "src/cli/x.ts",
    "test/lint/scope.test.ts",
    "tools/capdesk-probe/x.js",
    "claude/x.ts",
    "src/.claude/x.ts",
    ".claude-x/y.js",
  ])("lints %s", async (path) => {
    expect(await eslint.isPathIgnored(`${root}${path}`)).toBe(false);
  });
});
