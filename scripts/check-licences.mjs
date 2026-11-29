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

/** @param {unknown} value @returns {value is Record<string, unknown>} */
const isMap = (value) =>
  typeof value === "object" && value !== null && !Array.isArray(value);

/**
 * One line per lockfile package whose licence is missing or not allowlisted.
 * The root entry (key "") is our own package and is skipped.
 * A lockfile without a packages map fails closed: nothing can be checked.
 * @param {{ packages?: unknown }} lock
 * @returns {string[]}
 */
export function licenceProblems(lock) {
  if (!isMap(lock.packages)) return ["lockfile has no packages map"];
  const problems = [];
  for (const [path, value] of Object.entries(lock.packages)) {
    if (path === "") continue;
    const entry = isMap(value) ? value : {};
    const licence = entry.license;
    if (typeof licence === "string" && ALLOWED_LICENCES.has(licence)) continue;
    const shown =
      licence === undefined
        ? "(none)"
        : typeof licence === "string"
          ? licence
          : JSON.stringify(licence);
    const version =
      typeof entry.version === "string" ? entry.version : "(no-version)";
    problems.push(`${path} ${version} ${shown}`);
  }
  return problems.sort(byCodeUnit);
}

/**
 * Names in a dependency field that fall outside RUNTIME_DEPENDENCIES.
 * Map fields are optionalDependencies/peerDependencies; bundle fields are arrays.
 * Any other shape (bundleDependencies: true included) fails closed.
 * @param {string} field @param {unknown} value @param {boolean} isBundle
 * @returns {string[]}
 */
function extraFieldProblems(field, value, isBundle) {
  if (value === undefined) return [];
  const names = isBundle
    ? Array.isArray(value) && value.every((n) => typeof n === "string")
      ? value
      : null
    : isMap(value)
      ? Object.keys(value)
      : null;
  if (names === null)
    return [`dependency not allowed (${field}): ${JSON.stringify(value)}`];
  return names
    .filter((name) => !RUNTIME_DEPENDENCIES.includes(name))
    .map((name) => `dependency not allowed (${field}): ${name}`);
}

/**
 * One line per runtime dependency that is extra or missing, across every field
 * npm installs for users. devDependencies are left to the licence check.
 * @param {{ dependencies?: Record<string, string>, optionalDependencies?: unknown, peerDependencies?: unknown, bundleDependencies?: unknown, bundledDependencies?: unknown }} pkg
 * @returns {string[]}
 */
export function dependencyProblems(pkg) {
  const actual = Object.keys(pkg.dependencies ?? {});
  const extra = actual.filter((name) => !RUNTIME_DEPENDENCIES.includes(name));
  const missing = RUNTIME_DEPENDENCIES.filter((name) => !actual.includes(name));
  return [
    ...extra.map((name) => `dependency not allowed: ${name}`),
    ...missing.map((name) => `dependency missing: ${name}`),
    ...extraFieldProblems(
      "optionalDependencies",
      pkg.optionalDependencies,
      false,
    ),
    ...extraFieldProblems("peerDependencies", pkg.peerDependencies, false),
    ...extraFieldProblems("bundleDependencies", pkg.bundleDependencies, true),
    ...extraFieldProblems("bundledDependencies", pkg.bundledDependencies, true),
  ].sort(byCodeUnit);
}

/** Thrown when an input file cannot be read or parsed. */
class UnreadableError extends Error {}

/** @param {string} path @returns {any} */
function readJson(path) {
  try {
    return JSON.parse(readFileSync(path, "utf8"));
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error);
    throw new UnreadableError(`cannot read ${path}: ${reason}`);
  }
}

/**
 * @param {string} lockfilePath
 * @returns {string[]}
 */
export function check(lockfilePath) {
  const lock = readJson(lockfilePath);
  const pkg = readJson(join(dirname(lockfilePath), "package.json"));
  const version = isMap(lock) ? lock.lockfileVersion : undefined;
  const versionProblems =
    version === 2 || version === 3
      ? []
      : [
          `lockfile not supported: lockfileVersion ${JSON.stringify(version)}, need 2 or 3`,
        ];
  return [
    ...versionProblems,
    ...licenceProblems(isMap(lock) ? lock : {}),
    ...dependencyProblems(isMap(pkg) ? pkg : {}),
  ];
}

/**
 * @param {string[]} args
 * @returns {{ code: number, stdout: string, stderr: string }}
 */
export function main(args) {
  const lockfilePath = args[0] ?? "package-lock.json";
  let problems;
  try {
    problems = check(lockfilePath);
  } catch (error) {
    if (!(error instanceof UnreadableError)) throw error;
    return {
      code: 1,
      stdout: "",
      stderr: `check-licences: ${error.message}\n`,
    };
  }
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
