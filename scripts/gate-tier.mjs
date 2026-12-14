// T1 gate selector (ADR-0035 §2.4, CAP-154).
// Usage: node scripts/gate-tier.mjs --base <ref> [--exclude-list]
// Decides which T1-gated calibration files the per-ticket gate may leave out. A gated file
// is left out only when no path changed between the merge base of <ref> and HEAD is in
// its trigger set: the file itself, its static import closure at HEAD, and FIXED_TRIGGERS.
// stdout is one JSON object { base, mergeBase, head, run, exclude, reasons }, or with
// --exclude-list only the comma-joined exclude, for CAPDESK_T1_EXCLUDE.
// Fails closed: on a base that does not resolve, a git error, dirty tracked files, an
// import( in no recognised form, a dist reference with no src file or an unresolved
// relative import, it excludes nothing and names the reason per file, exit 0. It exits
// non-zero only on a usage error. File content is read from HEAD, never the working tree.
import { execFileSync } from "node:child_process";
import path from "node:path";

/**
 * Mirror of T1_GATED_FILES in vitest.config.ts. This script cannot load the TS config
 * without vitest; test/build/gate-tier.test.ts pins the two equal.
 */
export const GATED = [
  "test/core/model/parse-work-calibration-p4b-2.test.ts",
  "test/core/model/parse-work-calibration-p4b.test.ts",
  "test/core/model/parse-work-calibration.test.ts",
  "test/core/model/parse-work-p4b-children.test.ts",
  "test/core/model/parse-work-p4b-qe.test.ts",
];

/** ADR-0035 §2.4 item 3: a change to any of these runs every gated file. */
export const FIXED_TRIGGERS = [
  "package.json",
  "package-lock.json",
  "tsconfig.json",
  "tsconfig.build.json",
  "vitest.config.ts",
  "test/helpers/build-dist.ts",
  "scripts/gate-tier.mjs",
  "test/build/gate-tier.test.ts",
];

/** @typedef {{ has(p: string): boolean, read(p: string): string }} Tree */
/** @typedef {string[] | string} Closure sorted files, or a fail-closed reason */
/**
 * @typedef {{ run: string[], exclude: string[], reasons: Record<string, string[] | string> }} Selection
 */

const STATIC = /(?<![\w$.])(?:import|export)\s[^;]*?\sfrom\s*["']([^"']+)["']/g;
const BARE_IMPORT = /(?<!["'\w$.])import\s*["']([^"']+)["']/g;
const DYNAMIC = /(?<![\w$.])import\(/g;
const LITERAL_ARG = /^\s*["']([^"']+)["']\s*\)/;
const DIST_ARG =
  /^\s*`?\s*\$\{JSON\.stringify\(DIST\(\s*["'][^"']+["']\s*\)\)\}\s*`?\s*\)/;
const NAME_ARG =
  /^\s*`?\s*\$\{JSON\.stringify\(([A-Za-z_$][\w$]*)\)\}\s*`?\s*\)/;
const DIST_CALL = /\bDIST\(\s*["']([^"']+)["']\s*\)/g;
const DIST_LITERAL = /["'`][^"'`]*?\bdist\/([\w./-]+)\.js["'`]/g;

/**
 * The src file a dist module path (`core/model/yaml.js` or `core/model/yaml`) maps to.
 * @param {string} rel
 */
const srcOf = (rel) => `src/${rel.replace(/\.js$/, "")}.ts`;

/**
 * Whether `const <name> = <initializer>;` in `text` holds exactly one dist/…js literal.
 * @param {string} text
 * @param {string} name
 */
function constIsDist(text, name) {
  const m = new RegExp(
    `\\bconst\\s+${name.replace(/\$/g, "\\$")}\\s*=([^;]*);`,
  ).exec(text);
  return m !== null && [...(m[1] ?? "").matchAll(DIST_LITERAL)].length === 1;
}

/**
 * The module references in one file: relative and bare specifiers, and dist modules.
 * @param {string} text
 * @returns {{ specs: string[], dist: string[] } | string}
 */
function references(text) {
  const specs = [
    ...[...text.matchAll(STATIC)].map((m) => m[1] ?? ""),
    ...[...text.matchAll(BARE_IMPORT)].map((m) => m[1] ?? ""),
  ];
  for (const m of text.matchAll(DYNAMIC)) {
    const rest = text.slice((m.index ?? 0) + m[0].length);
    const literal = LITERAL_ARG.exec(rest);
    if (literal) {
      specs.push(literal[1] ?? "");
      continue;
    }
    if (DIST_ARG.test(rest)) continue;
    const name = NAME_ARG.exec(rest)?.[1];
    if (name !== undefined && constIsDist(text, name)) continue;
    return `unrecognised import( form: import(${rest.slice(0, 60).split("\n")[0] ?? ""}`;
  }
  const dist = [
    ...[...text.matchAll(DIST_CALL)].map((m) => m[1] ?? ""),
    ...[...text.matchAll(DIST_LITERAL)].map((m) => m[1] ?? ""),
  ];
  return { specs, dist };
}

/**
 * The static import closure of `entry` (itself included), or the first fail-closed reason.
 * @param {string} entry
 * @param {Tree} tree
 * @returns {Closure}
 */
export function closure(entry, tree) {
  const seen = new Set();
  const queue = [entry];
  while (queue.length > 0) {
    const file = /** @type {string} */ (queue.shift());
    if (seen.has(file)) continue;
    seen.add(file);
    const refs = references(tree.read(file));
    if (typeof refs === "string") return `${file}: ${refs}`;
    for (const rel of refs.dist) {
      const src = srcOf(rel);
      if (!tree.has(src)) return `${file}: dist/${rel} has no ${src}`;
      queue.push(src);
    }
    for (const spec of refs.specs) {
      if (!spec.startsWith(".")) continue; // node: and bare: package-lock.json covers them
      const target = path.posix.normalize(
        path.posix.join(path.posix.dirname(file), spec),
      );
      const ts = target.replace(/\.js$/, ".ts");
      if (tree.has(ts)) queue.push(ts);
      else if (tree.has(target)) queue.push(target);
      else return `${file}: unresolved import ${spec}`;
    }
  }
  return [...seen].sort();
}

/**
 * The pure core: which gated files run, given the changed paths and each closure.
 * @param {readonly string[]} changedPaths
 * @param {Readonly<Record<string, Closure>>} closures
 * @returns {Selection}
 */
export function select(changedPaths, closures) {
  const changed = [...new Set(changedPaths)].sort();
  /** @type {Selection} */
  const out = { run: [], exclude: [], reasons: {} };
  for (const g of [...GATED].sort()) {
    const c = closures[g] ?? "no closure";
    if (typeof c === "string") {
      out.run.push(g);
      out.reasons[g] = c;
      continue;
    }
    const triggers = new Set([g, ...c, ...FIXED_TRIGGERS]);
    const matched = changed.filter((p) => triggers.has(p));
    (matched.length > 0 ? out.run : out.exclude).push(g);
    out.reasons[g] = matched;
  }
  return out;
}

/**
 * @param {string[]} args
 * @param {string} cwd
 */
function git(args, cwd) {
  // GIT_* is stripped so a hook-set GIT_DIR or GIT_INDEX_FILE cannot redirect the read.
  const env = Object.fromEntries(
    Object.entries(process.env).filter(([key]) => !key.startsWith("GIT_")),
  );
  return execFileSync("git", args, {
    cwd,
    env,
    encoding: "utf8",
    stdio: ["ignore", "pipe", "pipe"],
    maxBuffer: 64 * 1024 * 1024,
    timeout: 30_000,
    killSignal: "SIGKILL",
  });
}

/**
 * Every gated file failed closed for one reason.
 * @param {string} reason
 * @returns {Selection}
 */
const allRun = (reason) =>
  select([], Object.fromEntries(GATED.map((g) => [g, reason])));

/**
 * @param {string} base
 * @param {string} cwd
 * @returns {{ mergeBase: string | null, head: string | null } & Selection}
 */
function decide(base, cwd) {
  let head = null;
  let mergeBase = null;
  try {
    git(["rev-parse", "--verify", "--quiet", `${base}^{commit}`], cwd);
  } catch {
    return { mergeBase, head, ...allRun(`base does not resolve: ${base}`) };
  }
  try {
    head = git(["rev-parse", "HEAD"], cwd).trim();
    mergeBase = git(["merge-base", base, "HEAD"], cwd).trim();
    if (git(["status", "--porcelain", "--untracked-files=no"], cwd) !== "") {
      return { mergeBase, head, ...allRun("tracked files are dirty") };
    }
    const changed = git(
      ["diff", "--no-renames", "--name-only", "-z", `${base}...HEAD`],
      cwd,
    )
      .split("\0")
      .filter((p) => p !== "");
    const files = new Set(
      git(["ls-tree", "-r", "-z", "--name-only", "HEAD"], cwd)
        .split("\0")
        .filter((p) => p !== ""),
    );
    /** @type {Tree} */
    const tree = {
      has: (p) => files.has(p),
      read: (p) => git(["show", `HEAD:${p}`], cwd),
    };
    const closures = Object.fromEntries(
      GATED.map((g) => [
        g,
        tree.has(g) ? closure(g, tree) : `${g}: not at HEAD`,
      ]),
    );
    return { mergeBase, head, ...select(changed, closures) };
  } catch (e) {
    const detail = e instanceof Error ? e.message.split("\n")[0] : String(e);
    return { mergeBase, head, ...allRun(`git error: ${detail ?? ""}`) };
  }
}

const USAGE =
  "usage: node scripts/gate-tier.mjs --base <ref> [--exclude-list]\n";

/**
 * @param {string[]} args
 * @param {string} cwd
 * @returns {{ code: number, stdout: string, stderr: string }}
 */
export function main(args, cwd) {
  let base;
  let list = false;
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (a === "--base" && base === undefined && i + 1 < args.length) {
      base = args[++i];
    } else if (a === "--exclude-list" && !list) {
      list = true;
    } else {
      return {
        code: 2,
        stdout: "",
        stderr: `gate-tier: bad argument ${String(a)}\n${USAGE}`,
      };
    }
  }
  if (base === undefined || base === "") {
    return {
      code: 2,
      stdout: "",
      stderr: `gate-tier: --base is required\n${USAGE}`,
    };
  }
  const d = decide(base, cwd);
  const stdout = list
    ? `${d.exclude.join(",")}\n`
    : `${JSON.stringify({ base, mergeBase: d.mergeBase, head: d.head, run: d.run, exclude: d.exclude, reasons: d.reasons }, null, 2)}\n`;
  return { code: 0, stdout, stderr: "" };
}

if (import.meta.main) {
  const result = main(process.argv.slice(2), process.cwd());
  process.stdout.write(result.stdout);
  process.stderr.write(result.stderr);
  process.exitCode = result.code;
}
