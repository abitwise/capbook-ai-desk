import { fileURLToPath } from "node:url";
import { configDefaults, defineConfig } from "vitest/config";

// ADR-0001 "Heavy-child test harness" (gf-arch72): a heavy file spawns a child
// with a V8 heap cap of 1536 MiB or more. They run as project "heavy", after
// every light file has finished (groupOrder 1), at most 2 files at once.
// test/build/heavy-files.test.ts checks this list against the test sources.
export const HEAVY_TEST_FILES = [
  "test/cli/compute-concentration-heap.test.ts",
  "test/cli/compute-heap.test.ts",
  "test/cli/instruments-heap.test.ts",
  "test/cli/parse-work-diff-qe.test.ts",
  "test/cli/policy-heap.test.ts",
  "test/cli/positions-diff-heap.test.ts",
  "test/cli/positions-import-heap.test.ts",
  "test/cli/prices-heap.test.ts",
  "test/cli/render-heap.test.ts",
  "test/cli/run-heap.test.ts",
  "test/core/model/parse-work-calibration-p4b-2.test.ts",
  "test/core/model/parse-work-calibration-p4b.test.ts",
  "test/core/model/parse-work-calibration.test.ts",
  "test/core/model/parse-work-p4b-children.test.ts",
  "test/core/model/parse-work-p4b-qe.test.ts",
  "test/core/positions/cap074-qe.test.ts",
  "test/core/positions/parse-work-read.test.ts",
  "test/core/positions/parse-work-write-p4b.test.ts",
  "test/core/positions/parse-work-write.test.ts",
  "test/core/positions/write-cap.test.ts",
] as const;

// ADR-0035 §2.2: the T1-gated calibration files. The per-ticket gate (T1) may leave
// one out only when scripts/gate-tier.mjs finds none of its inputs changed; every other
// file always runs. test/build/gate-tier.test.ts pins this list.
export const T1_GATED_FILES = [
  "test/core/model/parse-work-calibration-p4b-2.test.ts",
  "test/core/model/parse-work-calibration-p4b.test.ts",
  "test/core/model/parse-work-calibration.test.ts",
  "test/core/model/parse-work-p4b-children.test.ts",
  "test/core/model/parse-work-p4b-qe.test.ts",
] as const;

/**
 * ADR-0035 §2.3: the heavy files CAPDESK_T1_EXCLUDE leaves out. Unset or empty gives
 * [], the full set. Throws, so the run stops before any test, on a name not on
 * T1_GATED_FILES, a repeated name, or a non-empty value while GITHUB_ACTIONS=true.
 */
export function t1Exclude(
  value: string | undefined,
  githubActions: string | undefined = process.env["GITHUB_ACTIONS"],
): string[] {
  if (value === undefined || value === "") return [];
  if (githubActions === "true")
    throw new Error(
      `CAPDESK_T1_EXCLUDE must be empty when GITHUB_ACTIONS=true, so CI runs every file (ADR-0035): got "${value}"`,
    );
  const names = value.split(",");
  const gated: readonly string[] = T1_GATED_FILES;
  names.forEach((name, i) => {
    if (!gated.includes(name))
      throw new Error(
        `CAPDESK_T1_EXCLUDE names "${name}", which is not on T1_GATED_FILES (ADR-0035)`,
      );
    if (names.indexOf(name) !== i)
      throw new Error(`CAPDESK_T1_EXCLUDE names "${name}" twice`);
  });
  return names;
}

const T1_EXCLUDE = t1Exclude(process.env["CAPDESK_T1_EXCLUDE"]);
if (T1_EXCLUDE.length > 0)
  process.stderr.write(
    `vitest.config.ts: CAPDESK_T1_EXCLUDE leaves out ${String(T1_EXCLUDE.length)} T1-gated file(s) (ADR-0035): ${T1_EXCLUDE.join(", ")}\n`,
  );

// Git in book tests (CAP-007) ignores the developer's global and system
// config (signing, hooksPath, templateDir, identity), so results match CI.
//
// CAP-113 (gf-arch78 section 2, signed by the Tech Lead, no owner item). Two more
// pins of the environment the tests were written in:
// - Class A: typescript-eslint infers single-run mode on a hosted runner, and from
//   the second lint of one file path it builds a program with default compiler
//   options (a DOM lib), so the CAP-073 host-global cases stop reporting no-undef.
//   TSESTREE_SINGLE_RUN=false keeps one parser set-up on every machine.
// - Class D: git's detached auto-maintenance writes under .git/objects while a
//   doctor test compares snapshots. GIT_CONFIG_COUNT sets maintenance.auto=false
//   and gc.auto=0 for every git child; it outranks a book's own .git/config.
const ENV = {
  GIT_CONFIG_GLOBAL: "/dev/null",
  GIT_CONFIG_NOSYSTEM: "1",
  TSESTREE_SINGLE_RUN: "false",
  GIT_CONFIG_COUNT: "2",
  GIT_CONFIG_KEY_0: "maintenance.auto",
  GIT_CONFIG_VALUE_0: "false",
  GIT_CONFIG_KEY_1: "gc.auto",
  GIT_CONFIG_VALUE_1: "0",
};

export default defineConfig({
  test: {
    include: ["test/**/*.test.ts"],
    exclude: ["test/fixtures/**", "node_modules/**"],
    // Refuses a run as root first (CAP-095), then builds dist/ once for the
    // child-process CLI tests (test/cli/contract.test.ts).
    globalSetup: ["test/helpers/no-root.ts", "test/helpers/build-dist.ts"],
    // The default reporters as vitest computes them (with the GitHub annotations in CI),
    // then the run-time skip guard (CAP-099, owner ruling R5): a run whose results hold a
    // skipped or todo test exits non-zero. An absolute path, so a child config with
    // another root (test/build/skip-guard.test.ts) reuses this entry.
    reporters: [
      ...configDefaults.reporters,
      fileURLToPath(new URL("test/helpers/skip-guard.ts", import.meta.url)),
    ],
    env: ENV,
    coverage: {
      provider: "v8",
      include: ["src/**/*.ts", "scripts/**/*.mjs"],
      // The bin shim only wires run() to the process; it runs in a child process
      // (build smoke check), where v8 coverage is not collected.
      exclude: ["src/cli/index.ts"],
      thresholds: { lines: 80 },
    },
    // A project that extends the root gets the root's arrays with its own
    // appended. "light" extends it: the root include, and the root exclude plus
    // the heavy files. "heavy" cannot narrow the root include that way, so it
    // does not extend the root; it sets its own include and the root's env.
    // Coverage, reporters and globalSetup are root options and apply to both.
    projects: [
      {
        extends: true,
        test: {
          name: "light",
          exclude: [...HEAVY_TEST_FILES],
          sequence: { groupOrder: 0 },
          // CAP-161: the light default, 3 times vitest's 5000 ms, so a slow hosted
          // runner does not fail a test that is not broken. A test that uses the
          // limit as its speed check declares 5_000 itself. "heavy" sets none.
          testTimeout: 15_000,
        },
      },
      {
        extends: false,
        test: {
          name: "heavy",
          include: [...HEAVY_TEST_FILES],
          exclude: [...configDefaults.exclude, ...T1_EXCLUDE],
          env: ENV,
          sequence: { groupOrder: 1 },
          maxWorkers: 2,
        },
      },
    ],
  },
});
