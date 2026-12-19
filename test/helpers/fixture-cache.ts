// CAP-153 (ADR-0035 section 1, piece P2): the heavy-fixture cache. A heavy test file
// hands a builder spec, an empty destination and a build callback to
// cachedFixture. On a hit the helper copies a stored tree into the destination
// and returns the stored result; on a miss the callback runs the builder, and
// the helper checks the output and stores it.
//
// Rules this file keeps (ADR-0035 section 1.4 and section 1.5, ADR-0001 gf-arch73 rule 7):
// - It never starts Node and carries no heap cap. It returns the builder's argv
//   to the test file, which starts the child with its own heap flag. Its only
//   child process is a memoised `git --version`.
// - The key covers every input in KEY_INPUTS; test/build/fixture-cache.test.ts
//   proves each one misses alone.
// - A restore copies (a reflink is allowed, a link never is), hashes every
//   restored file, and hands out no path inside the cache.
// - The output type check and the leak scan run before any cache write. The
//   manifest is written last and the entry appears by one rename; when another
//   process won the rename, its entry is kept.
// - A corrupt entry is a miss and a cache error is `store-failed`: neither fails
//   a test. Contract, leak and type errors throw.
import { execFileSync } from "node:child_process";
import { createHash, randomBytes } from "node:crypto";
import {
  chmodSync,
  constants,
  copyFileSync,
  existsSync,
  lstatSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  realpathSync,
  renameSync,
  rmSync,
  statSync,
  utimesSync,
  writeFileSync,
} from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import ts from "typescript";

export type Json =
  null | boolean | number | string | Json[] | { [k: string]: Json };

/** The key inputs of ADR-0035 section 1.3, in its order. */
export const KEY_INPUTS = [
  "format",
  "builder",
  "dist",
  "lock",
  "runtime",
  "node",
  "git",
  "env",
  "params",
] as const;
export type KeyInput = (typeof KEY_INPUTS)[number];

/** `builder` is "test/helpers/heavy-builders/<name>.mjs", relative to the root. */
export interface FixtureSpec {
  builder: string;
  params: { [k: string]: Json };
}

export interface CacheFacts {
  format: number;
  node: { version: string; platform: string; arch: string };
  git: string;
  env: Record<string, string | null>;
}

export interface CacheOptions {
  root: string;
  cacheDir: string;
  off: boolean;
  capBytes: number;
  entryMaxBytes: number;
  facts: CacheFacts;
  log: (line: string) => void;
}

export interface FixtureResult {
  result: unknown;
  hit: boolean;
}

const FORMAT = 1;
const MIB = 1048576;
const HOUR_MS = 3600000;
const BUILDER_PATH = /^test\/helpers\/heavy-builders\/[^/]+\.mjs$/;
const ENTRY_LISTING = ["files", "last-used", "manifest.json"];

/** The repository root. */
export const ROOT = path.resolve(
  fileURLToPath(new URL("../../", import.meta.url)),
);

function contract(message: string): never {
  throw new Error(`fixture-cache: ${message}`);
}

function sha256(bytes: Buffer | string): string {
  return createHash("sha256").update(bytes).digest("hex");
}

/**
 * Canonical JSON (keys sorted at every depth) of a plain JSON value. Throws on
 * anything else: a function, undefined, NaN, an infinite number, a bigint, a
 * symbol, an array hole, or an object that is not a plain object.
 */
export function canonicalJson(value: unknown, at = "params"): string {
  if (value === null || typeof value === "boolean")
    return JSON.stringify(value);
  if (typeof value === "string") return JSON.stringify(value);
  if (typeof value === "number") {
    if (!Number.isFinite(value))
      contract(`${at} is not plain JSON (${String(value)})`);
    return JSON.stringify(value);
  }
  if (Array.isArray(value)) {
    return `[${Array.from(value as unknown[], (v, i) => canonicalJson(v, `${at}[${String(i)}]`)).join(",")}]`;
  }
  if (typeof value === "object") {
    const proto: unknown = Object.getPrototypeOf(value);
    if (proto !== Object.prototype && proto !== null) {
      contract(`${at} is not a plain object`);
    }
    const obj = value as Record<string, unknown>;
    return `{${Object.keys(obj)
      .sort()
      .map((k) => `${JSON.stringify(k)}:${canonicalJson(obj[k], `${at}.${k}`)}`)
      .join(",")}}`;
  }
  return contract(`${at} is not plain JSON (${typeof value})`);
}

const DYNAMIC_IMPORT = /\bimport\s*\(/;
// Names that load a module without an import declaration.
const LOADER = /\brequire\b|createRequire|getBuiltinModule/;
// The guard pins a refusal of a comment right after the keyword (an F2 row).
const COMMENT_AFTER_KEYWORD = /^(?:import|export)\s*\/[/*]/;

function allowedSpecifier(spec: string): boolean {
  // Node reads a specifier as a URL: `%2e`, a backslash, a tab, `?` or `#` could
  // make it load another file than the path checked here.
  if (!/^[\w.:/-]+$/.test(spec)) return false;
  if (spec === "node:module") return false; // createRequire and the loader.
  if (spec.startsWith("node:")) return true;
  if (/^\.\/[^/]+\.mjs$/.test(spec)) return true;
  if (spec.startsWith("../../../dist/")) {
    return path.posix
      .normalize(`test/helpers/heavy-builders/${spec}`)
      .startsWith("dist/");
  }
  return false;
}

/**
 * The import specifiers of a builder source (ADR-0035 section 1.4 builder contract),
 * read from the TypeScript syntax tree; side-effect imports come last.
 * Throws on any `import(`, `eval` or `Function`, on a specifier outside
 * `node:*`, `../../../dist/**` and a sibling `./<name>.mjs`, on a source that does not parse, and on any
 * import, export-from or require form it does not recognise (it fails closed,
 * ADR-0035 section 1.3).
 */
export function builderImports(source: string): string[] {
  if (DYNAMIC_IMPORT.test(source)) contract("a builder may not use import(");
  const unrecognised = (form: string): never =>
    contract(
      `a builder holds an import, export or require form the scanner does not recognise, at "${form.slice(0, 30)}"`,
    );
  // The parser recovers from a syntax error and may lose an import there.
  const [error] =
    ts.transpileModule(source, {
      fileName: "builder.mjs",
      reportDiagnostics: true,
      compilerOptions: {
        target: ts.ScriptTarget.ESNext,
        module: ts.ModuleKind.ESNext,
      },
    }).diagnostics ?? [];
  if (error) unrecognised(source.slice(error.start ?? 0));
  const tree = ts.createSourceFile(
    "builder.mjs",
    source,
    ts.ScriptTarget.ESNext,
  );
  const from: string[] = [];
  const bare: string[] = [];
  const visit = (node: ts.Node): void => {
    // The raw source (the tree's own text), then each name and string unescaped.
    const { text } = node as { text?: unknown };
    const loader = typeof text === "string" ? text.search(LOADER) : -1;
    if (loader >= 0) unrecognised(String(text).slice(loader));
    // Both run text as code, which can hide an import.
    if (ts.isIdentifier(node) && /^(?:eval|Function)$/.test(node.text))
      contract(`a builder may not use ${node.text}`);
    if (
      (ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) &&
      node.moduleSpecifier
    ) {
      const form = node.getText(tree);
      if (
        !ts.isStringLiteral(node.moduleSpecifier) ||
        COMMENT_AFTER_KEYWORD.test(form)
      ) {
        return unrecognised(form);
      }
      const spec = node.moduleSpecifier.text;
      if (!allowedSpecifier(spec))
        contract(`a builder may not import "${spec}"`);
      const isBare = ts.isImportDeclaration(node) && !node.importClause;
      (isBare ? bare : from).push(spec);
    } else if (
      // Any other use of the keyword but import.meta: import(, import.defer(.
      node.kind === ts.SyntaxKind.ImportKeyword ||
      (ts.isMetaProperty(node) &&
        node.keywordToken === ts.SyntaxKind.ImportKeyword &&
        node.name.text !== "meta")
    ) {
      unrecognised(node.getText(tree));
    }
    ts.forEachChild(node, visit);
  };
  visit(tree);
  return [...from, ...bare];
}

/** sha256 of the builder and of every sibling module in its import closure. */
function builderClosure(root: string, builder: string): Record<string, string> {
  const out: Record<string, string> = {};
  const visit = (rel: string): void => {
    if (rel in out) return;
    const bytes = readFileSync(path.join(root, rel));
    out[rel] = sha256(bytes);
    for (const spec of builderImports(bytes.toString("utf8"))) {
      if (spec.startsWith("./")) {
        visit(path.posix.join(path.posix.dirname(rel), spec));
      }
    }
  };
  visit(builder);
  return out;
}

/** sha256 over `<path>\0<sha256>\n` of every regular file under dist/, sorted. */
function distHash(root: string): string {
  const dist = path.join(root, "dist");
  if (!existsSync(dist)) return sha256("");
  const lines = readdirSync(dist, { recursive: true, withFileTypes: true })
    .filter((d) => d.isFile())
    .map((d) => {
      const abs = path.join(d.parentPath, d.name);
      const rel = path.relative(dist, abs).split(path.sep).join("/");
      return `${rel}\0${sha256(readFileSync(abs))}\n`;
    })
    .sort();
  return sha256(lines.join(""));
}

/** The installed version of each `dependencies` package, or null. */
function runtimeVersions(root: string): Record<string, string | null> {
  const pkg = JSON.parse(
    readFileSync(path.join(root, "package.json"), "utf8"),
  ) as { dependencies?: Record<string, string> };
  const out: Record<string, string | null> = {};
  for (const name of Object.keys(pkg.dependencies ?? {}).sort()) {
    const file = path.join(root, "node_modules", name, "package.json");
    out[name] = existsSync(file)
      ? ((JSON.parse(readFileSync(file, "utf8")) as { version?: string })
          .version ?? null)
      : null;
  }
  return out;
}

/** The key inputs and the key (sha256 hex of their canonical JSON). */
export function fixtureKey(
  opts: CacheOptions,
  spec: FixtureSpec,
): { key: string; inputs: Record<KeyInput, unknown> } {
  if (!BUILDER_PATH.test(spec.builder)) {
    contract(
      `builder "${spec.builder}" is not test/helpers/heavy-builders/<name>.mjs`,
    );
  }
  if ("out" in spec.params) contract("params may not hold `out`");
  const params = canonicalJson(spec.params);
  const inputs: Record<KeyInput, unknown> = {
    format: opts.facts.format,
    builder: builderClosure(opts.root, spec.builder),
    dist: distHash(opts.root),
    lock: sha256(readFileSync(path.join(opts.root, "package-lock.json"))),
    runtime: runtimeVersions(opts.root),
    node: opts.facts.node,
    git: opts.facts.git,
    env: opts.facts.env,
    params: JSON.parse(params) as unknown,
  };
  return { key: sha256(canonicalJson(inputs, "inputs")), inputs };
}

interface TreeFile {
  path: string;
  mode: number;
  size: number;
}
interface Tree {
  dirs: { path: string; mode: number }[];
  files: TreeFile[];
  other: string[];
}

/** An lstat walk: directories, regular files, and every other entry. */
function walkTree(root: string): Tree {
  const tree: Tree = { dirs: [], files: [], other: [] };
  const visit = (rel: string): void => {
    for (const name of readdirSync(path.join(root, rel)).sort()) {
      const child = rel === "" ? name : `${rel}/${name}`;
      const st = lstatSync(path.join(root, child));
      if (st.isDirectory()) {
        tree.dirs.push({ path: child, mode: st.mode & 0o7777 });
        visit(child);
      } else if (st.isFile()) {
        tree.files.push({ path: child, mode: st.mode & 0o7777, size: st.size });
      } else {
        tree.other.push(child);
      }
    }
  };
  visit("");
  return tree;
}

/**
 * Files whose bytes may hold the destination or checkout path: git object and
 * index bytes. objects/info/alternates is plain text that git follows, so it is scanned.
 */
function leakExempt(rel: string): boolean {
  if (/(^|\/)\.git\/objects\/info\/alternates$/.test(rel)) return false;
  return /(^|\/)\.git\/objects\//.test(rel) || /(^|\/)\.git\/index$/.test(rel);
}

interface Manifest {
  format: number;
  key: string;
  inputs: Record<KeyInput, unknown>;
  result: unknown;
  dirs: { path: string; mode: number }[];
  files: (TreeFile & { sha256: string })[];
}

/**
 * The store-time checks (ADR-0035 section 1.4): only regular files and directories,
 * and no destination or checkout path (as given or as its realpath) in the
 * result or in a stored file. Throws on a failure. Returns the files with their hashes.
 */
function checkOutput(
  dest: string,
  result: unknown,
  cacheDir: string,
  root: string,
): { dirs: Tree["dirs"]; files: Manifest["files"] } {
  const tree = walkTree(dest);
  if (tree.other.length > 0) {
    contract(
      `the builder output holds a non-regular file: ${tree.other.join(", ")}`,
    );
  }
  const needles = [...new Set([dest, realpathSync(dest)])];
  const json = JSON.stringify(result);
  for (const needle of [...needles, cacheDir]) {
    if (json.includes(needle))
      contract(
        "the builder result holds the destination path or the cache path",
      );
  }
  // Checkouts share a cache, so a hit would point at another checkout.
  const checkout = [...new Set([root, realpathSync(root)])];
  if (checkout.some((n) => json.includes(n)))
    contract("the builder result holds the checkout path");
  const files = tree.files.map((f) => {
    const bytes = readFileSync(path.join(dest, f.path));
    if (!leakExempt(f.path) && needles.some((n) => bytes.includes(n))) {
      contract(`${f.path} holds the destination path`);
    }
    if (!leakExempt(f.path) && checkout.some((n) => bytes.includes(n))) {
      contract(`${f.path} holds the checkout path`);
    }
    return { ...f, sha256: sha256(bytes) };
  });
  return { dirs: tree.dirs, files };
}

function same(a: readonly string[], b: readonly string[]): boolean {
  return a.length === b.length && a.every((v, i) => v === b[i]);
}

/** Copies a stored entry into `dest` and checks every restored file. Throws when corrupt. */
function restore(
  entry: string,
  key: string,
  format: number,
  dest: string,
): unknown {
  if (!same(readdirSync(entry).sort(), ENTRY_LISTING))
    throw new Error("entry listing");
  const m = JSON.parse(
    readFileSync(path.join(entry, "manifest.json"), "utf8"),
  ) as Manifest;
  if (m.format !== format || m.key !== key)
    throw new Error("manifest format or key");
  const stored = walkTree(path.join(entry, "files"));
  if (
    stored.other.length > 0 ||
    !same(
      stored.dirs.map((d) => d.path),
      m.dirs.map((d) => d.path),
    ) ||
    !same(
      stored.files.map((f) => `${f.path}\0${String(f.size)}`),
      m.files.map((f) => `${f.path}\0${String(f.size)}`),
    )
  ) {
    throw new Error("entry files differ from the manifest");
  }
  for (const d of m.dirs)
    mkdirSync(path.join(dest, d.path), { recursive: true });
  for (const f of m.files) {
    const target = path.join(dest, f.path);
    copyFileSync(
      path.join(entry, "files", f.path),
      target,
      constants.COPYFILE_FICLONE,
    );
    chmodSync(target, f.mode);
    const bytes = readFileSync(target);
    if (bytes.length !== f.size || sha256(bytes) !== f.sha256) {
      throw new Error(`${f.path} differs from the manifest`);
    }
  }
  for (const d of [...m.dirs].reverse())
    chmodSync(path.join(dest, d.path), d.mode);
  return m.result;
}

function unique(): string {
  return `${String(process.pid)}.${randomBytes(4).toString("hex")}`;
}

/**
 * Moves a path under trash/, or removes it. Returns whether the path is gone.
 * It never throws: errors are ignored.
 */
function discard(cacheDir: string, target: string, key: string): boolean {
  try {
    mkdirSync(path.join(cacheDir, "trash"), { recursive: true });
    renameSync(target, path.join(cacheDir, "trash", `${key}.${unique()}`));
  } catch {
    try {
      rmSync(target, { recursive: true, force: true });
    } catch {
      // A cache error: the entry stays. Every restore re-checks it, so it is
      // never handed out, and the caller builds (ADR-0035 section 1.2).
    }
  }
  return !existsSync(target);
}

function emptyDir(dir: string): void {
  for (const name of readdirSync(dir)) {
    rmSync(path.join(dir, name), { recursive: true, force: true });
  }
}

function bytesUnder(dir: string): number {
  let total = 0;
  for (const d of readdirSync(dir, { recursive: true, withFileTypes: true })) {
    if (d.isFile()) total += lstatSync(path.join(d.parentPath, d.name)).size;
  }
  return total;
}

/** Evicts entries, least recently used first, when the total is over the cap. */
function evict(cacheDir: string, capBytes: number): void {
  const entries = path.join(cacheDir, "entries");
  const sized = readdirSync(entries).map((key) => {
    const dir = path.join(entries, key);
    let used: number;
    try {
      used = statSync(path.join(dir, "last-used")).mtimeMs;
    } catch {
      used = 0; // No last-used file: the oldest.
    }
    return { key, dir, used, bytes: bytesUnder(dir) };
  });
  let total = sized.reduce((sum, e) => sum + e.bytes, 0);
  if (total <= capBytes) return;
  for (const e of sized.sort((a, b) => a.used - b.used)) {
    if (total <= 0.75 * capBytes) break;
    try {
      const trashed = path.join(cacheDir, "trash", `${e.key}.${unique()}`);
      mkdirSync(path.join(cacheDir, "trash"), { recursive: true });
      renameSync(e.dir, trashed);
      total -= e.bytes;
      rmSync(trashed, { recursive: true, force: true });
    } catch {
      // A cache error: the entry stays.
    }
  }
}

const housekept = new Set<string>();

/** First use per cache directory per process: old tmp/ copies go, trash/ is emptied. */
function housekeep(cacheDir: string, now: number): void {
  const resolved = path.resolve(cacheDir);
  if (housekept.has(resolved)) return;
  housekept.add(resolved);
  try {
    const tmp = path.join(resolved, "tmp");
    for (const name of readdirSync(tmp)) {
      const abs = path.join(tmp, name);
      if (now - lstatSync(abs).mtimeMs > HOUR_MS) {
        rmSync(abs, { recursive: true, force: true });
      }
    }
  } catch {
    // A cache error is ignored.
  }
  try {
    emptyDir(path.join(resolved, "trash"));
  } catch {
    // A cache error is ignored.
  }
}

type StoreOutcome = "stored" | "too-big" | "failed";

function store(
  opts: CacheOptions,
  key: string,
  inputs: Record<KeyInput, unknown>,
  result: unknown,
  dest: string,
  checked: { dirs: Tree["dirs"]; files: Manifest["files"] },
): StoreOutcome {
  const size = checked.files.reduce((sum, f) => sum + f.size, 0);
  if (size > opts.entryMaxBytes) return "too-big";
  const tmp = path.join(opts.cacheDir, "tmp", `${key}.${unique()}`);
  try {
    mkdirSync(path.join(tmp, "files"), { recursive: true });
    for (const d of checked.dirs) {
      mkdirSync(path.join(tmp, "files", d.path), { recursive: true });
    }
    for (const f of checked.files) {
      copyFileSync(path.join(dest, f.path), path.join(tmp, "files", f.path));
    }
    writeFileSync(path.join(tmp, "last-used"), "");
    const manifest: Manifest = {
      format: opts.facts.format,
      key,
      inputs,
      result,
      dirs: checked.dirs,
      files: checked.files,
    };
    // The manifest is the last file written: an entry without one is corrupt.
    writeFileSync(path.join(tmp, "manifest.json"), JSON.stringify(manifest));
    const entries = path.join(opts.cacheDir, "entries");
    mkdirSync(entries, { recursive: true });
    try {
      renameSync(tmp, path.join(entries, key));
    } catch (err) {
      const code = (err as { code?: unknown }).code;
      if (code !== "EEXIST" && code !== "ENOTEMPTY") throw err;
      // Another store of this key won the rename: keep its entry.
      rmSync(tmp, { recursive: true, force: true });
    }
  } catch {
    try {
      rmSync(tmp, { recursive: true, force: true });
    } catch {
      // Best effort.
    }
    return "failed";
  }
  try {
    evict(opts.cacheDir, opts.capBytes);
  } catch {
    // A cache error is ignored.
  }
  return "stored";
}

function runBuild(
  build: (argv: readonly string[]) => string,
  argv: string[],
): unknown {
  const stdout = build(argv);
  try {
    return JSON.parse(stdout) as unknown;
  } catch {
    return contract("the builder's stdout is not one JSON value");
  }
}

/**
 * The cache with explicit options. Test seam for test/build/fixture-cache.test.ts
 * only; a consumer calls cachedFixture.
 */
export function cachedFixtureWith(
  opts: CacheOptions,
  spec: FixtureSpec,
  dest: string,
  build: (argv: readonly string[]) => string,
): FixtureResult {
  const { key, inputs } = fixtureKey(opts, spec);
  const out = path.resolve(dest);
  if (
    !existsSync(out) ||
    !statSync(out).isDirectory() ||
    readdirSync(out).length > 0
  ) {
    contract(`dest ${out} is not an empty directory`);
  }
  const name = path.basename(spec.builder, ".mjs");
  const say = (status: string): void => {
    opts.log(`fixture-cache ${name} ${status} ${key.slice(0, 12)}`);
  };
  const argv = [
    path.join(opts.root, spec.builder),
    JSON.stringify({ out, ...spec.params }),
  ];
  if (opts.off) {
    const result = runBuild(build, argv);
    say("off");
    return { result, hit: false };
  }
  const cacheDir = path.resolve(opts.cacheDir);
  housekeep(cacheDir, Date.now());
  const entry = path.join(cacheDir, "entries", key);
  let corrupt = false;
  let cleared = true;
  if (existsSync(entry)) {
    try {
      const result = restore(entry, key, opts.facts.format, out);
      const now = new Date();
      try {
        utimesSync(path.join(entry, "last-used"), now, now);
      } catch {
        // A cache error is ignored.
      }
      say("hit");
      return { result, hit: true };
    } catch {
      corrupt = true;
      cleared = discard(cacheDir, entry, key);
      emptyDir(out);
    }
  }
  const result = runBuild(build, argv);
  const checked = checkOutput(out, result, cacheDir, opts.root);
  // Never store over an entry that could not be cleared: macOS lets the rename
  // replace an emptied directory even when entries/ is read-only.
  const outcome = cleared
    ? store({ ...opts, cacheDir }, key, inputs, result, out, checked)
    : "failed";
  say(corrupt ? "corrupt" : outcome === "failed" ? "store-failed" : "miss");
  return { result, hit: false };
}

let gitVersion: string | undefined;

function gitVersionOnce(): string {
  gitVersion ??= execFileSync("git", ["--version"], {
    encoding: "utf8",
  }).trim();
  return gitVersion;
}

/** The options from the environment (ADR-0035 section 1.2 and section 1.4). */
export function optionsFromEnv(
  env: Record<string, string | undefined>,
  root: string,
): CacheOptions {
  const maxMiB = env.CAPDESK_FIXTURE_CACHE_MAX_MIB;
  if (maxMiB !== undefined && maxMiB !== "" && !/^[1-9]\d*$/.test(maxMiB)) {
    throw new Error(
      `fixture-cache: CAPDESK_FIXTURE_CACHE_MAX_MIB="${maxMiB}" is not a positive integer`,
    );
  }
  const facts: Record<string, string | null> = {
    TZ: env.TZ ?? null,
    LANG: env.LANG ?? null,
    LC_ALL: env.LC_ALL ?? null,
  };
  for (const k of Object.keys(env).sort()) {
    if (k.startsWith("GIT_")) facts[k] = env[k] ?? null;
  }
  const dir = env.CAPDESK_FIXTURE_CACHE_DIR;
  return {
    root,
    cacheDir:
      dir === undefined || dir === ""
        ? path.join(root, "node_modules", ".cache", "capdesk-test-fixtures")
        : dir,
    off: env.CAPDESK_FIXTURE_CACHE === "off",
    capBytes:
      (maxMiB === undefined || maxMiB === "" ? 2048 : Number(maxMiB)) * MIB,
    entryMaxBytes: 1024 * MIB,
    facts: {
      format: FORMAT,
      node: {
        version: process.version,
        platform: process.platform,
        arch: process.arch,
      },
      git: gitVersionOnce(),
      env: facts,
    },
    log: (line) => {
      console.log(line);
    },
  };
}

/**
 * The heavy-fixture cache (ADR-0035 section 1.5). `dest` is an empty directory from
 * tempDir(); `build` starts Node with the test file's own heap flag, then
 * argv, and returns the builder's stdout. Never branch a test on `hit`.
 */
export function cachedFixture(
  spec: FixtureSpec,
  dest: string,
  build: (argv: readonly string[]) => string,
): FixtureResult {
  return cachedFixtureWith(
    optionsFromEnv(process.env, ROOT),
    spec,
    dest,
    build,
  );
}
