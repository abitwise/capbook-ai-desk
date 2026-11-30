// CAP-099 QE (owner ruling R5: a skipped test is a failure). A test file that the vitest
// include never picks up never runs, on any leg, and it is never reported: the static
// guard (no-skip.test.ts) reads only test/, and the run-time guard (skip-guard.ts) sees
// only the tests a run collected. This guard reads every tracked file and fails, naming
// it, on a file that looks like a test, or registers tests, but sits outside the include:
// a .spec name, another extension (.mts, .tsx, .js), or a test file outside test/.
// test/fixtures/ is exempt: the config excludes it on purpose, and it holds data.
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import config from "../../vitest.config.js";

const root = fileURLToPath(new URL("../../", import.meta.url));

// The include and exclude below mirror vitest.config.ts; the first test pins them, so a
// config change fails here first, and this mirror is updated with it.
const INCLUDE = ["test/**/*.test.ts"];
const EXCLUDE = ["test/fixtures/**", "node_modules/**"];
const INCLUDED = /^test\/(?:[^/]+\/)*[^/.][^/]*\.test\.ts$/;
const EXEMPT = /^(?:test\/fixtures|node_modules)\//;
const TEST_NAME = /\.(?:test|spec)\.[cm]?[jt]sx?$/;
const SCRIPT = /\.[cm]?[jt]sx?$/;
// A named import of a test-registering function from vitest (an alias keeps its source
// name before "as"), or a namespace or default import of vitest.
const NAMED = /import\s+\{([^}]*)\}\s*from\s*["']vitest["']/g;
const WHOLE = /import\s+(?:\*\s+as\s+[\w$]+|[\w$]+)\s+from\s*["']vitest["']/;
const REGISTER = new Set(["it", "test", "describe", "suite", "bench"]);

function registers(text: string): boolean {
  if (WHOLE.test(text)) return true;
  for (const m of text.matchAll(NAMED)) {
    const names = (m[1] ?? "")
      .split(",")
      .map((part) => part.trim().replace(/^type\s+/, "").split(/\s+as\s+/)[0]);
    if (names.some((name) => name !== undefined && REGISTER.has(name)))
      return true;
  }
  return false;
}

/** Why `file` (repo-relative, POSIX) holds tests that never run, or undefined. */
function orphan(file: string, text: string): string | undefined {
  if (EXEMPT.test(file) || INCLUDED.test(file)) return undefined;
  if (TEST_NAME.test(file)) return `${file}: a test file name outside the include`;
  if (SCRIPT.test(file) && registers(text))
    return `${file}: registers tests outside the include`;
  return undefined;
}

// GIT_* is stripped so a hook-set GIT_DIR or GIT_INDEX_FILE cannot redirect the read
// (the test/build/invisible-chars.test.ts precedent).
function tracked(): string[] {
  const env = Object.fromEntries(
    Object.entries(process.env).filter(([key]) => !key.startsWith("GIT_")),
  );
  const out = execFileSync("git", ["ls-files", "-z"], {
    cwd: root,
    env,
    encoding: "utf8",
    timeout: 30_000,
  });
  return out.split("\0").filter((name) => name !== "");
}

const V = "vitest";
const REG = `import { describe, expect, it } from "${V}";\n`;

describe("no test file outside the vitest include", () => {
  it("the mirror matches the config: include, exclude, and no global test functions", () => {
    expect(config.test?.include).toEqual(INCLUDE);
    expect(config.test?.exclude).toEqual(EXCLUDE);
    expect(config.test?.globals).toBeUndefined();
  });

  it.each([
    ["test/a.spec.ts", ""],
    ["test/a.test.mts", ""],
    ["test/a.test.tsx", ""],
    ["test/a.test.js", ""],
    ["test/core/a.spec.mjs", ""],
    ["src/core/a.test.ts", ""],
    ["scripts/a.test.mjs", ""],
    ["a.test.ts", ""],
    ["test/helpers/a.ts", REG],
    ["test/helpers/a.ts", `import { it as check } from "${V}";\n`],
    ["test/helpers/a.ts", `import {\n  test,\n} from '${V}';\n`],
    ["test/helpers/a.ts", `import * as vt from "${V}";\n`],
    ["src/a.ts", `import { describe } from "${V}";\n`],
  ])("reports %s (text %j)", (file, text) => {
    expect(orphan(file, text)).toContain(file);
  });

  it.each([
    ["test/a.test.ts", REG],
    ["test/core/book/a.test.ts", REG],
    ["test/fixtures/a.spec.ts", REG],
    ["test/fixtures/x/a.test.mjs", ""],
    ["node_modules/x/a.test.js", ""],
    ["test/helpers/book.ts", `import { afterEach } from "${V}";\n`],
    ["test/helpers/doctor.ts", `import { afterEach, expect } from "${V}";\n`],
    ["test/helpers/a.ts", `import type { TestContext } from "${V}";\n`],
    ["test/helpers/a.ts", `import { configDefaults } from "${V}/config";\n`],
    ["src/a.ts", "export const latest = 1;\n"],
    ["docs/a.md", REG],
  ])("does not report %s (text %j)", (file, text) => {
    expect(orphan(file, text)).toBeUndefined();
  });

  it("finds no tracked file whose tests never run", () => {
    const found = tracked()
      .filter((file) => existsSync(join(root, file)))
      .flatMap((file) => {
        const text = SCRIPT.test(file)
          ? readFileSync(join(root, file), "utf8")
          : "";
        const why = orphan(file, text);
        return why === undefined ? [] : [why];
      });
    expect(found).toEqual([]);
  });
});
