import { fileURLToPath } from "node:url";
import { configDefaults, defineConfig } from "vitest/config";

// ADR-0001 "Heavy-child test harness" (gf-arch72): a heavy file spawns a child
// with a V8 heap cap of 1536 MiB or more. They run as project "heavy", after
// every light file has finished (groupOrder 1), at most 2 files at once.
// test/build/heavy-files.test.ts checks this list against the test sources.
export const HEAVY_TEST_FILES = [
  "test/cli/parse-work-diff-qe.test.ts",
  "test/cli/policy-heap.test.ts",
  "test/cli/positions-diff-heap.test.ts",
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

// Git in book tests (CAP-007) ignores the developer's global and system
// config (signing, hooksPath, templateDir, identity), so results match CI.
const ENV = { GIT_CONFIG_GLOBAL: "/dev/null", GIT_CONFIG_NOSYSTEM: "1" };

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
        },
      },
      {
        extends: false,
        test: {
          name: "heavy",
          include: [...HEAVY_TEST_FILES],
          env: ENV,
          sequence: { groupOrder: 1 },
          maxWorkers: 2,
        },
      },
    ],
  },
});
