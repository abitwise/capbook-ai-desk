import { fileURLToPath } from "node:url";
import { configDefaults, defineConfig } from "vitest/config";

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
    // Git in book tests (CAP-007) ignores the developer's global and system
    // config (signing, hooksPath, templateDir, identity), so results match CI.
    env: { GIT_CONFIG_GLOBAL: "/dev/null", GIT_CONFIG_NOSYSTEM: "1" },
    coverage: {
      provider: "v8",
      include: ["src/**/*.ts", "scripts/**/*.mjs"],
      // The bin shim only wires run() to the process; it runs in a child process
      // (build smoke check), where v8 coverage is not collected.
      exclude: ["src/cli/index.ts"],
      thresholds: { lines: 80 },
    },
  },
});
