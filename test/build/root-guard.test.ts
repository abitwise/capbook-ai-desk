// CAP-095 (owner ruling R5): the suite refuses to run as uid 0, so the permission tests
// always run and always assert. Unit cases stub the uid sources; W1 starts a child vitest
// whose process reports uid 0 and proves the guard is wired ahead of build-dist and of any
// test file. The stub is a data: URL preload, so no stub file is committed.
import { spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, rmSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, describe, expect, it, vi } from "vitest";
import config from "../../vitest.config.js";
import setup, { isRootRun, ROOT_REFUSAL } from "../helpers/no-root.js";

const root = fileURLToPath(new URL("../../", import.meta.url));
const MSG =
  "the test suite must not run as root: root bypasses file permissions, so the permission tests cannot test anything";

afterEach(() => {
  vi.restoreAllMocks();
});

describe("isRootRun", () => {
  it.each([
    [0, 0, true],
    [1000, 0, true],
    [0, 1000, true],
    [1000, 1000, false],
  ])("real %i and effective %i is root: %s", (real, effective, expected) => {
    expect(isRootRun({ getuid: () => real, geteuid: () => effective })).toBe(
      expected,
    );
  });

  it("the refusal text is the exact message", () => {
    expect(ROOT_REFUSAL).toBe(MSG);
  });

  it("a platform with no getuid or geteuid is not root", () => {
    expect(isRootRun({})).toBe(false);
  });
});

describe("setup", () => {
  it("as root it writes the message line to stderr and throws", () => {
    vi.spyOn(process, "geteuid").mockReturnValue(0);
    const write = vi.spyOn(process.stderr, "write").mockReturnValue(true);
    expect(() => {
      setup();
    }).toThrow(new Error(MSG));
    expect(write).toHaveBeenCalledWith(`${MSG}\n`);
  });
});

describe("the wiring", () => {
  it("the guard is the first globalSetup entry, ahead of build-dist", () => {
    expect(config.test?.globalSetup).toEqual([
      "test/helpers/no-root.ts",
      "test/helpers/build-dist.ts",
    ]);
  });

  it(
    "a uid-0 vitest start exits non-zero with the message, before any test file runs",
    {
      timeout: 60_000,
    },
    () => {
      const vitest = join(
        dirname(createRequire(import.meta.url).resolve("vitest/package.json")),
        "vitest.mjs",
      );
      const dir = mkdtempSync(join(tmpdir(), "capdesk-root-guard-"));
      const sentinel = join(dir, "sentinel");
      try {
        const r = spawnSync(
          process.execPath,
          [
            "--import",
            "data:text/javascript,process.getuid=()=>0;process.geteuid=()=>0;",
            vitest,
            "run",
            "test/build/root-guard-marker.test.ts",
          ],
          {
            cwd: root,
            encoding: "utf8",
            timeout: 50_000,
            killSignal: "SIGKILL",
            env: {
              PATH: process.env["PATH"],
              HOME: process.env["HOME"],
              CAPDESK_ROOT_GUARD_SENTINEL: sentinel,
            },
          },
        );
        expect(r.error).toBeUndefined();
        expect(r.status).not.toBeNull();
        expect(r.status).not.toBe(0);
        expect(`${r.stdout}${r.stderr}`.split("\n")).toContain(MSG);
        expect(existsSync(sentinel)).toBe(false);
      } finally {
        rmSync(dir, { recursive: true, force: true });
      }
    },
  );
});
