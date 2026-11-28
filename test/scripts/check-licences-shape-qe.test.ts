// QE/E2E re-review cases for the CAP-001 re-plan T2-T4 (ADR-0001, NFR-09, NFR-12).
// check-licences.test.ts proves the planned shapes. These cases hold the floor
// "the gate fails closed" for the shapes around them: a lockfileVersion of the
// wrong type, a lockfile root that is not an object, licence values that are not
// strings, and dependency-field values npm might read as "none".
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import {
  dependencyProblems,
  licenceProblems,
  main,
} from "../../scripts/check-licences.mjs";

const PKG = { name: "fixture-app", dependencies: { yaml: "^2", zod: "^4" } };
const GOOD = {
  "": { name: "fixture-app" },
  "node_modules/yaml": { version: "2.9.1", license: "ISC" },
  "node_modules/zod": { version: "4.6.7", license: "MIT" },
};

/** Runs main() on a lockfile and package.json written to a temp dir. */
function runOn(lock: string, pkg: string = JSON.stringify(PKG)) {
  const dir = mkdtempSync(join(tmpdir(), "capdesk-qe-licences-"));
  try {
    writeFileSync(join(dir, "package-lock.json"), lock);
    writeFileSync(join(dir, "package.json"), pkg);
    return { dir, ...main([join(dir, "package-lock.json")]) };
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

describe("lockfile shapes around the planned ones fail closed", () => {
  it("accepts lockfileVersion 2 and 3 with a clean packages map", () => {
    for (const v of [2, 3]) {
      const r = runOn(JSON.stringify({ lockfileVersion: v, packages: GOOD }));
      expect(r.code, r.stderr).toBe(0);
    }
  });

  it('refuses lockfileVersion as the string "3"', () => {
    const r = runOn(JSON.stringify({ lockfileVersion: "3", packages: GOOD }));
    expect(r.code).toBe(1);
    expect(r.stderr).toContain("lockfile not supported");
  });

  it("refuses a lockfile root that is null, an array or a number, without a crash", () => {
    for (const lock of ["null", "[]", "3"]) {
      const r = runOn(lock);
      expect(r.code, lock).toBe(1);
      expect(r.stderr, lock).toContain("lockfile not supported");
      expect(r.stderr, lock).toContain("lockfile has no packages map");
    }
  });

  it("names a directory given as the lockfile as unreadable", () => {
    const dir = mkdtempSync(join(tmpdir(), "capdesk-qe-licences-"));
    try {
      const r = main([dir]);
      expect(r.code).toBe(1);
      expect(r.stderr.startsWith(`check-licences: cannot read ${dir}`)).toBe(
        true,
      );
      expect(r.stderr.trimEnd().split("\n")).toHaveLength(1);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it("names a package.json that is not valid JSON", () => {
    const r = runOn(
      JSON.stringify({ lockfileVersion: 3, packages: GOOD }),
      "{",
    );
    expect(r.code).toBe(1);
    expect(r.stderr).toContain(
      `check-licences: cannot read ${join(r.dir, "package.json")}`,
    );
  });

  it("reports licence values that are not strings, shown as JSON", () => {
    expect(
      licenceProblems({
        packages: {
          "node_modules/fixture-obj": {
            version: "1.0.0",
            license: { type: "MIT" },
          },
          "node_modules/fixture-arr": { version: "1.0.0", license: ["MIT"] },
          "node_modules/fixture-num": { version: "1.0.0", license: 1 },
          "node_modules/fixture-str-entry": "MIT",
        },
      }),
    ).toEqual([
      'node_modules/fixture-arr 1.0.0 ["MIT"]',
      "node_modules/fixture-num 1.0.0 1",
      'node_modules/fixture-obj 1.0.0 {"type":"MIT"}',
      "node_modules/fixture-str-entry (no-version) (none)",
    ]);
  });
});

describe("dependency-field shapes around the planned ones fail closed", () => {
  const base = { dependencies: { yaml: "^2", zod: "^4" } };

  it("allows empty or allowlisted values in every extra field", () => {
    expect(
      dependencyProblems({
        ...base,
        optionalDependencies: {},
        peerDependencies: { yaml: "^2" },
        bundleDependencies: [],
        bundledDependencies: ["zod"],
      }),
    ).toEqual([]);
  });

  it("fails closed on null, false, strings and mixed arrays", () => {
    expect(
      dependencyProblems({
        ...base,
        optionalDependencies: null,
        peerDependencies: "fixture-peer",
        bundleDependencies: false,
        bundledDependencies: ["zod", 1],
      }),
    ).toEqual([
      "dependency not allowed (bundleDependencies): false",
      'dependency not allowed (bundledDependencies): ["zod",1]',
      "dependency not allowed (optionalDependencies): null",
      'dependency not allowed (peerDependencies): "fixture-peer"',
    ]);
  });

  it("fails closed when dependencies is an array, not a map", () => {
    const problems = dependencyProblems({
      dependencies: ["yaml", "zod"] as unknown as Record<string, string>,
    });
    expect(problems).toContain("dependency missing: yaml");
    expect(problems).toContain("dependency missing: zod");
  });

  it("fails closed when package.json is null", () => {
    const r = runOn(
      JSON.stringify({ lockfileVersion: 3, packages: GOOD }),
      "null",
    );
    expect(r.code).toBe(1);
    expect(r.stderr).toContain("dependency missing: yaml");
  });
});
