// Vitest globalSetup: builds dist/ once, so child-process CLI tests run the real
// bin. A missing or stale dist/ never makes a test skip.
import { spawnSync } from "node:child_process";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

export default function setup(): void {
  const tsc = createRequire(import.meta.url).resolve("typescript/bin/tsc");
  const root = fileURLToPath(new URL("../..", import.meta.url));
  const result = spawnSync(
    process.execPath,
    [tsc, "-p", "tsconfig.build.json"],
    { cwd: root, encoding: "utf8" },
  );
  if (result.status !== 0) {
    throw new Error(
      `build-dist: tsc exited ${String(result.status)}\n${result.stdout}${result.stderr}${result.error?.message ?? ""}`,
    );
  }
}
