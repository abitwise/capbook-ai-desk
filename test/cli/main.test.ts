import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { run } from "../../src/cli/main.js";

const pkg = JSON.parse(
  readFileSync(new URL("../../package.json", import.meta.url), "utf8"),
) as { version: string };

describe("capdesk cli", () => {
  it("prints the package version for --version", () => {
    expect(run(["--version"])).toEqual({
      code: 0,
      stdout: `${pkg.version}\n`,
      stderr: "",
    });
  });

  it("prints usage with no commands for --help", () => {
    const result = run(["--help"]);
    expect(result.code).toBe(0);
    expect(result.stdout).toMatch(/^Usage: capdesk/m);
    expect(result.stdout).toContain("No commands yet.");
  });

  it("prints help with no arguments", () => {
    expect(run([])).toEqual(run(["--help"]));
  });

  it("exits 2 and names an unknown option", () => {
    const result = run(["--bogus"]);
    expect(result.code).toBe(2);
    expect(result.stdout).toBe("");
    expect(result.stderr).toContain("--bogus");
  });

  it("exits 2 on a positional argument", () => {
    const result = run(["book"]);
    expect(result.code).toBe(2);
    expect(result.stderr).toContain("book");
  });
});
