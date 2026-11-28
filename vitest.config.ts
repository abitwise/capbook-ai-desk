import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    include: ["test/**/*.test.ts"],
    exclude: ["test/fixtures/**", "node_modules/**"],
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
