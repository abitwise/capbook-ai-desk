// CAP-102 R-3a (CAP-099 QE G2): every CI leg must register the same tests. In CI the skip
// guard writes the run's total of registered tests to test-total.json, each leg uploads it,
// and scripts/check-test-totals.mjs compares the 5 records after the matrix. These cases
// feed the comparison synthetic records (criterion 6), prove the total is written by the
// unit step's own command with the guard still on (criterion 5), and run a registration
// that depends on the environment end to end (criterion 7). Child runs use the repo's
// guard wiring, in a temp directory, under a 50 s kill timer.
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
import { parse } from "yaml";
import { checkTotals, matrixLegs } from "../../scripts/check-test-totals.mjs";
import {
  CASE_TIMEOUT_MS,
  GUARD_LINE,
  runPlanted,
} from "../helpers/planted-vitest.js";

const ciText = readFileSync(
  fileURLToPath(new URL("../../.github/workflows/ci.yml", import.meta.url)),
  "utf8",
);
const legs = matrixLegs(ciText);
const label = (i: number) =>
  `node ${legs[i]?.node ?? ""} / ${legs[i]?.os ?? ""}`;
const record = (i: number) =>
  `test-total-${legs[i]?.node ?? ""}-${legs[i]?.os ?? ""}`;

/** Runs checkTotals on a temp dir holding one record dir per entry of `texts`. */
function compare(texts: ReadonlyMap<string, string>) {
  const dir = mkdtempSync(join(tmpdir(), "capdesk-totals-"));
  try {
    for (const [name, text] of texts) {
      mkdirSync(join(dir, name));
      writeFileSync(join(dir, name, "test-total.json"), text);
    }
    return checkTotals(dir, legs);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

/** One record per leg, each `{"total": <totals[i]>}`. */
const records = (totals: readonly number[]) =>
  new Map(
    totals.map((t, i) => [record(i), JSON.stringify({ total: t })] as const),
  );

const K = "skip";
const C = ":";
const PLANT = `it("planted pass", () => {\n  expect(1).toBe(1);\n});\nconst off = Date.now() > 0;\nit("planted computed", { ${K}${C} off }, () => {\n  expect(1).toBe(1);\n});\n`;
const CI_ENV = { CI: "true", GITHUB_ACTIONS: "true" };

describe("the cross-leg test total (CAP-102 R-3a)", () => {
  it("matrixLegs reads the 5 ci.yml matrix legs, as the YAML parser does", () => {
    const parsed = parse(ciText) as {
      jobs: { gates: { strategy: { matrix: { include: unknown[] } } } };
    };
    expect(legs).toEqual(parsed.jobs.gates.strategy.matrix.include);
    expect(legs).toHaveLength(5);
  });

  it("criterion 6 (a): 5 records with the same total exit 0, with one line naming it", () => {
    const r = compare(records([42, 42, 42, 42, 42]));
    expect(r.code).toBe(0);
    expect(r.stderr).toBe("");
    const lines = r.stdout.split("\n").filter((l) => l !== "");
    expect(lines).toHaveLength(1);
    expect(lines[0]).toContain("42");
  });

  it("criterion 6 (b): one leg that differs exits non-zero, naming every leg with its total", () => {
    const r = compare(records([42, 42, 43, 42, 42]));
    expect(r.code).not.toBe(0);
    for (let i = 0; i < 5; i++) {
      const total = i === 2 ? 43 : 42;
      expect(r.stderr).toContain(`${label(i)}: ${String(total)}`);
    }
  });

  it("criterion 6 (c): 4 records exit non-zero, naming the missing leg", () => {
    const texts = records([42, 42, 42, 42, 42]);
    texts.delete(record(3));
    const r = compare(texts);
    expect(r.code).not.toBe(0);
    expect(r.stderr).toContain(`${label(3)}: missing`);
  });

  it.each([
    ["unparseable", "{"],
    ["not an integer", '{"total": 1.5}'],
    ["a string", '{"total": "42"}'],
    ["no total", "{}"],
  ])(
    "criterion 6 (d): a record that is %s exits non-zero, naming the leg",
    (_why, text) => {
      const texts = records([42, 42, 42, 42, 42]);
      texts.set(record(1), text);
      const r = compare(texts);
      expect(r.code).not.toBe(0);
      expect(r.stderr).toContain(`${label(1)}: unreadable`);
      expect(r.stderr).not.toContain(`${label(1)}: 0`);
      expect(r.stderr).not.toContain(`${label(1)}: 42`);
    },
  );

  it("criterion 6 (e): a record count other than the 5 legs exits non-zero", () => {
    const texts = records([42, 42, 42, 42, 42]);
    texts.set("test-total-27.x-windows-latest", JSON.stringify({ total: 42 }));
    const r = compare(texts);
    expect(r.code).not.toBe(0);
    expect(r.stderr).toContain("test-total-27.x-windows-latest");
  });

  it(
    "criterion 5: the unit step's command in CI fails on a planted skip, with the guard line, and still writes the total",
    { timeout: CASE_TIMEOUT_MS },
    () => {
      const r = runPlanted(PLANT, {
        args: ["--coverage"],
        env: CI_ENV,
        read: "test-total.json",
      });
      expect(r.status).not.toBe(0);
      expect(r.lines).toContain(GUARD_LINE);
      expect(r.lines).toContain(
        "  skipped: planted.test.ts > planted computed",
      );
      expect(JSON.parse(r.read ?? "null")).toEqual({ total: 2 });
    },
  );

  it(
    "control: outside GitHub Actions the guard writes no total",
    { timeout: CASE_TIMEOUT_MS },
    () => {
      const r = runPlanted(PLANT, { read: "test-total.json" });
      expect(r.status).not.toBe(0);
      expect(r.read).toBeUndefined();
    },
  );

  it(
    "criterion 7: a registration that depends on the environment turns the comparison red, naming the legs that differ",
    { timeout: 2 * CASE_TIMEOUT_MS },
    () => {
      const body = `it("planted pass", () => {\n  expect(1).toBe(1);\n});\nif (process.env["CAPDESK_PLANT_EXTRA"]) {\n  it("planted extra", () => {\n    expect(1).toBe(1);\n  });\n}\n`;
      const without = runPlanted(body, {
        env: CI_ENV,
        read: "test-total.json",
      });
      const withExtra = runPlanted(body, {
        env: { ...CI_ENV, CAPDESK_PLANT_EXTRA: "1" },
        read: "test-total.json",
      });
      expect(without.status).toBe(0);
      expect(withExtra.status).toBe(0);
      const first = JSON.parse(without.read ?? "null") as { total: number };
      const second = JSON.parse(withExtra.read ?? "null") as { total: number };
      expect([first.total, second.total]).toEqual([1, 2]);
      const r = compare(
        records([
          first.total,
          second.total,
          first.total,
          first.total,
          first.total,
        ]),
      );
      expect(r.code).not.toBe(0);
      expect(r.stderr).toContain(`${label(0)}: 1`);
      expect(r.stderr).toContain(`${label(1)}: 2`);
    },
  );
});
