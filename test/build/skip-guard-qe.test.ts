// CAP-099 QE: more ways a run can hold a test that did not run, each checked against the
// run-time guard (test/helpers/skip-guard.ts) through a child vitest on a planted file,
// as in skip-guard.test.ts: a child config spreads the repo's own config, so the
// reporters are the repo's wiring, and the root guard stays in force. Planted text is
// built from fragments, so the static guard (no-skip.test.ts) does not see it.
import { spawnSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { describe, expect, it } from "vitest";

const root = fileURLToPath(new URL("../../", import.meta.url));
const GUARD = fileURLToPath(new URL("../helpers/skip-guard.ts", import.meta.url));
const NO_ROOT = fileURLToPath(new URL("../helpers/no-root.ts", import.meta.url));
const CONFIG_URL = pathToFileURL(
  fileURLToPath(new URL("../../vitest.config.ts", import.meta.url)),
).href;
const LINE =
  "the test run reported skipped or todo tests, and a skipped test is a failure (owner ruling R5)";
const CHILD_KILL_MS = 50_000;
const CASE = { timeout: 60_000 };

const D = ".";
const C = ":";
const K = "skip";
const O = "only";
const HEAD =
  'import { beforeAll, beforeEach, describe, expect, it } from "vitest";\n';
const PASS = 'it("planted pass", () => {\n  expect(1).toBe(1);\n});\n';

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
  const dir = mkdtempSync(join(tmpdir(), "capdesk-skip-guard-qe-"));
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
        // CI unset, as on a developer host: vitest itself refuses the only modifier
        // when CI is set, so q2 checks the guard where vitest does not.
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

describe("the run-time skip guard (QE)", () => {
  it("(q1) a test with no function is a todo the static guard cannot see: listed as todo", CASE, () => {
    const r = runPlanted(`${PASS}it("planted bare");\n`);
    expect(r.status).not.toBe(0);
    expect(r.lines).toContain(LINE);
    expect(r.lines).toContain("  todo: planted.test.ts > planted bare");
  });

  it("(q2) the only modifier beside another test: the other is listed as skipped", CASE, () => {
    const r = runPlanted(
      `${PASS}it${D}${O}("planted solo", () => {\n  expect(1).toBe(1);\n});\n`,
    );
    expect(r.status).not.toBe(0);
    expect(r.lines).toContain(LINE);
    expect(r.lines).toContain("  skipped: planted.test.ts > planted pass");
  });

  it("(q3) a group skip option computed at run time: its tests are listed as skipped", CASE, () => {
    const r = runPlanted(
      `${PASS}const off = Date.now() > 0;\ndescribe("planted group", { ${K}${C} off }, () => {\n  it("inner", () => {\n    expect(1).toBe(1);\n  });\n});\n`,
    );
    expect(r.status).not.toBe(0);
    expect(r.lines).toContain(LINE);
    expect(r.lines).toContain(
      "  skipped: planted.test.ts > planted group > inner",
    );
  });

  it("(q4) a context skip in a beforeEach hook: the test is listed as skipped", CASE, () => {
    const r = runPlanted(
      `${PASS}describe("planted hook", () => {\n  beforeEach((ctx) => {\n    ctx${D}${K}();\n  });\n  it("inner", () => {\n    expect(1).toBe(1);\n  });\n});\n`,
    );
    expect(r.status).not.toBe(0);
    expect(r.lines).toContain(LINE);
    expect(r.lines).toContain(
      "  skipped: planted.test.ts > planted hook > inner",
    );
  });

  it("(q5) a failing beforeAll: the run fails, and the tests it stopped are listed as skipped", CASE, () => {
    const r = runPlanted(
      `describe("planted setup", () => {\n  beforeAll(() => {\n    throw new Error("planted boom");\n  });\n  it("first", () => {\n    expect(1).toBe(1);\n  });\n});\n`,
    );
    expect(r.status).not.toBe(0);
    expect(r.lines).toContain(LINE);
    expect(r.lines).toContain(
      "  skipped: planted.test.ts > planted setup > first",
    );
  });

  it("(q6) a CLI reporter list replaces the config's; naming the guard on it keeps the guard", CASE, () => {
    const body = `${PASS}it("planted ctx", (ctx) => {\n  ctx${D}${K}();\n});\n`;
    const off = runPlanted(body, ["--reporter=default", "--reporter=json"]);
    expect(off.status).toBe(0);
    expect(off.lines).not.toContain(LINE);
    const on = runPlanted(body, [
      "--reporter=default",
      "--reporter=json",
      `--reporter=${GUARD}`,
    ]);
    expect(on.status).not.toBe(0);
    expect(on.lines).toContain(LINE);
    expect(on.lines).toContain("  skipped: planted.test.ts > planted ctx");
  });
});
