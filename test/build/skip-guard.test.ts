// CAP-099 (owner ruling R5: a skipped test is a failure): the run-time guard. A reporter
// wired in vitest.config.ts fails the run when its results hold a skipped or todo test,
// for any cause the static guard (no-skip.test.ts) cannot see. Each case starts a child
// vitest on a planted file in a temp directory, through a child config that spreads the
// repo's own config, so the reporters under test are the repo's wiring. The root guard
// stays in force; dist/ is not rebuilt. Planted text is built from fragments, so the
// static guard does not see it, and this file never spells the run-if word.
import { spawnSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { configDefaults } from "vitest/config";
import { describe, expect, it } from "vitest";
import config from "../../vitest.config.js";

const root = fileURLToPath(new URL("../../", import.meta.url));
const GUARD = fileURLToPath(new URL("../helpers/skip-guard.ts", import.meta.url));
const NO_ROOT = fileURLToPath(new URL("../helpers/no-root.ts", import.meta.url));
const CONFIG_URL = pathToFileURL(
  fileURLToPath(new URL("../../vitest.config.ts", import.meta.url)),
).href;
const LINE =
  "the test run reported skipped or todo tests, and a skipped test is a failure (owner ruling R5)";
const CHILD_KILL_MS = 50_000;
const CASE_TIMEOUT_MS = 60_000;

const D = ".";
const C = ":";
const K = "skip";
const RUN_IF = "run" + "If";
const HEAD = 'import { expect, it } from "vitest";\n';

interface Child {
  status: number | null;
  lines: string[];
}

/** A child vitest of `body` as planted.test.ts, with the repo's reporters. */
function runPlanted(body: string, args: string[] = []): Child {
  const vitest = join(
    dirname(createRequire(import.meta.url).resolve("vitest/package.json")),
    "vitest.mjs",
  );
  const dir = mkdtempSync(join(tmpdir(), "capdesk-skip-guard-"));
  try {
    writeFileSync(join(dir, "planted.test.ts"), `${HEAD}${body}`);
    const childConfig = join(dir, "vitest.config.mjs");
    writeFileSync(
      childConfig,
      [
        `import base from ${JSON.stringify(CONFIG_URL)};`,
        "export default {",
        "  ...base,",
        `  root: ${JSON.stringify(dir)},`,
        "  test: {",
        "    ...base.test,",
        '    include: ["planted.test.ts"],',
        `    globalSetup: [${JSON.stringify(NO_ROOT)}],`,
        "    coverage: { enabled: false },",
        "  },",
        "};",
        "",
      ].join("\n"),
    );
    const r = spawnSync(
      process.execPath,
      [vitest, "run", "--config", childConfig, ...args],
      {
        cwd: root,
        encoding: "utf8",
        timeout: CHILD_KILL_MS,
        killSignal: "SIGKILL",
        env: { PATH: process.env["PATH"], HOME: process.env["HOME"] },
      },
    );
    expect(r.error).toBeUndefined();
    expect(r.status).not.toBeNull();
    return { status: r.status, lines: `${r.stdout}${r.stderr}`.split("\n") };
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

const CTX = `it("planted ctx", (ctx) => {\n  ctx${D}${K}();\n});\n`;

describe("the run-time skip guard", () => {
  it(
    "(a) a test that skips itself through its context fails the run, listed as skipped",
    { timeout: CASE_TIMEOUT_MS },
    () => {
      const r = runPlanted(CTX);
      expect(r.status).not.toBe(0);
      expect(r.lines).toContain(LINE);
      expect(r.lines).toContain("  skipped: planted.test.ts > planted ctx");
    },
  );

  it(
    "(b) a todo test fails the run, listed as todo",
    { timeout: CASE_TIMEOUT_MS },
    () => {
      const r = runPlanted(
        `it("planted pass", () => {\n  expect(1).toBe(1);\n});\nit${D}todo("planted todo");\n`,
      );
      expect(r.status).not.toBe(0);
      expect(r.lines).toContain(LINE);
      expect(r.lines).toContain("  todo: planted.test.ts > planted todo");
    },
  );

  it(
    "(c) a skip option computed at run time fails the run, listed as skipped",
    { timeout: CASE_TIMEOUT_MS },
    () => {
      const r = runPlanted(
        `const off = Date.now() > 0;\nit("planted option", { ${K}${C} off }, () => {\n  expect(1).toBe(1);\n});\n`,
      );
      expect(r.status).not.toBe(0);
      expect(r.lines).toContain(LINE);
      expect(r.lines).toContain("  skipped: planted.test.ts > planted option");
    },
  );

  it(
    "(d) a run-if on a condition false at run time fails the run, listed as skipped",
    { timeout: CASE_TIMEOUT_MS },
    () => {
      const r = runPlanted(
        `const on = Date.now() < 0;\nit${D}${RUN_IF}(on)("planted cond", () => {\n  expect(1).toBe(1);\n});\n`,
      );
      expect(r.status).not.toBe(0);
      expect(r.lines).toContain(LINE);
      expect(r.lines).toContain("  skipped: planted.test.ts > planted cond");
    },
  );

  it(
    "(e) control: only passing tests exit 0, with no guard line",
    { timeout: CASE_TIMEOUT_MS },
    () => {
      const r = runPlanted(
        `it("planted pass", () => {\n  expect(1).toBe(1);\n});\n`,
      );
      expect(r.status).toBe(0);
      expect(r.lines).not.toContain(LINE);
    },
  );

  it(
    "(f) control: one failing test and no skip exits non-zero, with no guard line",
    { timeout: CASE_TIMEOUT_MS },
    () => {
      const r = runPlanted(
        `it("planted fail", () => {\n  expect(1).toBe(2);\n});\n`,
      );
      expect(r.status).not.toBe(0);
      expect(r.lines).not.toContain(LINE);
    },
  );

  it(
    "(g) a name-filtered run does not count the tests the filter left out",
    { timeout: CASE_TIMEOUT_MS },
    () => {
      const r = runPlanted(
        `it("planted first", () => {\n  expect(1).toBe(1);\n});\nit("planted second", () => {\n  expect(1).toBe(1);\n});\n`,
        ["-t", "planted first"],
      );
      expect(r.status).toBe(0);
      expect(r.lines).not.toContain(LINE);
    },
  );

  it(
    "(h) a name-filtered run still counts a test that skips itself at run time",
    { timeout: CASE_TIMEOUT_MS },
    () => {
      const r = runPlanted(CTX, ["-t", "planted ctx"]);
      expect(r.status).not.toBe(0);
      expect(r.lines).toContain(LINE);
      expect(r.lines).toContain("  skipped: planted.test.ts > planted ctx");
    },
  );

  it("(i) the guard is wired after the default reporters", () => {
    expect(config.test?.reporters).toEqual([
      ...configDefaults.reporters,
      GUARD,
    ]);
  });
});
