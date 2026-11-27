import { spawnSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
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

describe("lockfile shape fails closed", () => {
  it("cli exits 1 and names a missing packages map", () => {
    const result = runCli(fixture("no-packages"));
    expect(result.status).toBe(1);
    expect(result.stderr).toContain("lockfile has no packages map");
  });

  it("cli exits 1 and names lockfileVersion 1", () => {
    const result = runCli(fixture("lockfile-v1"));
    expect(result.status).toBe(1);
    expect(result.stderr).toContain(
      "lockfile not supported: lockfileVersion 1, need 2 or 3",
    );
  });

  it("refuses a missing or unknown lockfileVersion", () => {
    const dir = mkdtempSync(join(tmpdir(), "capdesk-lock-"));
    try {
      writeFileSync(
        join(dir, "package.json"),
        JSON.stringify({ dependencies: { yaml: "^2", zod: "^4" } }),
      );
      writeFileSync(join(dir, "package-lock.json"), '{"packages":{}}');
      expect(check(join(dir, "package-lock.json"))).toEqual([
        "lockfile not supported: lockfileVersion undefined, need 2 or 3",
      ]);
      writeFileSync(
        join(dir, "package-lock.json"),
        '{"lockfileVersion":4,"packages":{}}',
      );
      expect(check(join(dir, "package-lock.json"))).toEqual([
        "lockfile not supported: lockfileVersion 4, need 2 or 3",
      ]);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it("licenceProblems reports a missing, null or array packages map", () => {
    const expected = ["lockfile has no packages map"];
    expect(licenceProblems({})).toEqual(expected);
    expect(licenceProblems({ packages: null })).toEqual(expected);
    expect(licenceProblems({ packages: [] })).toEqual(expected);
    expect(licenceProblems({ packages: "x" })).toEqual(expected);
  });

  it("licenceProblems reports a non-object entry without crashing", () => {
    expect(
      licenceProblems({ packages: { "node_modules/x": null, "": {} } }),
    ).toEqual(["node_modules/x (no-version) (none)"]);
  });
});

describe("every runtime-dependency field is checked", () => {
  const base = { dependencies: { yaml: "^2", zod: "^4" } };

  it("cli exits 1 and names an optional dependency", () => {
    const result = runCli(fixture("optional-dep"));
    expect(result.status).toBe(1);
    expect(result.stderr).toContain(
      "dependency not allowed (optionalDependencies): fixture-extra-opt",
    );
  });

  it("names an extra peer dependency, allows zod as a peer", () => {
    expect(
      dependencyProblems({
        ...base,
        peerDependencies: { "fixture-peer": "^1" },
      }),
    ).toEqual(["dependency not allowed (peerDependencies): fixture-peer"]);
    expect(
      dependencyProblems({ ...base, peerDependencies: { zod: "^4" } }),
    ).toEqual([]);
  });

  it("fails closed on bundle fields", () => {
    expect(dependencyProblems({ ...base, bundleDependencies: true })).toEqual([
      "dependency not allowed (bundleDependencies): true",
    ]);
    expect(
      dependencyProblems({
        ...base,
        bundledDependencies: ["fixture-bundled", "yaml"],
      }),
    ).toEqual([
      "dependency not allowed (bundledDependencies): fixture-bundled",
    ]);
  });

  it("names a non-object map field", () => {
    expect(
      dependencyProblems({ ...base, optionalDependencies: ["fixture-x"] }),
    ).toEqual(['dependency not allowed (optionalDependencies): ["fixture-x"]']);
  });
});

describe("unreadable input", () => {
  it("returns exit 1 and one readable line for a missing lockfile", () => {
    const missing = fixture("does-not-exist");
    const result = main([missing]);
    expect(result.code).toBe(1);
    expect(result.stdout).toBe("");
    expect(result.stderr.startsWith("check-licences: cannot read")).toBe(true);
    expect(result.stderr).toContain(missing);
    expect(result.stderr.trimEnd().split("\n")).toHaveLength(1);
  });

  it("names the package.json path when it is missing beside the lockfile", () => {
    const dir = mkdtempSync(join(tmpdir(), "capdesk-lock-"));
    try {
      writeFileSync(
        join(dir, "package-lock.json"),
        '{"lockfileVersion":3,"packages":{}}',
      );
      const result = main([join(dir, "package-lock.json")]);
      expect(result.code).toBe(1);
      expect(result.stderr).toContain(
        `check-licences: cannot read ${join(dir, "package.json")}`,
      );
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it("names a lockfile that is not valid JSON", () => {
    const dir = mkdtempSync(join(tmpdir(), "capdesk-lock-"));
    try {
      writeFileSync(join(dir, "package-lock.json"), "{not json");
      const result = main([join(dir, "package-lock.json")]);
      expect(result.code).toBe(1);
      expect(result.stderr).toContain(
        `check-licences: cannot read ${join(dir, "package-lock.json")}`,
      );
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});
