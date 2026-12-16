// CAP-149: the subset scripts are for the developer loop only, never a gate run.
// test:changed runs only the light project, so it never runs a heavy file outside
// the suite lock. test:heavy takes no lock itself: the lock path belongs to the
// host, so AGENTS.md wraps the script.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import config from "../../vitest.config.js";

const root = fileURLToPath(new URL("../../", import.meta.url));

describe("the CAP-149 subset scripts", () => {
  it("package.json names the light, heavy and changed-file subsets, with no coverage", () => {
    const pkg = JSON.parse(
      readFileSync(join(root, "package.json"), "utf8"),
    ) as {
      scripts: Record<string, string>;
    };
    expect({
      "test:light": pkg.scripts["test:light"],
      "test:heavy": pkg.scripts["test:heavy"],
      "test:changed": pkg.scripts["test:changed"],
    }).toEqual({
      "test:light": "vitest run --project light",
      "test:heavy": "vitest run --project heavy",
      "test:changed": "vitest run --changed --project light",
    });
  });

  it("the scripts' --project names are the config's projects", () => {
    const projects = config.test?.projects as { test: { name: string } }[];
    expect(projects.map((p) => p.test.name)).toEqual(["light", "heavy"]);
  });
});
