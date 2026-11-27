// Licence and runtime-dependency gate (ADR-0001, NFR-09, NFR-12).
// Usage: node scripts/check-licences.mjs [<lockfile>]   (default ./package-lock.json)
// Reads the package.json next to the lockfile for the dependency check.
// Exits 0 when clean; otherwise prints every problem, sorted, and exits 1.
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";

/** ADR-0001 allowlist. A licence outside it, or an SPDX expression, needs an ADR. */
export const ALLOWED_LICENCES = new Set([
  "MIT",
  "ISC",
  "Apache-2.0",
  "BSD-2-Clause",
  "BSD-3-Clause",
  "0BSD",
  "BlueOak-1.0.0",
  "CC0-1.0",
]);

/** ADR-0001: runtime dependencies are exactly these. */
export const RUNTIME_DEPENDENCIES = ["yaml", "zod"];

/** @param {string} a @param {string} b */
const byCodeUnit = (a, b) => (a < b ? -1 : a > b ? 1 : 0);

/**
 * One line per lockfile package whose licence is missing or not allowlisted.
 * The root entry (key "") is our own package and is skipped.
 * @param {{ packages?: Record<string, { version?: string, license?: unknown }> }} lock
 * @returns {string[]}
 */
export function licenceProblems(lock) {
  const problems = [];
  for (const [path, entry] of Object.entries(lock.packages ?? {})) {
    if (path === "") continue;
    const licence = entry.license;
    if (typeof licence === "string" && ALLOWED_LICENCES.has(licence)) continue;
    const shown =
      licence === undefined
        ? "(none)"
        : typeof licence === "string"
          ? licence
          : JSON.stringify(licence);
    problems.push(`${path} ${entry.version ?? "(no-version)"} ${shown}`);
  }
  return problems.sort(byCodeUnit);
}

/**
 * One line per runtime dependency that is extra or missing.
 * @param {{ dependencies?: Record<string, string> }} pkg
 * @returns {string[]}
 */
export function dependencyProblems(pkg) {
  const actual = Object.keys(pkg.dependencies ?? {});
  const extra = actual.filter((name) => !RUNTIME_DEPENDENCIES.includes(name));
  const missing = RUNTIME_DEPENDENCIES.filter((name) => !actual.includes(name));
  return [
    ...extra.map((name) => `dependency not allowed: ${name}`),
    ...missing.map((name) => `dependency missing: ${name}`),
  ].sort(byCodeUnit);
}

/**
 * @param {string} lockfilePath
 * @returns {string[]}
 */
export function check(lockfilePath) {
  const lock = JSON.parse(readFileSync(lockfilePath, "utf8"));
  const pkg = JSON.parse(
    readFileSync(join(dirname(lockfilePath), "package.json"), "utf8"),
  );
  return [...licenceProblems(lock), ...dependencyProblems(pkg)];
}

/**
 * @param {string[]} args
 * @returns {{ code: number, stdout: string, stderr: string }}
 */
export function main(args) {
  const lockfilePath = args[0] ?? "package-lock.json";
  const problems = check(lockfilePath);
  if (problems.length === 0) {
    return {
      code: 0,
      stdout: `check-licences: ok (${lockfilePath})\n`,
      stderr: "",
    };
  }
  const stderr = `check-licences: ${problems.length} problem(s) in ${lockfilePath}\n${problems.join("\n")}\n`;
  return { code: 1, stdout: "", stderr };
}

if (import.meta.main) {
  const result = main(process.argv.slice(2));
  process.stdout.write(result.stdout);
  process.stderr.write(result.stderr);
  process.exitCode = result.code;
}
