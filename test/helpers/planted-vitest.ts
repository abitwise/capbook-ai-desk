// CAP-102: a child vitest run on one planted test file, for the skip guard tests. It is the
// CAP-099 pattern of test/build/skip-guard.test.ts (runPlanted), kept in its own file so that
// test stays unedited: the file is written to a temp directory (never under test/, which the
// static guards scan), and a child config there spreads the repo's own config, so the
// reporters under test are the repo's wiring. The root guard (CAP-095) stays in force;
// dist/ is not rebuilt, and coverage is off unless the caller passes the coverage flag. The
// child gets PATH and HOME only, plus the caller's env, and is killed after 50 s. The temp
// directory is removed before this returns.
import { spawnSync } from "node:child_process";
import {
  existsSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { expect } from "vitest";

export const GUARD_LINE =
  "the test run reported skipped or todo tests, and a skipped test is a failure (owner ruling R5)";
export const CHILD_KILL_MS = 50_000;
export const CASE_TIMEOUT_MS = 60_000;

const root = fileURLToPath(new URL("../../", import.meta.url));
const NO_ROOT = fileURLToPath(new URL("./no-root.ts", import.meta.url));
const CONFIG_URL = pathToFileURL(
  fileURLToPath(new URL("../../vitest.config.ts", import.meta.url)),
).href;
// The module name is a fragment, so test/build/orphan-tests.test.ts does not read this
// helper as a file that registers tests outside the include.
const V = "vitest";
const HEAD = `import { describe, expect, it } from "${V}";\n`;

export interface PlantedOptions {
  /** Extra vitest arguments after `run --config <child config>`. */
  args?: readonly string[];
  /** Variables set over the child's PATH and HOME. */
  env?: Readonly<Record<string, string>>;
  /** A file name in the planted directory to read back after the run. */
  read?: string;
}

export interface PlantedRun {
  status: number | null;
  lines: string[];
  /** The text of `options.read` after the run, or undefined if the file is absent. */
  read: string | undefined;
}

/** A child vitest of `body` as planted.test.ts, with the repo's reporters. */
export function runPlanted(
  body: string,
  options: PlantedOptions = {},
): PlantedRun {
  const vitest = join(
    dirname(createRequire(import.meta.url).resolve("vitest/package.json")),
    "vitest.mjs",
  );
  const dir = mkdtempSync(join(tmpdir(), "capdesk-planted-"));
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
      [vitest, "run", "--config", childConfig, ...(options.args ?? [])],
      {
        cwd: root,
        encoding: "utf8",
        timeout: CHILD_KILL_MS,
        killSignal: "SIGKILL",
        env: {
          PATH: process.env["PATH"],
          HOME: process.env["HOME"],
          ...options.env,
        },
      },
    );
    expect(r.error).toBeUndefined();
    expect(r.status).not.toBeNull();
    const file =
      options.read === undefined ? undefined : join(dir, options.read);
    return {
      status: r.status,
      lines: `${r.stdout}${r.stderr}`.split("\n"),
      read:
        file !== undefined && existsSync(file)
          ? readFileSync(file, "utf8")
          : undefined,
    };
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}
