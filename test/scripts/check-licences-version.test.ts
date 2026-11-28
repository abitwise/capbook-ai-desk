// CAP-052 A7: the refusal line shows lockfileVersion as JSON, so the string "3" keeps
// its quotes and is told apart from the number 3. Runs the CLI on a temp lockfile.
import { spawnSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const root = fileURLToPath(new URL("../../", import.meta.url));
const script = fileURLToPath(
  new URL("../../scripts/check-licences.mjs", import.meta.url),
);

function runWithVersion(version: unknown) {
  const dir = mkdtempSync(join(tmpdir(), "check-licences-version-"));
  try {
    writeFileSync(
      join(dir, "package.json"),
      JSON.stringify({ dependencies: { yaml: "^2", zod: "^4" } }),
    );
    const lock = join(dir, "package-lock.json");
    writeFileSync(
      lock,
      JSON.stringify({ lockfileVersion: version, packages: {} }),
    );
    return spawnSync(process.execPath, [script, lock], {
      cwd: root,
      encoding: "utf8",
    });
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

describe("check-licences lockfileVersion message (A7)", () => {
  it('shows the string "3" with its quotes and exits 1', () => {
    const result = runWithVersion("3");
    expect(result.status).toBe(1);
    expect(result.stderr).toContain(
      'lockfile not supported: lockfileVersion "3", need 2 or 3',
    );
  });

  it("shows the number 4 without quotes", () => {
    const result = runWithVersion(4);
    expect(result.status).toBe(1);
    expect(result.stderr).toContain(
      "lockfile not supported: lockfileVersion 4, need 2 or 3",
    );
    expect(result.stderr).not.toContain('lockfileVersion "4"');
  });
});
