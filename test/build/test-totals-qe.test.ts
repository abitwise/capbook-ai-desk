// CAP-102 QE (cap-102-qe): cases the engineer's files do not pin.
// - R-3a fail-closed claim: "a missing total means the guard did not run". It holds only
//   while no test-total.json is tracked (a committed one would upload on a leg whose guard
//   was dropped) and while npm test, the unit step's command, is the command criterion 5's
//   child run proves (vitest run --coverage, no CLI reporter).
// - The comparison's fail-closed edges beyond criterion 6 (d) and (e).
// - R-2 matched against the full name: a describe title the pattern matches, the long
//   option form, and a pattern with escaped regex specials.
// Planted text is built from fragments so the static guards do not see it.
import { execFileSync } from "node:child_process";
import {
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { checkTotals, matrixLegs } from "../../scripts/check-test-totals.mjs";
import {
  CASE_TIMEOUT_MS,
  GUARD_LINE,
  runPlanted,
} from "../helpers/planted-vitest.js";

const root = fileURLToPath(new URL("../../", import.meta.url));
const legs = matrixLegs(
  readFileSync(join(root, ".github/workflows/ci.yml"), "utf8"),
);
const label = (i: number) =>
  `node ${legs[i]?.node ?? ""} / ${legs[i]?.os ?? ""}`;
const record = (i: number) =>
  `test-total-${legs[i]?.node ?? ""}-${legs[i]?.os ?? ""}`;

/** checkTotals on a temp records dir, after `build` fills it. */
function compareIn(build: (dir: string) => void) {
  const dir = mkdtempSync(join(tmpdir(), "capdesk-totals-qe-"));
  try {
    build(dir);
    return checkTotals(dir, legs);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

/** One good record of 42 per leg, then `edit` on the dir. */
const withTotals = (edit: (dir: string) => void) =>
  compareIn((dir) => {
    for (let i = 0; i < legs.length; i++) {
      mkdirSync(join(dir, record(i)));
      writeFileSync(join(dir, record(i), "test-total.json"), '{"total": 42}');
    }
    edit(dir);
  });

describe("CAP-102 QE: the CI total stays fail closed", () => {
  it("no test-total.json is tracked, so a leg whose guard did not run has nothing to upload", () => {
    const tracked = execFileSync(
      "git",
      ["ls-files", "-z", "--", "test-total.json", "**/test-total.json"],
      { cwd: root, encoding: "utf8" },
    )
      .split("\0")
      .filter((f) => f !== "");
    expect(tracked).toEqual([]);
  });

  it("npm test, the unit step's command, is exactly the command criterion 5's child run proves", () => {
    const pkg = JSON.parse(
      readFileSync(join(root, "package.json"), "utf8"),
    ) as {
      scripts: Record<string, string>;
    };
    expect(pkg.scripts["test"]).toBe("vitest run --coverage");
  });

  it.each([
    ["a negative total", '{"total": -1}'],
    ["null", "null"],
    ["an array", "[42]"],
    ["an empty file", ""],
    ["a total of Infinity spelled as a huge number", '{"total": 1e400}'],
  ])("a record holding %s is unreadable, never equal", (_why, text) => {
    const r = withTotals((dir) => {
      writeFileSync(join(dir, record(1), "test-total.json"), text);
    });
    expect(r.code).not.toBe(0);
    expect(r.stderr).toContain(`${label(1)}: unreadable`);
  });

  it("a record whose test-total.json is a directory is unreadable", () => {
    const r = withTotals((dir) => {
      rmSync(join(dir, record(1), "test-total.json"));
      mkdirSync(join(dir, record(1), "test-total.json"));
    });
    expect(r.code).not.toBe(0);
    expect(r.stderr).toContain(`${label(1)}: unreadable`);
  });

  it("a record dir without test-total.json is unreadable, not missing and not 0", () => {
    const r = withTotals((dir) => {
      rmSync(join(dir, record(0), "test-total.json"));
    });
    expect(r.code).not.toBe(0);
    expect(r.stderr).toContain(`${label(0)}: unreadable`);
    expect(r.stderr).not.toContain(`${label(0)}: 0`);
  });

  it("a stray file beside the record dirs is an unexpected record", () => {
    const r = withTotals((dir) => {
      writeFileSync(join(dir, "test-total.json"), '{"total": 42}');
    });
    expect(r.code).not.toBe(0);
    expect(r.stderr).toContain("unexpected record: test-total.json");
  });

  it("one leg reporting 0 tests differs from the rest and is named with its 0", () => {
    const r = withTotals((dir) => {
      writeFileSync(join(dir, record(1), "test-total.json"), '{"total": 0}');
    });
    expect(r.code).not.toBe(0);
    expect(r.stderr).toContain(`${label(1)}: 0`);
    expect(r.stderr).toContain(`${label(0)}: 42`);
  });

  it("an empty records dir names both legs as missing", () => {
    const r = compareIn(() => undefined);
    expect(r.code).not.toBe(0);
    for (let i = 0; i < legs.length; i++) {
      expect(r.stderr).toContain(`${label(i)}: missing`);
    }
  });

  it("a records dir that does not exist, or no matrix legs, exits non-zero", () => {
    expect(
      checkTotals(join(tmpdir(), "capdesk-totals-qe-absent-x9"), legs).code,
    ).not.toBe(0);
    expect(checkTotals(root, []).code).not.toBe(0);
  });

  it("a leg line the reader does not recognise drops out, so its record is unexpected and the check fails", () => {
    const text = readFileSync(join(root, ".github/workflows/ci.yml"), "utf8");
    const commented = text.replace(
      /(- \{ node: "26\.x", os: macos-latest \})/,
      "$1 # a trailing comment",
    );
    const fewer = matrixLegs(commented);
    expect(fewer).toHaveLength(1);
    const dir = mkdtempSync(join(tmpdir(), "capdesk-totals-qe-"));
    try {
      for (let i = 0; i < legs.length; i++) {
        mkdirSync(join(dir, record(i)));
        writeFileSync(join(dir, record(i), "test-total.json"), '{"total": 42}');
      }
      const r = checkTotals(dir, fewer);
      expect(r.code).not.toBe(0);
      expect(r.stderr).toContain(`unexpected record: ${record(1)}`);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});

const K = "skip";
const C = ":";
const computed = (name: string) =>
  `const off = Date.now() > 0;\nit(${JSON.stringify(name)}, { ${K}${C} off }, () => {\n  expect(1).toBe(1);\n});\n`;
const PASS = `it("planted pass", () => {\n  expect(1).toBe(1);\n});\n`;

describe("CAP-102 QE: R-2 matches the full name", () => {
  it(
    "-t naming only the describe title counts a computed skip inside it",
    { timeout: CASE_TIMEOUT_MS },
    () => {
      const r = runPlanted(
        `${PASS}describe("alpha", () => {\n${computed("inner")}});\n`,
        { args: ["-t", "alpha"] },
      );
      expect(r.status).not.toBe(0);
      expect(r.lines).toContain(GUARD_LINE);
      expect(r.lines).toContain("  skipped: planted.test.ts > alpha > inner");
    },
  );

  it(
    "the long option --testNamePattern=. counts a computed skip, as -t . does",
    { timeout: CASE_TIMEOUT_MS },
    () => {
      const r = runPlanted(`${PASS}${computed("planted computed")}`, {
        args: ["--testNamePattern=."],
      });
      expect(r.status).not.toBe(0);
      expect(r.lines).toContain(GUARD_LINE);
      expect(r.lines).toContain(
        "  skipped: planted.test.ts > planted computed",
      );
    },
  );

  it(
    "a pattern with escaped regex specials that matches a computed-skip name counts it",
    { timeout: CASE_TIMEOUT_MS },
    () => {
      const r = runPlanted(`${PASS}${computed("comp (x) [y] a+b")}`, {
        args: ["-t", "\\(x\\) \\[y\\] a\\+b"],
      });
      expect(r.status).not.toBe(0);
      expect(r.lines).toContain(GUARD_LINE);
      expect(r.lines).toContain(
        "  skipped: planted.test.ts > comp (x) [y] a+b",
      );
    },
  );
});
