// CAP-102 R-2 (CAP-099 Security/NFR G6, QE G6): a run whose only filter is a test name
// pattern (-t) counts every skipped or todo test whose full name the pattern matches, in
// any mode. `-t .` matches every test, so it no longer turns the guard off for a skip set
// before the run. Tests the pattern leaves out still do not count, and a file filter plus
// -t keeps the CAP-099 rule. Planted text is built from fragments, so the static guards do
// not see it.
import { describe, expect, it } from "vitest";
import {
  CASE_TIMEOUT_MS,
  GUARD_LINE,
  runPlanted,
} from "../helpers/planted-vitest.js";

const D = ".";
const C = ":";
const K = "skip";
const PASS = `it("planted pass", () => {\n  expect(1).toBe(1);\n});\n`;
const COMPUTED = (name: string) =>
  `const off = Date.now() > 0;\nit(${JSON.stringify(name)}, { ${K}${C} off }, () => {\n  expect(1).toBe(1);\n});\n`;
const C1 = `${PASS}${COMPUTED("planted computed")}`;

describe("the skip guard under a name pattern (CAP-102 R-2)", () => {
  it(
    "criterion 1: -t . with a skip option computed at run time fails the run, listed as skipped",
    { timeout: CASE_TIMEOUT_MS },
    () => {
      const r = runPlanted(C1, { args: ["-t", "."] });
      expect(r.status).not.toBe(0);
      expect(r.lines).toContain(GUARD_LINE);
      expect(r.lines).toContain(
        "  skipped: planted.test.ts > planted computed",
      );
    },
  );

  it(
    "criterion 2 (a): -t . with a static skip modifier fails the run, listed as skipped",
    { timeout: CASE_TIMEOUT_MS },
    () => {
      const r = runPlanted(
        `${PASS}it${D}${K}("planted static", () => {\n  expect(1).toBe(1);\n});\n`,
        { args: ["-t", "."] },
      );
      expect(r.status).not.toBe(0);
      expect(r.lines).toContain(GUARD_LINE);
      expect(r.lines).toContain("  skipped: planted.test.ts > planted static");
    },
  );

  it(
    "criterion 2 (b): -t alpha with a test named alpha and no function fails the run, listed as todo",
    { timeout: CASE_TIMEOUT_MS },
    () => {
      const r = runPlanted(`${PASS}it("alpha");\n`, { args: ["-t", "alpha"] });
      expect(r.status).not.toBe(0);
      expect(r.lines).toContain(GUARD_LINE);
      expect(r.lines).toContain("  todo: planted.test.ts > alpha");
    },
  );

  it(
    "criterion 2 (c): -t alpha with grp > alpha skipped by a computed option fails the run, listed as skipped",
    { timeout: CASE_TIMEOUT_MS },
    () => {
      const r = runPlanted(
        `describe("grp", () => {\n${COMPUTED("alpha")}});\n`,
        { args: ["-t", "alpha"] },
      );
      expect(r.status).not.toBe(0);
      expect(r.lines).toContain(GUARD_LINE);
      expect(r.lines).toContain("  skipped: planted.test.ts > grp > alpha");
    },
  );

  it(
    "criterion 3: -t alpha does not count a skipped beta the pattern leaves out",
    { timeout: CASE_TIMEOUT_MS },
    () => {
      const r = runPlanted(
        `it("alpha", () => {\n  expect(1).toBe(1);\n});\n${COMPUTED("beta")}`,
        { args: ["-t", "alpha"] },
      );
      expect(r.status).toBe(0);
      expect(r.lines).not.toContain(GUARD_LINE);
    },
  );

  it(
    "control (k): a file filter plus -t . keeps the CAP-099 rule, exit 0 with no guard line",
    { timeout: CASE_TIMEOUT_MS },
    () => {
      const r = runPlanted(C1, { args: ["planted", "-t", "."] });
      expect(r.status).toBe(0);
      expect(r.lines).not.toContain(GUARD_LINE);
    },
  );
});
