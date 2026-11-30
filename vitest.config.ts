import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    include: ["test/**/*.test.ts"],
    exclude: ["test/fixtures/**", "node_modules/**"],
    // Refuses a run as root first (CAP-095), then builds dist/ once for the
    // child-process CLI tests (test/cli/contract.test.ts).
    globalSetup: ["test/helpers/no-root.ts", "test/helpers/build-dist.ts"],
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
