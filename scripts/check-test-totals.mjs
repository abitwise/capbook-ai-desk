// Cross-leg test total check (CAP-102 R-3a, CAP-099 QE G2).
// Usage: node scripts/check-test-totals.mjs [<dir>]   (default ./totals)
// In CI the skip guard (test/helpers/skip-guard.ts) writes each leg's total of registered
// tests to test-total.json, and each leg uploads it as the artifact
// test-total-<node>-<os>. The totals job downloads them all into <dir>, one directory per
// artifact, and runs this. Every leg of the .github/workflows/ci.yml matrix must report the
// same total, so a test that registers on some legs only fails the workflow.
// Fails closed: a missing, unreadable or non-integer total, or a record for no leg, is
// never treated as equal and never as 0.
// Exits 0 when every leg reports the same total; otherwise names every leg and exits 1.
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";

/** The file the skip guard writes in CI, and each leg uploads. */
export const TOTAL_FILE = "test-total.json";

/** @typedef {{ node: string, os: string }} Leg */

/**
 * The matrix legs of ci.yml, read from its `- { node: "...", os: ... }` lines, so the
 * totals job needs no npm install.
 * @param {string} ciText
 * @returns {Leg[]}
 */
export function matrixLegs(ciText) {
  return [
    ...ciText.matchAll(
      /^\s*-\s*\{\s*node:\s*"([^"]+)",\s*os:\s*([\w.-]+)\s*\}\s*$/gm,
    ),
  ].map((m) => ({ node: m[1] ?? "", os: m[2] ?? "" }));
}

/** @param {Leg} leg */
const legName = (leg) => `node ${leg.node} / ${leg.os}`;

/** @param {Leg} leg */
const recordName = (leg) => `test-total-${leg.node}-${leg.os}`;

/**
 * The total in one record file, or undefined when it is absent, unparseable or not a
 * non-negative integer.
 * @param {string} file
 * @returns {number | undefined}
 */
function readTotal(file) {
  if (!existsSync(file)) return undefined;
  let value;
  try {
    value = JSON.parse(readFileSync(file, "utf8"));
  } catch {
    return undefined;
  }
  const total =
    typeof value === "object" && value !== null ? value.total : undefined;
  return Number.isInteger(total) && total >= 0 ? total : undefined;
}

/**
 * @param {string} dir one directory per downloaded artifact
 * @param {readonly Leg[]} legs
 * @returns {{ code: number, stdout: string, stderr: string }}
 */
export function checkTotals(dir, legs) {
  if (legs.length === 0) {
    return {
      code: 1,
      stdout: "",
      stderr: "check-test-totals: no matrix legs found\n",
    };
  }
  if (!existsSync(dir)) {
    return {
      code: 1,
      stdout: "",
      stderr: `check-test-totals: no records directory ${dir}\n`,
    };
  }
  const expected = new Set(legs.map(recordName));
  const extra = readdirSync(dir)
    .filter((name) => !expected.has(name))
    .sort();
  const problems = extra.map((name) => `  unexpected record: ${name}`);
  /** @type {Set<number>} */
  const seen = new Set();
  const lines = legs.map((leg) => {
    const record = join(dir, recordName(leg));
    if (!existsSync(record)) {
      problems.push(`  ${legName(leg)}: no record`);
      return `  ${legName(leg)}: missing`;
    }
    const total = readTotal(join(record, TOTAL_FILE));
    if (total === undefined) {
      problems.push(`  ${legName(leg)}: no integer total in ${TOTAL_FILE}`);
      return `  ${legName(leg)}: unreadable`;
    }
    seen.add(total);
    return `  ${legName(leg)}: ${String(total)}`;
  });
  if (problems.length === 0 && seen.size === 1) {
    const [total] = seen;
    return {
      code: 0,
      stdout: `check-test-totals: all ${String(legs.length)} legs report ${String(total)} tests\n`,
      stderr: "",
    };
  }
  const head =
    problems.length === 0
      ? "check-test-totals: the legs report different test totals"
      : `check-test-totals: ${String(problems.length)} problem(s) with the leg records\n${problems.join("\n")}`;
  return {
    code: 1,
    stdout: "",
    stderr: `${head}\n${lines.join("\n")}\n`,
  };
}

/**
 * @param {string[]} args
 * @returns {{ code: number, stdout: string, stderr: string }}
 */
export function main(args) {
  const ci = readFileSync(".github/workflows/ci.yml", "utf8");
  return checkTotals(args[0] ?? "totals", matrixLegs(ci));
}

if (import.meta.main) {
  const result = main(process.argv.slice(2));
  process.stdout.write(result.stdout);
  process.stderr.write(result.stderr);
  process.exitCode = result.code;
}
