import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import {
  check,
  dependencyProblems,
  licenceProblems,
  main,
} from "../../scripts/check-licences.mjs";

const root = fileURLToPath(new URL("../../", import.meta.url));
const script = fileURLToPath(
  new URL("../../scripts/check-licences.mjs", import.meta.url),
);
const fixture = (name: string) =>
  fileURLToPath(
    new URL(`../fixtures/licences/${name}/package-lock.json`, import.meta.url),
  );

function runCli(...args: string[]) {
  return spawnSync(process.execPath, [script, ...args], {
    cwd: root,
    encoding: "utf8",
  });
}

describe("check-licences cli", () => {
  it("exits non-zero and names the GPL package and licence", () => {
    const result = runCli(fixture("gpl"));
    expect(result.status).toBe(1);
    expect(result.stderr).toContain(
      "node_modules/fixture-copyleft-lib 3.1.4 GPL-3.0-only",
    );
  });

  it("exits 0 on the real lockfile (default path)", () => {
    const result = runCli();
    expect(result.stderr).toBe("");
    expect(result.status).toBe(0);
  });

  it("exits non-zero and names an extra runtime dependency", () => {
    const result = runCli(fixture("extra-dep"));
    expect(result.status).toBe(1);
    expect(result.stderr).toContain(
      "dependency not allowed: fixture-third-dep",
    );
  });

  it("exits non-zero and names a package with no licence", () => {
    const result = runCli(fixture("no-licence"));
    expect(result.status).toBe(1);
    expect(result.stderr).toContain(
      "node_modules/fixture-unlicensed-lib 0.2.0 (none)",
    );
  });
});

describe("licenceProblems", () => {
  it("skips only the root entry, even though FSL-1.1-MIT is not allowlisted", () => {
    expect(
      licenceProblems({
        packages: { "": { version: "1.0.0", license: "FSL-1.1-MIT" } },
      }),
    ).toEqual([]);
  });

  it("fails closed on an SPDX expression and a non-string licence, and sorts every offender", () => {
    const lock = {
      packages: {
        "node_modules/b": { version: "1.0.0", license: "(MIT OR Apache-2.0)" },
        "node_modules/a": { version: "2.0.0", license: { type: "MIT" } },
        "node_modules/c": { version: "1.0.0", license: "MIT" },
      },
    };
    expect(licenceProblems(lock)).toEqual([
      'node_modules/a 2.0.0 {"type":"MIT"}',
      "node_modules/b 1.0.0 (MIT OR Apache-2.0)",
    ]);
  });
});

describe("dependencyProblems", () => {
  it("accepts exactly yaml and zod", () => {
    expect(
      dependencyProblems({ dependencies: { zod: "^4", yaml: "^2" } }),
    ).toEqual([]);
  });

  it("names a missing zod", () => {
    expect(dependencyProblems({ dependencies: { yaml: "^2" } })).toEqual([
      "dependency missing: zod",
    ]);
  });

  it("names both missing when there are no dependencies", () => {
    expect(dependencyProblems({})).toEqual([
      "dependency missing: yaml",
      "dependency missing: zod",
    ]);
  });
});

describe("main", () => {
  it("reports every problem with a count and exit 1", () => {
    expect(main([fixture("gpl")])).toEqual({
      code: 1,
      stdout: "",
      stderr: `check-licences: 1 problem(s) in ${fixture("gpl")}\nnode_modules/fixture-copyleft-lib 3.1.4 GPL-3.0-only\n`,
    });
  });

  it("prints ok and exits 0 on a clean lockfile", () => {
    const lockfile = `${root}package-lock.json`;
    expect(main([lockfile])).toEqual({
      code: 0,
      stdout: `check-licences: ok (${lockfile})\n`,
      stderr: "",
    });
  });
});

describe("check", () => {
  it("combines licence and dependency problems from the fixture", () => {
    expect(check(fixture("extra-dep"))).toEqual([
      "dependency not allowed: fixture-third-dep",
    ]);
  });
});
