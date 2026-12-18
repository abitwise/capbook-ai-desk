// CAP-153 (ADR-0035 section 1.7 items 1 to 3): the guard of the heavy-fixture
// cache test/helpers/fixture-cache.ts. A light file. Every case runs on a
// scratch root (a fake dist/, lockfile, node_modules/<dep>/package.json and
// builder modules) and a fresh temp cache directory, with injected host facts,
// never on a real cache directory. The build callback is an in-process fake
// that follows the builder contract, so this file starts no Node child. Heap
// flag names are built from parts with no `=`, so this file carries no cap.
import { createHash } from "node:crypto";
import {
  chmodSync,
  existsSync,
  lstatSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  realpathSync,
  renameSync,
  rmSync,
  statSync,
  symlinkSync,
  utimesSync,
  writeFileSync,
} from "node:fs";
import path, { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, describe, expect, it, vi } from "vitest";
import * as config from "../../vitest.config.js";
import { HEAVY_TEST_FILES } from "../../vitest.config.js";
import { tempDir } from "../helpers/book.js";
import { mkfifo, socketAt } from "../helpers/doctor.js";
import {
  builderImports,
  cachedFixtureWith,
  fixtureKey,
  KEY_INPUTS,
  optionsFromEnv,
  type CacheOptions,
  type FixtureResult,
  type FixtureSpec,
  type Json,
  type KeyInput,
} from "../helpers/fixture-cache.js";
import { cpSync, linkSync } from "node:fs";
import { cachedFixture, ROOT } from "../helpers/fixture-cache.js";

// A pass-through node:fs that records the write calls while `fsTrace.on` is set
// (case A1, probe PR-1: the helper's named imports see this module).
const fsTrace = vi.hoisted(() => ({ on: false, calls: [] as string[][] }));
vi.mock("node:fs", async (orig) => {
  const fs = await orig<typeof import("node:fs")>();
  const wrap =
    <A extends unknown[], R>(name: string, f: (...a: A) => R) =>
    (...a: A): R => {
      if (fsTrace.on) fsTrace.calls.push([name, String(a[0]), String(a[1])]);
      return f(...a);
    };
  return {
    ...fs,
    writeFileSync: wrap("writeFileSync", fs.writeFileSync),
    copyFileSync: wrap("copyFileSync", fs.copyFileSync),
    mkdirSync: wrap("mkdirSync", fs.mkdirSync),
    renameSync: wrap("renameSync", fs.renameSync),
  };
});

const repo = fileURLToPath(new URL("../../", import.meta.url));
const BUILDER = "test/helpers/heavy-builders/b.mjs";
const LINE =
  /^fixture-cache b (hit|miss|corrupt|store-failed|off) [0-9a-f]{12}$/;

interface Scratch {
  root: string;
  opts: CacheOptions;
  spec: FixtureSpec;
  logs: string[];
  returned: number;
}

const scratches: Scratch[] = [];

/** A scratch root, a fresh cache directory and fixed facts. */
function scratch(over: Partial<CacheOptions> = {}): Scratch {
  const root = tempDir();
  const files: Record<string, string> = {
    "dist/core/a.js": "export const a = 1;\n",
    "dist/core/b.js": "export const b = 2;\n",
    "package.json": JSON.stringify({ dependencies: { dep: "^1.0.0" } }),
    "package-lock.json": JSON.stringify({ lockfileVersion: 3 }),
    "node_modules/dep/package.json": JSON.stringify({ version: "1.0.0" }),
    [BUILDER]:
      'import { writeFileSync } from "node:fs";\n' +
      'import { a } from "../../../dist/core/a.js";\n' +
      'import { lib } from "./lib.mjs";\n' +
      "writeFileSync(lib, String(a));\n",
    "test/helpers/heavy-builders/lib.mjs": 'export const lib = "x";\n',
    "test/helpers/heavy-builders/other.mjs": "export const other = 1;\n",
  };
  for (const [rel, text] of Object.entries(files)) {
    mkdirSync(dirname(join(root, rel)), { recursive: true });
    writeFileSync(join(root, rel), text);
  }
  const logs: string[] = [];
  const s: Scratch = {
    root,
    logs,
    returned: 0,
    spec: { builder: BUILDER, params: { rows: 3 } },
    opts: {
      root,
      cacheDir: tempDir(),
      off: false,
      capBytes: 1 << 30,
      entryMaxBytes: 1 << 30,
      facts: {
        format: 1,
        node: { version: "v26.0.0", platform: "linux", arch: "x64" },
        git: "git version 2.0.0",
        env: { TZ: "UTC", LANG: null, LC_ALL: null, GIT_CONFIG_NOSYSTEM: "1" },
      },
      log: (line) => logs.push(line),
      ...over,
    },
  };
  scratches.push(s);
  return s;
}

// Criterion 6: every call that returns logs exactly one line, in the section 1.4 form.
afterEach(() => {
  for (const s of scratches.splice(0)) {
    expect(s.logs.length).toBe(s.returned);
    for (const line of s.logs) expect(line).toMatch(LINE);
  }
});

type Content = string | Buffer | ((out: string) => string);
const FILES: Record<string, Content> = {
  "a.txt": "alpha\n",
  "sub/b.bin": Buffer.from([0, 1, 2, 255]),
  "sub/deep/c.txt": "gamma",
};

interface FakeBuild {
  (argv: readonly string[]): string;
  calls: string[][];
}

/** A counting build callback: writes `files` (and an empty dir) under `out`, returns `result`. */
function fakeBuild(
  files: Record<string, Content> = FILES,
  result: Json | ((out: string) => Json) = { rows: 3 },
  also?: (out: string) => void,
): FakeBuild {
  const calls: string[][] = [];
  const fn = (argv: readonly string[]): string => {
    calls.push([...argv]);
    const { out } = JSON.parse(argv[1] ?? "") as { out: string };
    mkdirSync(join(out, "empty"));
    for (const [rel, content] of Object.entries(files)) {
      mkdirSync(dirname(join(out, rel)), { recursive: true });
      writeFileSync(
        join(out, rel),
        typeof content === "function" ? content(out) : content,
      );
    }
    also?.(out);
    return JSON.stringify(typeof result === "function" ? result(out) : result);
  };
  return Object.assign(fn, { calls });
}

function run(
  s: Scratch,
  build: FakeBuild,
  dest: string = tempDir(),
  opts: CacheOptions = s.opts,
): FixtureResult {
  const r = cachedFixtureWith(opts, s.spec, dest, build);
  s.returned += 1;
  return r;
}

/** sha256 per file and "dir" per directory, by relative path. */
function treeOf(dir: string): Record<string, string> {
  const out: Record<string, string> = {};
  for (const d of readdirSync(dir, { recursive: true, withFileTypes: true })) {
    const abs = join(d.parentPath, d.name);
    const rel = path.relative(dir, abs).split(path.sep).join("/");
    out[rel] = d.isDirectory()
      ? "dir"
      : createHash("sha256").update(readFileSync(abs)).digest("hex");
  }
  return Object.fromEntries(Object.entries(out).sort());
}

function list(dir: string): string[] {
  return existsSync(dir) ? readdirSync(dir).sort() : [];
}

const tag = (line: string | undefined): string =>
  (line ?? "").split(" ")[3] ?? "";

function keyOf(s: Scratch): string {
  return fixtureKey(s.opts, s.spec).key;
}

function flipLastByte(file: string): void {
  const bytes = readFileSync(file);
  bytes[bytes.length - 1] = (bytes[bytes.length - 1] ?? 0) ^ 1;
  writeFileSync(file, bytes);
}

type Mutator = readonly [label: string, apply: (s: Scratch) => void];

// One change per key input, applied alone (criterion 1). Typed by KEY_INPUTS, so an
// input with no entry fails the typecheck, and the test below fails at run time.
const MUTATORS: Record<KeyInput, readonly Mutator[]> = {
  format: [["format 1 to 2", (s) => (s.opts.facts.format = 2)]],
  builder: [
    ["a byte of the builder", (s) => flipLastByte(join(s.root, BUILDER))],
    [
      "a byte of an imported sibling",
      (s) => flipLastByte(join(s.root, "test/helpers/heavy-builders/lib.mjs")),
    ],
  ],
  dist: [
    [
      "a byte of a dist file",
      (s) => flipLastByte(join(s.root, "dist/core/a.js")),
    ],
    [
      "a dist file added",
      (s) => writeFileSync(join(s.root, "dist/core/c.js"), "export {};\n"),
    ],
  ],
  lock: [
    ["a lockfile byte", (s) => flipLastByte(join(s.root, "package-lock.json"))],
  ],
  runtime: [
    [
      "an installed dependency version",
      (s) =>
        writeFileSync(
          join(s.root, "node_modules/dep/package.json"),
          JSON.stringify({ version: "1.0.1" }),
        ),
    ],
  ],
  node: [
    ["node version", (s) => (s.opts.facts.node.version = "v26.0.1")],
    ["platform", (s) => (s.opts.facts.node.platform = "darwin")],
    ["arch", (s) => (s.opts.facts.node.arch = "arm64")],
  ],
  git: [["git version", (s) => (s.opts.facts.git = "git version 2.0.1")]],
  env: [
    ["an env value", (s) => (s.opts.facts.env.TZ = "Europe/Tallinn")],
    ["a GIT_* variable set", (s) => (s.opts.facts.env.GIT_X = "1")],
  ],
  params: [
    ["a param value", (s) => (s.spec = { ...s.spec, params: { rows: 4 } })],
  ],
};

const MUTATOR_ROWS = KEY_INPUTS.flatMap((input) =>
  MUTATORS[input].map(([label, apply]) => ({ input, label, apply })),
);

describe("the key (criterion 1)", () => {
  it("K1: KEY_INPUTS are the nine inputs of ADR-0035 section 1.3, in order", () => {
    expect(KEY_INPUTS).toEqual([
      "format",
      "builder",
      "dist",
      "lock",
      "runtime",
      "node",
      "git",
      "env",
      "params",
    ]);
  });

  it("K2: the mutator table has a non-empty entry for every key input", () => {
    expect(Object.keys(MUTATORS).sort()).toEqual([...KEY_INPUTS].sort());
    for (const input of KEY_INPUTS)
      expect(MUTATORS[input].length).toBeGreaterThan(0);
    expect(MUTATOR_ROWS).toHaveLength(14);
  });

  it.each(MUTATOR_ROWS)(
    "K3: $input, $label alone: the next call misses and builds once",
    ({ apply }) => {
      const s = scratch();
      const build = fakeBuild();
      run(s, build);
      expect(build.calls).toHaveLength(1);
      expect(s.logs[0]).toMatch(/ miss /);
      apply(s);
      expect(run(s, build).hit).toBe(false);
      expect(s.logs[1]).toMatch(/ miss /);
      expect(build.calls).toHaveLength(2);
      expect(tag(s.logs[1])).not.toBe(tag(s.logs[0]));
    },
  );

  it("K4: equal inputs hit: no build, equal bytes and result", () => {
    const s = scratch();
    const build = fakeBuild();
    const d1 = tempDir();
    const first = run(s, build, d1);
    const d2 = tempDir();
    const second = run(s, build, d2);
    expect(first.hit).toBe(false);
    expect(second.hit).toBe(true);
    expect(build.calls).toHaveLength(1);
    expect(s.logs[1]).toBe(`fixture-cache b hit ${tag(s.logs[0])}`);
    expect(treeOf(d2)).toEqual(treeOf(d1));
    expect(treeOf(d2)).toHaveProperty("empty", "dir");
    expect(second.result).toEqual(first.result);
    expect(second.result).toEqual({ rows: 3 });
  });

  it("K5: two different destination directories hit (the output path is not a key input)", () => {
    const s = scratch();
    const build = fakeBuild();
    const d1 = tempDir();
    const d2 = join(tempDir(), "deeper", "dest");
    mkdirSync(d2, { recursive: true });
    run(s, build, d1);
    expect(run(s, build, d2).hit).toBe(true);
    expect(build.calls).toHaveLength(1);
    expect(treeOf(d2)).toEqual(treeOf(d1));
  });

  it("K6: an unimported sibling and the order of param keys do not change the key", () => {
    const s = scratch();
    s.spec = { builder: BUILDER, params: { a: 1, b: [1, { y: 2, x: 1 }] } };
    const build = fakeBuild();
    run(s, build);
    flipLastByte(join(s.root, "test/helpers/heavy-builders/other.mjs"));
    s.spec = { builder: BUILDER, params: { b: [1, { x: 1, y: 2 }], a: 1 } };
    expect(run(s, build).hit).toBe(true);
    expect(build.calls).toHaveLength(1);
  });

  it.each([
    ["a function", { f: () => 1 }],
    ["undefined", { u: undefined }],
    ["NaN", { n: Number.NaN }],
    ["Infinity", { n: Number.POSITIVE_INFINITY }],
    ["-Infinity", { n: Number.NEGATIVE_INFINITY }],
    ["a nested NaN", { a: [Number.NaN] }],
    ["a Date", { d: new Date(0) }],
    ["a bigint", { b: 1n }],
  ])(
    "K7: a param that is not plain JSON (%s) throws before any build",
    (_label, params) => {
      const s = scratch();
      s.spec = {
        builder: BUILDER,
        params: params as unknown as FixtureSpec["params"],
      };
      const build = fakeBuild();
      expect(() => run(s, build)).toThrow(/fixture-cache: params/);
      expect(build.calls).toHaveLength(0);
      expect(list(join(s.opts.cacheDir, "entries"))).toEqual([]);
    },
  );

  it.each([
    [
      "a builder outside heavy-builders/",
      "test/helpers/x.mjs",
      "",
      /heavy-builders/,
    ],
    [
      "import(",
      "test/helpers/heavy-builders/d.mjs",
      'await import("node:fs");\n',
      /import\(/,
    ],
    [
      "a package import",
      "test/helpers/heavy-builders/d.mjs",
      'import y from "yaml";\n',
      /"yaml"/,
    ],
    [
      "a parent import",
      "test/helpers/heavy-builders/d.mjs",
      'import x from "../x.mjs";\n',
      /"\.\.\/x\.mjs"/,
    ],
    [
      "a sibling with a bad import",
      "test/helpers/heavy-builders/d.mjs",
      'import "./e.mjs";\n',
      /"zod"/,
    ],
  ])(
    "K8: contract error, %s, throws before any build",
    (_label, builder, source, message) => {
      const s = scratch();
      const dir = join(s.root, "test/helpers/heavy-builders");
      writeFileSync(join(s.root, builder), source);
      writeFileSync(join(dir, "e.mjs"), 'export { z } from "zod";\n');
      s.spec = { builder, params: {} };
      const build = fakeBuild();
      expect(() => run(s, build)).toThrow(message);
      expect(build.calls).toHaveLength(0);
    },
  );

  it("K8: params.out and a non-empty dest throw before any build", () => {
    const s = scratch();
    const build = fakeBuild();
    s.spec = { builder: BUILDER, params: { out: "/elsewhere" } };
    expect(() => run(s, build)).toThrow(/params may not hold `out`/);
    s.spec = { builder: BUILDER, params: { rows: 3 } };
    const dest = tempDir();
    writeFileSync(join(dest, "x"), "x");
    expect(() => run(s, build, dest)).toThrow(/not an empty directory/);
    expect(() => run(s, build, join(dest, "missing"))).toThrow(
      /not an empty directory/,
    );
    expect(build.calls).toHaveLength(0);
  });

  it("K9: the build callback gets the builder path and one JSON argument", () => {
    const s = scratch();
    const build = fakeBuild();
    const dest = tempDir();
    run(s, build, dest);
    expect(build.calls).toEqual([
      [join(s.root, BUILDER), JSON.stringify({ out: dest, rows: 3 })],
    ]);
  });
});

function entryDir(s: Scratch): string {
  return join(s.opts.cacheDir, "entries", keyOf(s));
}

function rewriteManifest(
  entry: string,
  edit: (m: Record<string, unknown>) => void,
): void {
  const file = join(entry, "manifest.json");
  const m = JSON.parse(readFileSync(file, "utf8")) as Record<string, unknown>;
  edit(m);
  writeFileSync(file, JSON.stringify(m));
}

describe("a corrupt entry is a miss (criterion 2)", () => {
  it.each([
    [
      "a truncated file",
      (e: string) => writeFileSync(join(e, "files/a.txt"), "al"),
    ],
    [
      "one flipped byte",
      (e: string) => flipLastByte(join(e, "files/sub/deep/c.txt")),
    ],
    ["a deleted manifest", (e: string) => rmSync(join(e, "manifest.json"))],
    [
      "a garbage manifest",
      (e: string) => writeFileSync(join(e, "manifest.json"), "{not json"),
    ],
    [
      "a manifest of another format",
      (e: string) => rewriteManifest(e, (m) => (m.format = 2)),
    ],
    [
      "a manifest with another key",
      (e: string) => rewriteManifest(e, (m) => (m.key = "0".repeat(64))),
    ],
    [
      "an extra file",
      (e: string) => writeFileSync(join(e, "files/extra.txt"), "extra"),
    ],
    ["a missing file", (e: string) => rmSync(join(e, "files/sub/b.bin"))],
    [
      "a leftover tmp/ directory in the entry",
      (e: string) => mkdirSync(join(e, "tmp")),
    ],
  ])(
    "C: %s rebuilds, trashes the entry, logs corrupt, and the next call hits",
    (_label, damage) => {
      const s = scratch();
      const build = fakeBuild();
      const d1 = tempDir();
      run(s, build, d1);
      damage(entryDir(s));
      const d2 = tempDir();
      const r = run(s, build, d2);
      expect(r.hit).toBe(false);
      expect(r.result).toEqual({ rows: 3 });
      expect(build.calls).toHaveLength(2);
      expect(s.logs[1]).toBe(`fixture-cache b corrupt ${tag(s.logs[0])}`);
      expect(list(join(s.opts.cacheDir, "trash"))).toHaveLength(1);
      expect(treeOf(d2)).toEqual(treeOf(d1));
      const d3 = tempDir();
      expect(run(s, build, d3).hit).toBe(true);
      expect(build.calls).toHaveLength(2);
      expect(treeOf(d3)).toEqual(treeOf(d1));
    },
  );
});

function expectNothingStored(s: Scratch): void {
  expect(list(join(s.opts.cacheDir, "entries"))).toEqual([]);
  expect(list(join(s.opts.cacheDir, "tmp"))).toEqual([]);
}

describe("leak and type checks refuse the store (criterion 3)", () => {
  it("L1: the destination path in a stored file throws", () => {
    const s = scratch();
    const build = fakeBuild({
      ...FILES,
      "sub/where.txt": (out) => `at ${out}\n`,
    });
    expect(() => run(s, build)).toThrow(
      /sub\/where\.txt holds the destination path/,
    );
    expectNothingStored(s);
  });

  it("L2: the destination path in the result throws", () => {
    const s = scratch();
    const build = fakeBuild(FILES, (out) => ({ dir: out }));
    expect(() => run(s, build)).toThrow(/result holds the destination path/);
    expectNothingStored(s);
  });

  it("L3: the destination's realpath in a file throws when dest is a symlinked path", () => {
    const s = scratch();
    const real = tempDir();
    const alias = join(tempDir(), "alias");
    symlinkSync(real, alias);
    const build = fakeBuild({
      ...FILES,
      "real.txt": () => realpathSync(alias),
    });
    expect(() => run(s, build, alias)).toThrow(
      /real\.txt holds the destination path/,
    );
    expectNothingStored(s);
  });

  it("L4: a symlink in the output throws", () => {
    const s = scratch();
    const build = fakeBuild(FILES, { rows: 3 }, (out) =>
      symlinkSync("a.txt", join(out, "link")),
    );
    expect(() => run(s, build)).toThrow(/non-regular file: link/);
    expectNothingStored(s);
  });

  it("L5: a FIFO in the output throws", () => {
    const s = scratch();
    const build = fakeBuild(FILES, { rows: 3 }, (out) =>
      mkfifo(join(out, "fifo")),
    );
    expect(() => run(s, build)).toThrow(/non-regular file: fifo/);
    expectNothingStored(s);
  });

  it("L6: a socket in the output throws (a short socket path for the macOS leg)", async () => {
    const s = scratch();
    const short = mkdtempSync("/tmp/fc-");
    try {
      await socketAt(join(short, "s"));
      const build = fakeBuild(FILES, { rows: 3 }, (out) =>
        renameSync(join(short, "s"), join(out, "sock")),
      );
      expect(() => run(s, build)).toThrow(/non-regular file: sock/);
      expectNothingStored(s);
    } finally {
      rmSync(short, { recursive: true, force: true });
    }
  });

  it("L7: the destination path under .git/objects/ and in .git/index is allowed", () => {
    const s = scratch();
    const build = fakeBuild({
      ...FILES,
      "repo/.git/objects/ab/cd": (out) => out,
      "repo/.git/index": (out) => out,
    });
    run(s, build);
    expect(list(join(s.opts.cacheDir, "entries"))).toHaveLength(1);
    expect(run(s, build).hit).toBe(true);
  });
});

describe("a restore never shares bytes with the cache (criterion 4)", () => {
  it("R1: no restored file is a symlink or a hardlink", () => {
    const s = scratch();
    const build = fakeBuild();
    run(s, build);
    const dest = tempDir();
    expect(run(s, build, dest).hit).toBe(true);
    for (const rel of ["a.txt", "sub/b.bin", "sub/deep/c.txt"]) {
      expect(lstatSync(join(dest, rel)).isSymbolicLink()).toBe(false);
      expect(statSync(join(dest, rel)).nlink).toBe(1);
    }
  });

  it("R2: the result holds no cache path, and a result that names the cache throws", () => {
    const s = scratch();
    const build = fakeBuild();
    run(s, build);
    const { result } = run(s, build);
    const json = JSON.stringify(result);
    expect(json).not.toContain(s.opts.cacheDir);
    expect(json).not.toContain(realpathSync(s.opts.cacheDir));
    const t = scratch();
    expect(() => run(t, fakeBuild(FILES, { at: t.opts.cacheDir }))).toThrow(
      /result holds the destination path/,
    );
    expectNothingStored(t);
  });

  it("R3: a write to a restored file does not reach the cache", () => {
    const s = scratch();
    const build = fakeBuild();
    const d1 = tempDir();
    run(s, build, d1);
    const d2 = tempDir();
    run(s, build, d2);
    writeFileSync(join(d2, "a.txt"), "changed");
    const d3 = tempDir();
    expect(run(s, build, d3).hit).toBe(true);
    expect(readFileSync(join(d3, "a.txt"), "utf8")).toBe("alpha\n");
    expect(treeOf(d3)).toEqual(treeOf(d1));
  });
});

describe("the store is atomic (criterion 5)", () => {
  it("A1: manifest.json is the last write into the temp copy before the rename", () => {
    const s = scratch();
    const key = keyOf(s);
    fsTrace.calls = [];
    fsTrace.on = true;
    try {
      run(s, fakeBuild());
    } finally {
      fsTrace.on = false;
    }
    const entry = join(s.opts.cacheDir, "entries", key);
    const at = fsTrace.calls.findIndex(
      (c) => c[0] === "renameSync" && c[2] === entry,
    );
    expect(at).toBeGreaterThan(0);
    const tmp = fsTrace.calls[at]?.[1] ?? "";
    expect(path.basename(tmp)).toMatch(new RegExp(`^${key}\\.`));
    const target = (c: string[]): string =>
      (c[0] === "copyFileSync" ? c[2] : c[1]) ?? "";
    const writes = fsTrace.calls
      .slice(0, at)
      .filter(
        (c) => c[0] !== "mkdirSync" && target(c).startsWith(tmp + path.sep),
      );
    expect(writes.length).toBeGreaterThan(3);
    expect(writes.at(-1)).toEqual([
      "writeFileSync",
      join(tmp, "manifest.json"),
      expect.any(String),
    ]);
    expect(
      fsTrace.calls.slice(at + 1).filter((c) => target(c).startsWith(tmp)),
    ).toEqual([]);
  });

  it("A2: a second store of the same key keeps the existing entry", () => {
    const s = scratch();
    const inner = fakeBuild();
    const innerDest = tempDir();
    let manifest = { ino: 0, mtimeMs: 0 };
    const outer = fakeBuild(FILES, { rows: 3 }, () => {
      run(s, inner, innerDest);
      const st = statSync(join(entryDir(s), "manifest.json"));
      manifest = { ino: st.ino, mtimeMs: st.mtimeMs };
    });
    const outerDest = tempDir();
    const r = run(s, outer, outerDest);
    expect(r.hit).toBe(false);
    expect(s.logs).toEqual([s.logs[0], s.logs[0]]);
    expect(s.logs[0]).toMatch(/ miss /);
    expect(list(join(s.opts.cacheDir, "entries"))).toEqual([keyOf(s)]);
    const st = statSync(join(entryDir(s), "manifest.json"));
    expect({ ino: st.ino, mtimeMs: st.mtimeMs }).toEqual(manifest);
    expect(list(join(s.opts.cacheDir, "tmp"))).toEqual([]);
    expect(treeOf(outerDest)).toEqual(treeOf(innerDest));
  });

  it("A3: first use removes tmp/ copies over 1 hour old and empties trash/, once", () => {
    const s = scratch();
    const cache = s.opts.cacheDir;
    const now = Date.now() / 1000;
    for (const [rel, age] of [
      ["tmp/old", 7200],
      ["tmp/young", 60],
      ["trash/x", 0],
    ] as const) {
      mkdirSync(join(cache, rel), { recursive: true });
      writeFileSync(join(cache, rel, "f"), "x");
      utimesSync(join(cache, rel), now - age, now - age);
    }
    const build = fakeBuild();
    run(s, build);
    expect(list(join(cache, "tmp"))).toEqual(["young"]);
    expect(list(join(cache, "trash"))).toEqual([]);
    mkdirSync(join(cache, "tmp/old2"));
    utimesSync(join(cache, "tmp/old2"), now - 7200, now - 7200);
    run(s, build);
    expect(list(join(cache, "tmp"))).toEqual(["old2", "young"]);
  });

  it("A4: a leftover temp copy of the same key is a plain miss, and the store succeeds", () => {
    const s = scratch();
    const left = join(s.opts.cacheDir, "tmp", `${keyOf(s)}.1.x`, "files");
    mkdirSync(left, { recursive: true });
    writeFileSync(join(left, "a.txt"), "partial");
    const build = fakeBuild();
    expect(run(s, build).hit).toBe(false);
    expect(s.logs[0]).toMatch(/ miss /);
    expect(run(s, build).hit).toBe(true);
    expect(build.calls).toHaveLength(1);
  });
});

describe("a cache error never fails a test (criterion 6)", () => {
  it("E1: a cache directory under a regular file: store-failed, result returned", () => {
    const s = scratch();
    const file = join(tempDir(), "file");
    writeFileSync(file, "x");
    s.opts.cacheDir = join(file, "cache");
    const build = fakeBuild();
    const dest = tempDir();
    const r = run(s, build, dest);
    expect(r).toEqual({ result: { rows: 3 }, hit: false });
    expect(s.logs).toEqual([
      `fixture-cache b store-failed ${keyOf(s).slice(0, 12)}`,
    ]);
    expect(build.calls).toHaveLength(1);
    expect(Object.keys(treeOf(dest))).toContain("sub/deep/c.txt");
  });

  it("E2: a read-only entries/ directory: store-failed, result returned", () => {
    const s = scratch();
    const entries = join(s.opts.cacheDir, "entries");
    mkdirSync(entries);
    chmodSync(entries, 0o555);
    try {
      const r = run(s, fakeBuild());
      expect(r.result).toEqual({ rows: 3 });
      expect(s.logs[0]).toMatch(/ store-failed /);
      expect(list(join(s.opts.cacheDir, "tmp"))).toEqual([]);
    } finally {
      chmodSync(entries, 0o755);
    }
  });

  it("E3: off builds every time and creates nothing in the cache directory", () => {
    const s = scratch();
    s.opts.cacheDir = join(tempDir(), "absent");
    s.opts.off = true;
    const build = fakeBuild();
    expect(run(s, build).hit).toBe(false);
    expect(run(s, build).hit).toBe(false);
    expect(build.calls).toHaveLength(2);
    expect(s.logs.map((l) => l.split(" ")[2])).toEqual(["off", "off"]);
    expect(existsSync(s.opts.cacheDir)).toBe(false);
  });

  it("E4: off with a stored entry builds and leaves the entry untouched", () => {
    const s = scratch();
    const build = fakeBuild();
    run(s, build);
    const entry = entryDir(s);
    const before = {
      tree: treeOf(entry),
      used: statSync(join(entry, "last-used")).mtimeMs,
    };
    s.opts.off = true;
    expect(run(s, build).result).toEqual({ rows: 3 });
    expect(build.calls).toHaveLength(2);
    expect(s.logs[1]).toMatch(/ off /);
    expect({
      tree: treeOf(entry),
      used: statSync(join(entry, "last-used")).mtimeMs,
    }).toEqual(before);
  });

  it("E6: the default log writes the line through console.log", () => {
    const s = scratch();
    const spy = vi.spyOn(console, "log").mockImplementation(() => undefined);
    try {
      const opts = { ...s.opts, log: optionsFromEnv({}, s.root).log };
      cachedFixtureWith(opts, s.spec, tempDir(), fakeBuild());
      expect(spy.mock.calls).toEqual([
        [`fixture-cache b miss ${keyOf(s).slice(0, 12)}`],
      ]);
    } finally {
      spy.mockRestore();
    }
  });

  it("E7: optionsFromEnv reads the directory, off, the cap and the env facts", () => {
    const root = "/r";
    const base = optionsFromEnv({}, root);
    expect(base.cacheDir).toBe(
      join(root, "node_modules/.cache/capdesk-test-fixtures"),
    );
    expect(
      optionsFromEnv({ CAPDESK_FIXTURE_CACHE_DIR: "" }, root).cacheDir,
    ).toBe(base.cacheDir);
    expect(
      optionsFromEnv({ CAPDESK_FIXTURE_CACHE_DIR: "/c" }, root).cacheDir,
    ).toBe("/c");
    expect(base.off).toBe(false);
    expect(optionsFromEnv({ CAPDESK_FIXTURE_CACHE: "off" }, root).off).toBe(
      true,
    );
    expect(optionsFromEnv({ CAPDESK_FIXTURE_CACHE: "OFF" }, root).off).toBe(
      false,
    );
    expect(optionsFromEnv({ CAPDESK_FIXTURE_CACHE: "0" }, root).off).toBe(
      false,
    );
    expect(base.capBytes).toBe(2147483648);
    expect(
      optionsFromEnv({ CAPDESK_FIXTURE_CACHE_MAX_MIB: "3" }, root).capBytes,
    ).toBe(3145728);
    for (const bad of ["0", "-1", "1.5", "abc"]) {
      expect(() =>
        optionsFromEnv({ CAPDESK_FIXTURE_CACHE_MAX_MIB: bad }, root),
      ).toThrow(/not a positive integer/);
    }
    expect(base.entryMaxBytes).toBe(1073741824);
    expect(base.facts.format).toBe(1);
    expect(base.facts.node).toEqual({
      version: process.version,
      platform: process.platform,
      arch: process.arch,
    });
    expect(base.facts.git).toMatch(/^git version /);
    expect(base.facts.env).toEqual({ TZ: null, LANG: null, LC_ALL: null });
    expect(
      optionsFromEnv({ TZ: "UTC", GIT_A: "1", HOME: "/h", LC_CTYPE: "C" }, root)
        .facts.env,
    ).toEqual({ TZ: "UTC", LANG: null, LC_ALL: null, GIT_A: "1" });
  });
});

describe("size bounds (criterion 7)", () => {
  it("S1: a build over the per-entry bound is returned and not stored", () => {
    const s = scratch({ entryMaxBytes: 4096 });
    const build = fakeBuild({ "big.bin": Buffer.alloc(5000, 7) });
    expect(run(s, build).result).toEqual({ rows: 3 });
    expect(list(join(s.opts.cacheDir, "entries"))).toEqual([]);
    run(s, build);
    expect(build.calls).toHaveLength(2);
    expect(s.logs.map((l) => l.split(" ")[2])).toEqual(["miss", "miss"]);
  });

  it("S2: over the cap, least recently used entries go until the total is at most 75%", () => {
    const s = scratch({ entryMaxBytes: 4096 });
    const build = fakeBuild({ "e.bin": Buffer.alloc(3000, 1) });
    const entries = join(s.opts.cacheDir, "entries");
    const keys: string[] = [];
    const store = (n: number): void => {
      s.spec = { builder: BUILDER, params: { n } };
      keys.push(keyOf(s));
      run(s, build);
    };
    const bytes = (): number =>
      readdirSync(entries, { recursive: true, withFileTypes: true })
        .filter((d) => d.isFile())
        .reduce((sum, d) => sum + statSync(join(d.parentPath, d.name)).size, 0);
    store(1);
    const one = bytes();
    // Every entry has the same size, so the cap holds three and not four.
    s.opts.capBytes = Math.floor(3.5 * one);
    store(2);
    store(3);
    expect(list(entries)).toHaveLength(3);
    const now = Date.now() / 1000;
    keys.forEach((k, i) => {
      utimesSync(
        join(entries, k, "last-used"),
        now - 300 + i * 100,
        now - 300 + i * 100,
      );
    });
    store(4);
    expect(list(entries)).toEqual([keys[2], keys[3]].sort());
    expect(bytes()).toBeLessThanOrEqual(0.75 * s.opts.capBytes);
    expect(list(join(s.opts.cacheDir, "trash"))).toEqual([]);
  });
});

// The determinism grep of ADR-0035 section 1.4: forms a builder source may not hold.
const NONDETERMINISTIC: readonly RegExp[] = [
  /\bDate\.now\b/,
  /\bnew\s+Date\s*\(\s*\)/,
  /\bMath\.random\b/,
  /\brandomUUID\b/,
  /\brandomBytes\b/,
  /\bperformance\.now\b/,
  /\bprocess\.env\b/,
];

/** The builder-contract violations of one source: the import rule, then the grep. */
function contractViolations(source: string): string[] {
  const found: string[] = [];
  try {
    builderImports(source);
  } catch (err) {
    found.push((err as Error).message);
  }
  for (const form of NONDETERMINISTIC)
    if (form.test(source)) found.push(String(form));
  return found;
}

/** The importers that are not heavy, or are T1-gated. */
function importerViolations(
  importers: readonly string[],
  heavy: readonly string[],
  gated: readonly string[],
): string[] {
  return importers.filter((f) => !heavy.includes(f) || gated.includes(f));
}

// ADR-0035 section 2.2: the 5 calibration files, which never use the cache.
const GATED = [
  "test/core/model/parse-work-calibration-p4b-2.test.ts",
  "test/core/model/parse-work-calibration-p4b.test.ts",
  "test/core/model/parse-work-calibration.test.ts",
  "test/core/model/parse-work-p4b-children.test.ts",
  "test/core/model/parse-work-p4b-qe.test.ts",
];

describe("the contract on the real tree (criterion 8)", () => {
  it("G1: every heavy builder passes the import rule and the determinism grep", () => {
    const dir = join(repo, "test/helpers/heavy-builders");
    const builders = list(dir).filter((f) => f.endsWith(".mjs"));
    for (const f of builders) {
      expect([
        f,
        contractViolations(readFileSync(join(dir, f), "utf8")),
      ]).toEqual([f, []]);
    }
  });

  it.each([
    'import x from "yaml";',
    'import x from "../../x.mjs";',
    'import x from "../../../dist/../src/x.js";',
    'export { x } from "./sub/x.mjs";',
    'const m = await import("node:fs");',
    "const t = Date.now();",
    "const d = new Date();",
    "const r = Math.random();",
    'import { randomUUID } from "node:crypto";',
    'import { randomBytes } from "node:crypto";',
    "const p = performance.now();",
    "const e = process.env.HOME;",
  ])("G1: a builder source is rejected: %s", (source) => {
    expect(contractViolations(source)).not.toEqual([]);
  });

  it("G1: allowed forms pass", () => {
    const source = [
      'import { writeFileSync } from "node:fs";',
      'import {\n  a,\n  b,\n} from "../../../dist/core/book/init.js";',
      'import "./side.mjs";',
      'export * from "./lib.mjs";',
      "const d = new Date(0);",
      "const url = import.meta.url;",
    ].join("\n");
    expect(contractViolations(source)).toEqual([]);
    expect(builderImports(source)).toEqual([
      "node:fs",
      "../../../dist/core/book/init.js",
      "./lib.mjs",
      "./side.mjs",
    ]);
  });

  it("G2: fixture-cache.ts starts no Node and carries no heap cap; its only child is git --version", () => {
    const source = readFileSync(
      join(repo, "test/helpers/fixture-cache.ts"),
      "utf8",
    );
    expect(source).not.toContain("process." + "execPath");
    // The review grep of ADR-0001 gf-arch75, built from parts.
    const cap = new RegExp(
      "max[-_]?(old[-_]?space|heap)" + "|space_size|heap_size|resourceLimits",
    );
    expect(source).not.toMatch(cap);
    const children = [
      ...source.matchAll(
        /\b(?:execFileSync|execFile|execSync|exec|spawnSync|spawn|fork)\s*\(/g,
      ),
    ].map((m) => source.slice(m.index, m.index + 34));
    expect(children).toEqual(['execFileSync("git", ["--version"],']);
  });

  it("G3: every importer of fixture-cache.ts is heavy and not T1-gated", () => {
    const importers = readdirSync(join(repo, "test"), {
      recursive: true,
      encoding: "utf8",
    })
      .map((f) => "test/" + f.split("\\").join("/"))
      .filter(
        (f) => /\.(?:ts|mts|mjs)$/.test(f) && !f.startsWith("test/fixtures/"),
      )
      .filter((f) => f !== "test/build/fixture-cache.test.ts")
      .filter((f) =>
        /["'][^"']*fixture-cache\.(?:js|ts)["']/.test(
          readFileSync(join(repo, f), "utf8"),
        ),
      )
      .sort();
    expect(importers).toEqual([]);
    const exported: unknown = (config as unknown as Record<string, unknown>)
      .T1_GATED_FILES;
    if (exported !== undefined) {
      expect([...(exported as string[])].sort()).toEqual(GATED);
    }
    expect(importerViolations(importers, HEAVY_TEST_FILES, GATED)).toEqual([]);
  });

  it("G3: a light importer and a gated importer are both violations", () => {
    expect(
      importerViolations(
        ["test/cli/light.test.ts", GATED[0] ?? "", "test/cli/run-heap.test.ts"],
        ["test/cli/run-heap.test.ts", GATED[0] ?? ""],
        GATED,
      ),
    ).toEqual(["test/cli/light.test.ts", GATED[0]]);
  });
});

// ---- CAP-153 QE gap tests (criterion 11). Appended by QE; no line above is edited.
// They live in this file because G3 allows no other light importer of the helper
// (ADR-0035 section 1.5). Names carry a qe or QE prefix.
// - Q1: cachedFixture itself reads process.env and the repository root.
// - Q2, Q3: the location, and the facts with GITHUB_ACTIONS and CI set.
// - Q4: more changes per key input, each alone, and changes that must not miss.
// - Q5: more damaged entries are rebuilt, never used.
// - Q6: unwritable cache layouts fall back without failing.
// - Q7: a second store with other bytes keeps the first entry.
// - Q8: leak scan edges. Q9: no calibration file names the helper.
// - Q10: LRU order and the size boundaries. Q11: modes and hardlinks on restore.
const QE_DIR = "test/helpers/heavy-builders";
const QE_LINE =
  /^fixture-cache [bc] (hit|miss|corrupt|store-failed|off) [0-9a-f]{12}$/;

interface QeScratch {
  root: string;
  opts: CacheOptions;
  spec: FixtureSpec;
  logs: string[];
}

function qeWrite(root: string, rel: string, bytes: string | Buffer): void {
  mkdirSync(dirname(join(root, rel)), { recursive: true });
  writeFileSync(join(root, rel), bytes);
}

/** A qeScratch root: dist/, package files, one dependency, a builder and its siblings. */
function qeScratch(over: Partial<CacheOptions> = {}): QeScratch {
  const root = tempDir();
  const files: Record<string, string> = {
    "dist/core/a.js": "export const a = 1;\n",
    "dist/deep/x/y.js": "export const y = 2;\n",
    "package.json": JSON.stringify({ dependencies: { dep: "^1.0.0" } }),
    "package-lock.json": JSON.stringify({ lockfileVersion: 3 }),
    "node_modules/dep/package.json": JSON.stringify({ version: "1.0.0" }),
    [BUILDER]:
      'import { writeFileSync } from "node:fs";\n' +
      'import { lib } from "./lib.mjs";\n' +
      'export { side } from "./side.mjs";\n' +
      'import "./bare.mjs";\n' +
      "writeFileSync(lib, String(lib));\n",
    [`${QE_DIR}/lib.mjs`]:
      'import { two } from "./lib2.mjs";\nexport const lib = two;\n',
    [`${QE_DIR}/lib2.mjs`]: "export const two = 2;\n",
    [`${QE_DIR}/side.mjs`]: "export const side = 3;\n",
    [`${QE_DIR}/bare.mjs`]: "export {};\n",
  };
  for (const [rel, text] of Object.entries(files)) qeWrite(root, rel, text);
  const logs: string[] = [];
  return {
    root,
    logs,
    spec: { builder: BUILDER, params: { rows: 3 } },
    opts: {
      root,
      cacheDir: tempDir(),
      off: false,
      capBytes: 1 << 30,
      entryMaxBytes: 1 << 30,
      facts: {
        format: 1,
        node: { version: "v26.0.0", platform: "linux", arch: "x64" },
        git: "git version 2.0.0",
        env: { TZ: "UTC", LANG: null, LC_ALL: null },
      },
      log: (line) => logs.push(line),
      ...over,
    },
  };
}

type QeContent = string | Buffer | ((out: string) => string);

interface QeBuild {
  (argv: readonly string[]): string;
  calls: number;
}

const QE_FILES: Record<string, QeContent> = {
  "a.txt": "alpha\n",
  "sub/b.bin": Buffer.from([0, 1, 2, 255]),
};

/** A counting build callback: writes `files` under `out`, then `also`, returns `result`. */
function qeBuild(
  files: Record<string, QeContent> = QE_FILES,
  result: Json = { rows: 3 },
  also?: (out: string) => void,
): QeBuild {
  const fn: QeBuild = Object.assign(
    (argv: readonly string[]): string => {
      fn.calls += 1;
      const { out } = JSON.parse(argv[1] ?? "") as { out: string };
      for (const [rel, c] of Object.entries(files))
        qeWrite(out, rel, typeof c === "function" ? c(out) : c);
      also?.(out);
      return JSON.stringify(result);
    },
    { calls: 0 },
  );
  return fn;
}

function qeRun(s: QeScratch, build: QeBuild, dest = tempDir()): FixtureResult {
  return cachedFixtureWith(s.opts, s.spec, dest, build);
}

const qeKey = (s: QeScratch): string => fixtureKey(s.opts, s.spec).key;
const qeEntry = (s: QeScratch): string =>
  join(s.opts.cacheDir, "entries", qeKey(s));
const qeList = (dir: string): string[] =>
  existsSync(dir) ? readdirSync(dir).sort() : [];

/** sha256 per file and "dir" per directory, by relative path. */
function qeTree(dir: string): Record<string, string> {
  const out: Record<string, string> = {};
  for (const d of readdirSync(dir, { recursive: true, withFileTypes: true })) {
    const abs = join(d.parentPath, d.name);
    out[path.relative(dir, abs)] = d.isDirectory()
      ? "dir"
      : createHash("sha256").update(readFileSync(abs)).digest("hex");
  }
  return Object.fromEntries(Object.entries(out).sort());
}

function qeFlip(file: string): void {
  const bytes = readFileSync(file);
  bytes[bytes.length - 1] = (bytes[bytes.length - 1] ?? 0) ^ 1;
  writeFileSync(file, bytes);
}

/** Every log line has the section 1.4 form, with these statuses in order. */
function qeExpectLog(s: QeScratch, statuses: string[]): void {
  for (const line of s.logs) expect(line).toMatch(QE_LINE);
  expect(s.logs.map((l) => l.split(" ")[2])).toEqual(statuses);
}

function qeEditManifest(
  e: string,
  edit: (m: Record<string, unknown>) => void,
): void {
  const file = join(e, "manifest.json");
  const m = JSON.parse(readFileSync(file, "utf8")) as Record<string, unknown>;
  edit(m);
  writeFileSync(file, JSON.stringify(m));
}

describe("QE: cachedFixture and the options (Q1 to Q3)", () => {
  it("Q1: cachedFixture reads process.env and the repository root", () => {
    expect(ROOT).toBe(path.resolve(repo));
    const cache = join(tempDir(), "cache");
    try {
      vi.stubEnv("CAPDESK_FIXTURE_CACHE_DIR", cache);
      vi.stubEnv("CAPDESK_FIXTURE_CACHE_MAX_MIB", "abc");
      expect(() =>
        cachedFixture({ builder: BUILDER, params: {} }, tempDir(), () => "{}"),
      ).toThrow(/CAPDESK_FIXTURE_CACHE_MAX_MIB="abc" is not a positive/);
      vi.stubEnv("CAPDESK_FIXTURE_CACHE_MAX_MIB", "");
      const absent = `${QE_DIR}/qe-cap153-absent.mjs`;
      let calls = 0;
      const build = (): string => {
        calls += 1;
        return "{}";
      };
      expect(() =>
        cachedFixture({ builder: absent, params: {} }, tempDir(), build),
      ).toThrow(join(path.resolve(repo), absent));
      expect(calls).toBe(0);
      expect(existsSync(cache)).toBe(false);
    } finally {
      vi.unstubAllEnvs();
    }
  });

  it("Q2: the default location is the root's node_modules/.cache, never HOME; a set directory wins", () => {
    const env = { HOME: "/home/someone", XDG_CACHE_HOME: "/x" };
    expect(optionsFromEnv(env, "/r").cacheDir).toBe(
      join("/r", "node_modules", ".cache", "capdesk-test-fixtures"),
    );
    const t1 = "/home/someone/.cache/capdesk-test-fixtures";
    expect(
      optionsFromEnv({ ...env, CAPDESK_FIXTURE_CACHE_DIR: t1 }, "/r").cacheDir,
    ).toBe(t1);
    const both = optionsFromEnv(
      { CAPDESK_FIXTURE_CACHE_DIR: "/c", CAPDESK_FIXTURE_CACHE: "off" },
      "/r",
    );
    expect([both.cacheDir, both.off]).toEqual(["/c", true]);
    expect(optionsFromEnv({ CAPDESK_FIXTURE_CACHE: " off" }, "/r").off).toBe(
      false,
    );
  });

  it("Q3: GITHUB_ACTIONS, CI and GITHUB_* are not facts and do not move the key", () => {
    const ci = {
      GITHUB_ACTIONS: "true",
      CI: "true",
      GITHUB_WORKSPACE: "/w",
      GITHUB_SHA: "abc",
      RUNNER_OS: "Linux",
      HOME: "/h",
    };
    expect(
      optionsFromEnv({ TZ: "UTC", GIT_DIR: "/g", ...ci }, "/r").facts.env,
    ).toEqual({ TZ: "UTC", LANG: null, LC_ALL: null, GIT_DIR: "/g" });
    const s = qeScratch();
    const plain = optionsFromEnv({ TZ: "UTC" }, s.root);
    const onCi = optionsFromEnv({ TZ: "UTC", ...ci }, s.root);
    expect(fixtureKey(onCi, s.spec).key).toBe(fixtureKey(plain, s.spec).key);
    expect([onCi.off, onCi.cacheDir]).toEqual([false, plain.cacheDir]);
  });

  it.each([
    ["TZ", { TZ: "UTC" }, { TZ: "Europe/Tallinn" }],
    ["LANG", {}, { LANG: "C.UTF-8" }],
    ["LC_ALL", { LC_ALL: "C" }, { LC_ALL: "en_US.UTF-8" }],
    [
      "a GIT_* value",
      { GIT_CONFIG_NOSYSTEM: "1" },
      { GIT_CONFIG_NOSYSTEM: "0" },
    ],
    ["a GIT_* variable removed", { GIT_CONFIG_GLOBAL: "/dev/null" }, {}],
    ["an empty GIT_* value", {}, { GIT_X: "" }],
  ])("Q3: through optionsFromEnv, %s changes the key", (_label, a, b) => {
    const s = qeScratch();
    expect(fixtureKey(optionsFromEnv(b, s.root), s.spec).key).not.toBe(
      fixtureKey(optionsFromEnv(a, s.root), s.spec).key,
    );
  });
});

type QeChange = readonly [label: string, apply: (s: QeScratch) => void];

// Changes beyond the guard's 14 rows, each alone, by key input (ADR-0035 section 1.3).
const QE_CHANGES: readonly QeChange[] = [
  [
    "builder: a byte of a sibling of a sibling",
    (s) => qeFlip(join(s.root, QE_DIR, "lib2.mjs")),
  ],
  [
    "builder: a byte of an export-from sibling",
    (s) => qeFlip(join(s.root, QE_DIR, "side.mjs")),
  ],
  [
    "builder: a byte of a bare-import sibling",
    (s) => qeFlip(join(s.root, QE_DIR, "bare.mjs")),
  ],
  [
    "builder: equal bytes under another builder name",
    (s) => {
      qeWrite(s.root, `${QE_DIR}/c.mjs`, readFileSync(join(s.root, BUILDER)));
      s.spec = { ...s.spec, builder: `${QE_DIR}/c.mjs` };
    },
  ],
  ["dist: a file deleted", (s) => rmSync(join(s.root, "dist/core/a.js"))],
  [
    "dist: a file renamed with equal bytes",
    (s) => {
      qeWrite(
        s.root,
        "dist/core/z.js",
        readFileSync(join(s.root, "dist/core/a.js")),
      );
      rmSync(join(s.root, "dist/core/a.js"));
    },
  ],
  [
    "dist: a byte of a deep file the builder does not import",
    (s) => qeFlip(join(s.root, "dist/deep/x/y.js")),
  ],
  [
    "dist: the whole dist/ removed",
    (s) => rmSync(join(s.root, "dist"), { recursive: true }),
  ],
  [
    "runtime: a dependency added and not installed",
    (s) =>
      qeWrite(
        s.root,
        "package.json",
        JSON.stringify({ dependencies: { dep: "^1.0.0", zz: "^1.0.0" } }),
      ),
  ],
  [
    "runtime: the dependency uninstalled",
    (s) => rmSync(join(s.root, "node_modules/dep"), { recursive: true }),
  ],
  [
    "params: a nested value",
    (s) => (s.spec = { ...s.spec, params: { rows: 3, o: { a: [1, 2] } } }),
  ],
  [
    "params: a key added with null",
    (s) => (s.spec = { ...s.spec, params: { rows: 3, extra: null } }),
  ],
  [
    "params: the number 3 to the string 3",
    (s) => (s.spec = { ...s.spec, params: { rows: "3" } }),
  ],
];

describe("QE: more key changes miss, each alone (Q4)", () => {
  it.each(QE_CHANGES)("Q4: %s misses and builds once", (_label, apply) => {
    const s = qeScratch();
    const build = qeBuild();
    qeRun(s, build);
    const before = qeKey(s);
    apply(s);
    expect(qeKey(s)).not.toBe(before);
    expect(qeRun(s, build).hit).toBe(false);
    expect(build.calls).toBe(2);
    qeExpectLog(s, ["miss", "miss"]);
  });

  it("Q4: array order in params moves the key; unrelated root files do not", () => {
    const s = qeScratch();
    s.spec = { builder: BUILDER, params: { a: [1, 2] } };
    const k1 = qeKey(s);
    qeWrite(s.root, "README.md", "x");
    qeWrite(s.root, "node_modules/other/package.json", '{"version":"9"}');
    qeWrite(s.root, "src/x.ts", "export {};\n");
    expect(qeKey(s)).toBe(k1);
    s.spec = { builder: BUILDER, params: { a: [2, 1] } };
    expect(qeKey(s)).not.toBe(k1);
  });

  it("Q4: a sparse array param throws before any build", () => {
    const s = qeScratch();
    const sparse: unknown[] = [1];
    sparse[2] = 2;
    s.spec = { builder: BUILDER, params: { a: sparse as Json } };
    const build = qeBuild();
    expect(() => qeRun(s, build)).toThrow(/fixture-cache: params/);
    expect(build.calls).toBe(0);
  });
});

describe("QE: a damaged entry is rebuilt, never used (Q5)", () => {
  it.each([
    [
      "a file replaced by a symlink to equal bytes",
      (e: string) => {
        const f = join(e, "files/a.txt");
        const keep = join(dirname(dirname(e)), "keep.txt");
        writeFileSync(keep, readFileSync(f));
        rmSync(f);
        symlinkSync(keep, f);
      },
    ],
    [
      "a manifest with only format and key",
      (e: string) =>
        qeEditManifest(e, (m) => {
          for (const k of Object.keys(m))
            if (k !== "format" && k !== "key") Reflect.deleteProperty(m, k);
        }),
    ],
    [
      "a manifest size that differs",
      (e: string) =>
        qeEditManifest(e, (m) => {
          const f = (m.files as { size: number }[])[0];
          if (f) f.size += 1;
        }),
    ],
    [
      "a manifest hash that differs",
      (e: string) =>
        qeEditManifest(e, (m) => {
          const f = (m.files as { sha256: string }[])[0];
          if (f) f.sha256 = "0".repeat(64);
        }),
    ],
    [
      "an extra empty directory",
      (e: string) => mkdirSync(join(e, "files/new-dir")),
    ],
    [
      "a missing directory",
      (e: string) => {
        rmSync(join(e, "files/sub"), { recursive: true });
      },
    ],
    ["a missing last-used", (e: string) => rmSync(join(e, "last-used"))],
    [
      "an empty manifest",
      (e: string) => writeFileSync(join(e, "manifest.json"), ""),
    ],
    [
      "a JSON null manifest",
      (e: string) => writeFileSync(join(e, "manifest.json"), "null"),
    ],
    [
      "the files/ directory removed",
      (e: string) => rmSync(join(e, "files"), { recursive: true }),
    ],
    [
      "the entry replaced by a regular file",
      (e: string) => {
        rmSync(e, { recursive: true });
        writeFileSync(e, "not a directory");
      },
    ],
  ])(
    "Q5: %s: corrupt, rebuilt, trashed, and the next call hits",
    (_label, damage) => {
      const s = qeScratch();
      const build = qeBuild();
      const d1 = tempDir();
      qeRun(s, build, d1);
      damage(qeEntry(s));
      const d2 = tempDir();
      expect(qeRun(s, build, d2)).toEqual({ result: { rows: 3 }, hit: false });
      expect(build.calls).toBe(2);
      expect(qeTree(d2)).toEqual(qeTree(d1));
      expect(qeList(join(s.opts.cacheDir, "trash"))).toHaveLength(1);
      expect(qeRun(s, build).hit).toBe(true);
      expect(build.calls).toBe(2);
      qeExpectLog(s, ["miss", "corrupt", "hit"]);
    },
  );

  it("Q5: an unreadable file in the entry (a copy error) is corrupt, not a failure", () => {
    const s = qeScratch();
    const build = qeBuild();
    qeRun(s, build);
    chmodSync(join(qeEntry(s), "files/a.txt"), 0o000);
    const d = tempDir();
    expect(qeRun(s, build, d).hit).toBe(false);
    expect(readFileSync(join(d, "a.txt"), "utf8")).toBe("alpha\n");
    qeExpectLog(s, ["miss", "corrupt"]);
  });

  it("Q5: a complete copy left under tmp/ is never read as an entry", () => {
    const s = qeScratch();
    const build = qeBuild();
    qeRun(s, build);
    const tmp = join(s.opts.cacheDir, "tmp", `${qeKey(s)}.1.qe`);
    cpSync(qeEntry(s), tmp, { recursive: true });
    rmSync(qeEntry(s), { recursive: true });
    expect(qeRun(s, build).hit).toBe(false);
    expect(build.calls).toBe(2);
    qeExpectLog(s, ["miss", "miss"]);
  });

  it("Q5: an entry stored under another key's directory is corrupt, not a hit", () => {
    const s = qeScratch();
    const build = qeBuild();
    qeRun(s, build);
    const other = qeEntry(s);
    s.spec = { builder: BUILDER, params: { rows: 4 } };
    cpSync(other, qeEntry(s), { recursive: true });
    expect(qeRun(s, build).hit).toBe(false);
    qeExpectLog(s, ["miss", "corrupt"]);
  });
});

describe("QE: an unwritable cache falls back (Q6)", () => {
  it("Q6: a valid entry in a fully read-only cache is a hit", () => {
    const s = qeScratch();
    const build = qeBuild();
    const d1 = tempDir();
    qeRun(s, build, d1);
    const entries = join(s.opts.cacheDir, "entries");
    const ro = [qeEntry(s), entries, s.opts.cacheDir];
    for (const p of ro) chmodSync(p, 0o555);
    try {
      const d2 = tempDir();
      expect(qeRun(s, build, d2)).toEqual({ result: { rows: 3 }, hit: true });
      expect(qeTree(d2)).toEqual(qeTree(d1));
    } finally {
      for (const p of [...ro].reverse()) chmodSync(p, 0o755);
    }
    qeExpectLog(s, ["miss", "hit"]);
  });

  it.each([
    [
      "a read-only cache root with no entries yet",
      (c: string) => chmodSync(c, 0o555),
      (c: string) => chmodSync(c, 0o755),
    ],
    [
      "a read-only tmp/",
      (c: string) => {
        mkdirSync(join(c, "tmp"));
        chmodSync(join(c, "tmp"), 0o555);
      },
      (c: string) => chmodSync(join(c, "tmp"), 0o755),
    ],
    [
      "tmp/ is a regular file",
      (c: string) => writeFileSync(join(c, "tmp"), "x"),
      () => undefined,
    ],
    [
      "entries/ is a regular file",
      (c: string) => writeFileSync(join(c, "entries"), "x"),
      () => undefined,
    ],
  ])("Q6: %s: store-failed, built result returned", (_l, setup, undo) => {
    const s = qeScratch();
    setup(s.opts.cacheDir);
    try {
      const d = tempDir();
      expect(qeRun(s, qeBuild(), d)).toEqual({
        result: { rows: 3 },
        hit: false,
      });
      expect(readFileSync(join(d, "a.txt"), "utf8")).toBe("alpha\n");
    } finally {
      undo(s.opts.cacheDir);
    }
    qeExpectLog(s, ["store-failed"]);
  });

  it("Q6: trash/ as a regular file does not stop a store or a hit", () => {
    const s = qeScratch();
    writeFileSync(join(s.opts.cacheDir, "trash"), "x");
    const build = qeBuild();
    qeRun(s, build);
    expect(qeRun(s, build).hit).toBe(true);
    qeExpectLog(s, ["miss", "hit"]);
  });
});

describe("QE: concurrent stores (Q7)", () => {
  it("Q7: a second store with other bytes keeps the first entry; each caller keeps its own tree", () => {
    const s = qeScratch();
    const inner = qeBuild({ "a.txt": "inner\n" }, { who: "inner" });
    const innerDest = tempDir();
    const outer = qeBuild({ "a.txt": "outer\n" }, { who: "outer" }, () => {
      cachedFixtureWith(s.opts, s.spec, innerDest, inner);
    });
    const outerDest = tempDir();
    expect(qeRun(s, outer, outerDest).result).toEqual({ who: "outer" });
    expect(readFileSync(join(outerDest, "a.txt"), "utf8")).toBe("outer\n");
    expect(qeList(join(s.opts.cacheDir, "entries"))).toEqual([qeKey(s)]);
    expect(qeList(join(s.opts.cacheDir, "tmp"))).toEqual([]);
    const d = tempDir();
    expect(qeRun(s, outer, d)).toEqual({ result: { who: "inner" }, hit: true });
    expect(readFileSync(join(d, "a.txt"), "utf8")).toBe("inner\n");
    qeExpectLog(s, ["miss", "miss", "hit"]);
  });

  it("Q7: an entry removed by another process (an eviction) is a plain miss, then a hit", () => {
    const s = qeScratch();
    const build = qeBuild();
    qeRun(s, build);
    rmSync(qeEntry(s), { recursive: true });
    expect(qeRun(s, build).hit).toBe(false);
    expect(qeRun(s, build).hit).toBe(true);
    qeExpectLog(s, ["miss", "miss", "hit"]);
  });
});

describe("QE: the leak scan (Q8)", () => {
  it.each([
    ["a deep file", { "sub/deep/x/leak.txt": (out: string) => `p=${out}` }],
    [
      "a binary file",
      {
        "bin.dat": (out: string) =>
          Buffer.concat([Buffer.from([0, 255]), Buffer.from(out)]).toString(
            "latin1",
          ),
      },
    ],
    [
      ".git/config",
      { "repo/.git/config": (out: string) => `[x]\n\tp = ${out}\n` },
    ],
    [".git/index.lock", { "repo/.git/index.lock": (out: string) => out }],
    [
      "git/objects without the dot",
      { "repo/git/objects/ab/cd": (out: string) => out },
    ],
    [
      "a file named objects in .git",
      { "repo/.git/objects-list": (out: string) => out },
    ],
  ])(
    "Q8: the destination path in %s throws and stores nothing",
    (_l, files) => {
      const s = qeScratch();
      const build = qeBuild({ ...FILES, ...files });
      expect(() => qeRun(s, build)).toThrow(/holds the destination path/);
      expect(qeList(join(s.opts.cacheDir, "entries"))).toEqual([]);
      expect(qeList(join(s.opts.cacheDir, "tmp"))).toEqual([]);
      expect(s.logs).toEqual([]);
    },
  );

  it("Q8: a dest given with a trailing slash or as a relative path is still scanned", () => {
    const s = qeScratch();
    const real = tempDir();
    const leak = qeBuild({ "x.txt": (out: string) => out });
    expect(() => qeRun(s, leak, `${real}/`)).toThrow(/destination path/);
    const rel = path.relative(process.cwd(), tempDir());
    expect(() =>
      qeRun(s, qeBuild({ "x.txt": (out: string) => out }), rel),
    ).toThrow(/destination path/);
    expect(qeList(join(s.opts.cacheDir, "entries"))).toEqual([]);
  });

  it("Q8: a leak after a corrupt entry throws and leaves no entry", () => {
    const s = qeScratch();
    qeRun(s, qeBuild());
    qeFlip(join(qeEntry(s), "files/a.txt"));
    expect(() => qeRun(s, qeBuild({ "x.txt": (out: string) => out }))).toThrow(
      /destination path/,
    );
    expect(qeList(join(s.opts.cacheDir, "entries"))).toEqual([]);
    qeExpectLog(s, ["miss"]);
  });

  it("Q8: the realpath of dest in the result throws", () => {
    const s = qeScratch();
    const real = tempDir();
    const alias = join(tempDir(), "alias");
    symlinkSync(real, alias);
    const build = qeBuild(QE_FILES, { at: real });
    expect(() => qeRun(s, build, alias)).toThrow(
      /result holds the destination/,
    );
    expect(qeList(join(s.opts.cacheDir, "entries"))).toEqual([]);
  });
});

describe("QE: calibration files never use the cache (Q9)", () => {
  it("Q9: every calibration file exists, is heavy, and holds no fixture-cache text in any form", () => {
    for (const f of GATED) {
      expect(HEAVY_TEST_FILES as readonly string[]).toContain(f);
      const src = readFileSync(join(repo, f), "utf8");
      expect([
        f,
        /fixture-cache|cachedFixture|heavy-builders/.test(src),
      ]).toEqual([f, false]);
    }
  });

  it("Q9: outside the helper and its guards, no file under test/ names the helper in any quote form", () => {
    const own = new Set([
      "test/helpers/fixture-cache.ts",
      "test/build/fixture-cache.test.ts",
    ]);
    const named = readdirSync(join(repo, "test"), {
      recursive: true,
      encoding: "utf8",
    })
      .map((f) => "test/" + f.split("\\").join("/"))
      .filter((f) => /\.(?:[cm]?[jt]s)$/.test(f) && !own.has(f))
      .filter((f) => !f.startsWith("test/fixtures/"))
      .filter((f) =>
        /fixture-cache(?:\.[cm]?[jt]s)?["'`]/.test(
          readFileSync(join(repo, f), "utf8"),
        ),
      );
    expect(
      named.filter(
        (f) =>
          !(HEAVY_TEST_FILES as readonly string[]).includes(f) ||
          GATED.includes(f),
      ),
    ).toEqual([]);
  });
});

describe("QE: size, LRU and restore modes (Q10, Q11)", () => {
  it("Q10: a hit refreshes last-used, so eviction drops the least recently used, not the oldest stored", () => {
    const s = qeScratch({ entryMaxBytes: 1 << 20 });
    const build = qeBuild({ "e.bin": Buffer.alloc(3000, 1) });
    const entries = join(s.opts.cacheDir, "entries");
    const keys: string[] = [];
    const store = (n: number): void => {
      s.spec = { builder: BUILDER, params: { n } };
      keys.push(qeKey(s));
      qeRun(s, build);
    };
    store(1);
    const one = readdirSync(join(entries, keys[0] ?? ""), {
      recursive: true,
      withFileTypes: true,
    })
      .filter((d) => d.isFile())
      .reduce((sum, d) => sum + statSync(join(d.parentPath, d.name)).size, 0);
    s.opts.capBytes = Math.floor(3.5 * one);
    store(2);
    store(3);
    const now = Date.now() / 1000;
    keys.forEach((k, i) => {
      utimesSync(
        join(entries, k, "last-used"),
        now - 300 + i * 10,
        now - 300 + i * 10,
      );
    });
    // A hit on the oldest stored entry makes it the most recently used.
    s.spec = { builder: BUILDER, params: { n: 1 } };
    expect(qeRun(s, build).hit).toBe(true);
    expect(
      statSync(join(entries, keys[0] ?? "", "last-used")).mtimeMs,
    ).toBeGreaterThan((now - 100) * 1000);
    store(4);
    expect(qeList(entries)).toEqual([keys[0], keys[3]].sort());
  });

  it("Q10: an entry exactly at the per-entry bound is stored; one byte over is not", () => {
    const s = qeScratch({ entryMaxBytes: 4096 });
    qeRun(s, qeBuild({ "e.bin": Buffer.alloc(4096, 1) }));
    expect(qeList(join(s.opts.cacheDir, "entries"))).toHaveLength(1);
    s.spec = { builder: BUILDER, params: { n: 2 } };
    qeRun(s, qeBuild({ "e.bin": Buffer.alloc(4097, 1) }));
    expect(qeList(join(s.opts.cacheDir, "entries"))).toHaveLength(1);
    qeExpectLog(s, ["miss", "miss"]);
  });

  it("Q10: a total exactly at the cap evicts nothing", () => {
    const s = qeScratch();
    const build = qeBuild({ "e.bin": Buffer.alloc(3000, 1) });
    qeRun(s, build);
    const entries = join(s.opts.cacheDir, "entries");
    const one = readdirSync(entries, { recursive: true, withFileTypes: true })
      .filter((d) => d.isFile())
      .reduce((sum, d) => sum + statSync(join(d.parentPath, d.name)).size, 0);
    s.opts.capBytes = 2 * one;
    s.spec = { builder: BUILDER, params: { rows: 4 } };
    qeRun(s, build);
    expect(qeList(entries)).toHaveLength(2);
  });

  it("Q11: file modes are restored, and a hardlinked build output restores as two plain files", () => {
    const s = qeScratch();
    const build = qeBuild(QE_FILES, { rows: 3 }, (out) => {
      writeFileSync(join(out, "run.sh"), "#!/bin/sh\n");
      chmodSync(join(out, "run.sh"), 0o755);
      writeFileSync(join(out, "secret"), "s");
      chmodSync(join(out, "secret"), 0o600);
      linkSync(join(out, "a.txt"), join(out, "a-link.txt"));
    });
    qeRun(s, build);
    const d = tempDir();
    expect(qeRun(s, build, d).hit).toBe(true);
    expect(statSync(join(d, "run.sh")).mode & 0o777).toBe(0o755);
    expect(statSync(join(d, "secret")).mode & 0o777).toBe(0o600);
    for (const f of ["a.txt", "a-link.txt"])
      expect(statSync(join(d, f)).nlink).toBe(1);
    expect(readFileSync(join(d, "a-link.txt"), "utf8")).toBe("alpha\n");
  });

  it("Q11: a stored file whose mode drifted is restored with the manifest's mode", () => {
    const s = qeScratch();
    const build = qeBuild(QE_FILES, { rows: 3 }, (out) => {
      writeFileSync(join(out, "run.sh"), "#!/bin/sh\n");
      chmodSync(join(out, "run.sh"), 0o755);
    });
    qeRun(s, build);
    chmodSync(join(qeEntry(s), "files/run.sh"), 0o600);
    const d = tempDir();
    expect(qeRun(s, build, d).hit).toBe(true);
    expect(statSync(join(d, "run.sh")).mode & 0o777).toBe(0o755);
  });

  it("Q11: a restored read-only directory keeps its mode", () => {
    const s = qeScratch();
    const build = qeBuild(QE_FILES, { rows: 3 }, (out) => {
      chmodSync(join(out, "sub"), 0o555);
    });
    const d1 = tempDir();
    qeRun(s, build, d1);
    const d2 = tempDir();
    try {
      expect(qeRun(s, build, d2).hit).toBe(true);
      expect(statSync(join(d2, "sub")).mode & 0o777).toBe(0o555);
    } finally {
      chmodSync(join(d1, "sub"), 0o755);
      if (existsSync(join(d2, "sub"))) chmodSync(join(d2, "sub"), 0o755);
    }
  });
});

// ---- CAP-153 fix (QE F1 and F2, verdict note affa83b4). Appended; no line above is edited.

const FIX_B = "test/helpers/heavy-builders/b.mjs";

function fixSetup(builderSrc: string) {
  const root = tempDir();
  const files: Record<string, string> = {
    "dist/a.js": "x",
    "package.json": "{}",
    "package-lock.json": "{}",
    [FIX_B]: builderSrc,
    "test/helpers/heavy-builders/lib.mjs": "export const lib = 1;\n",
  };
  for (const [r, t] of Object.entries(files)) {
    mkdirSync(dirname(join(root, r)), { recursive: true });
    writeFileSync(join(root, r), t);
  }
  const logs: string[] = [];
  const opts: CacheOptions = {
    root,
    cacheDir: tempDir(),
    off: false,
    capBytes: 1 << 30,
    entryMaxBytes: 1 << 30,
    facts: {
      format: 1,
      node: { version: "v", platform: "p", arch: "a" },
      git: "g",
      env: {},
    },
    log: (l) => logs.push(l),
  };
  const spec: FixtureSpec = { builder: FIX_B, params: { n: 1 } };
  let builds = 0;
  const build = (argv: readonly string[]): string => {
    builds++;
    const { out } = JSON.parse(argv[1] ?? "") as { out: string };
    writeFileSync(join(out, "f.txt"), "hello");
    return JSON.stringify({ v: 5 });
  };
  return { root, opts, spec, logs, build, builds: () => builds };
}

describe("fix F1: a damaged entry in an unwritable cache falls back to building (criterion 6)", () => {
  it.each([
    ["entries/ read-only", ["entries"]],
    ["the cache root and entries/ read-only", ["", "entries"]],
  ])(
    "F1: a deleted manifest with %s builds, returns the result, and does not throw",
    (_label, readOnly) => {
      const s = fixSetup('import { lib } from "./lib.mjs";\n');
      cachedFixtureWith(s.opts, s.spec, tempDir(), s.build);
      const key = fixtureKey(s.opts, s.spec).key;
      rmSync(join(s.opts.cacheDir, "entries", key, "manifest.json"));
      const dirs = readOnly.map((d) => join(s.opts.cacheDir, d));
      for (const d of dirs) chmodSync(d, 0o555);
      try {
        const dest = tempDir();
        let got: FixtureResult | undefined;
        expect(() => {
          got = cachedFixtureWith(s.opts, s.spec, dest, s.build);
        }).not.toThrow();
        expect(got).toEqual({ result: { v: 5 }, hit: false });
        expect(readdirSync(dest)).toEqual(["f.txt"]);
        expect(readFileSync(join(dest, "f.txt"), "utf8")).toBe("hello");
        expect(s.builds()).toBe(2);
        expect(s.logs.at(-1)).toMatch(/^fixture-cache b corrupt [0-9a-f]{12}$/);
        // The damaged entry is never handed out: the next call rebuilds again.
        expect(cachedFixtureWith(s.opts, s.spec, tempDir(), s.build).hit).toBe(
          false,
        );
        expect(s.builds()).toBe(3);
      } finally {
        for (const d of dirs) chmodSync(d, 0o755);
      }
    },
  );

  it("F1: a restore copy error in a read-only cache builds and does not throw", () => {
    const s = fixSetup('import { lib } from "./lib.mjs";\n');
    cachedFixtureWith(s.opts, s.spec, tempDir(), s.build);
    const key = fixtureKey(s.opts, s.spec).key;
    const stored = join(s.opts.cacheDir, "entries", key, "files", "f.txt");
    const dirs = ["", "entries"].map((d) => join(s.opts.cacheDir, d));
    chmodSync(stored, 0o000);
    for (const d of dirs) chmodSync(d, 0o555);
    try {
      const dest = tempDir();
      expect(cachedFixtureWith(s.opts, s.spec, dest, s.build)).toEqual({
        result: { v: 5 },
        hit: false,
      });
      expect(readFileSync(join(dest, "f.txt"), "utf8")).toBe("hello");
      expect(s.logs.at(-1)).toMatch(/^fixture-cache b corrupt /);
    } finally {
      for (const d of dirs) chmodSync(d, 0o755);
      if (existsSync(stored)) chmodSync(stored, 0o644);
    }
  });
});

describe("fix F2: the import scanner fails closed (ADR-0035 sections 1.3 and 1.4)", () => {
  it.each([
    ["compact import", 'import{lib}from"./lib.mjs";\n'],
    ["compact export star", 'export*from"./lib.mjs";\n'],
    [
      "an apostrophe in a comment inside the braces",
      'import {\n  lib, // don\'t\n} from "./lib.mjs";\n',
    ],
  ])("F2: a sibling change under %s misses", (_l, src) => {
    const s = fixSetup(src);
    cachedFixtureWith(s.opts, s.spec, tempDir(), s.build);
    writeFileSync(
      join(s.root, "test/helpers/heavy-builders/lib.mjs"),
      "export const lib = 2;\n",
    );
    expect(cachedFixtureWith(s.opts, s.spec, tempDir(), s.build).hit).toBe(
      false,
    );
  });

  it.each([
    'import{parse}from"yaml";',
    'const m = import /* c */ ("node:fs");',
    'import { createRequire } from "node:module";\nconst r = createRequire(import.meta.url);\nr("yaml");',
    'import { createRequire as cr } from "node:module";\ncr("/x")("yaml");',
    'const m = process.getBuiltinModule("node:module");',
    'const y = require("yaml");',
    'import /* c */ x from "./lib.mjs";',
    "import x from `./lib.mjs`;",
    'export { a, /* c */ b } from "yaml";',
    "export { a } from `./lib.mjs`;",
    'import "yaml" with { type: "json" };\nimport y from"yaml";',
  ])("F2: a forbidden or unrecognised import is refused: %s", (src) => {
    expect(() => builderImports(src)).toThrow(/fixture-cache/);
    expect(contractViolations(src)).not.toEqual([]);
  });

  it("F2: recognised compact and commented forms give their specifiers", () => {
    expect(
      builderImports(
        [
          'import{a}from"./a.mjs";',
          "import*as ns from'./b.mjs';",
          'import d,{e}from"./c.mjs";',
          'export*from"./d.mjs";',
          'export * as n from "./e.mjs";',
          'export{f}from"./f.mjs";',
          'import {\n  g, // don\'t "quote"\n  /* h, */ i,\n} from "./g.mjs";',
          'import"./h.mjs";',
          "export { local };",
          "export {};",
          "const u = import.meta.url;",
        ].join("\n"),
      ),
    ).toEqual([
      "./a.mjs",
      "./b.mjs",
      "./c.mjs",
      "./d.mjs",
      "./e.mjs",
      "./f.mjs",
      "./g.mjs",
      "./h.mjs",
    ]);
  });
});

// ---- CAP-153 fix 2 (QE F2 again, verdict note ab3affb1). Appended; no line above is
// edited. The forms are the six stale hits of that note, then every form QE probed.

const W_FORMS: readonly (readonly [string, "miss" | "refused", string])[] = [
  ["W1", "refused", 'export /* c */ { lib } from "./lib.mjs";\n'],
  ["W2", "refused", 'export /* c */ * from "./lib.mjs";\n'],
  ["W3", "miss", 'export { lib } /* c */ from "./lib.mjs";\n'],
  ["W4", "miss", 'export { lib } // c\nfrom "./lib.mjs";\n'],
  [
    "W5",
    "miss",
    'const q = 1;\nexport { q /* c */ };\nimport { lib } from "./lib.mjs";\nimport { b /* c */ } from "./other.mjs";\n',
  ],
  [
    "W6",
    "miss",
    'import { lib /* c */ } from /* c */ "./lib.mjs";\nimport { b /* c */ } from "./other.mjs";\n',
  ],
];

describe("fix 2 F2: no import form is dropped silently (ADR-0035 section 1.3)", () => {
  it.each(W_FORMS)(
    "F2 %s: a sibling change is never a stale hit (%s)",
    (_l, expected, src) => {
      const s = fixSetup(src);
      const dir = join(s.root, "test/helpers/heavy-builders");
      writeFileSync(join(dir, "other.mjs"), "export const b = 1;\n");
      const call = (): string => {
        try {
          const { hit } = cachedFixtureWith(s.opts, s.spec, tempDir(), s.build);
          return hit ? "hit" : "miss";
        } catch (err) {
          expect((err as Error).message).toMatch(/^fixture-cache: a builder /);
          return "refused";
        }
      };
      const first = call();
      writeFileSync(join(dir, "lib.mjs"), "export const lib = 2;\n");
      expect([first, call()]).toEqual([expected, expected]);
      expect(s.builds()).toBe(expected === "refused" ? 0 : 2);
    },
  );

  it.each(W_FORMS)('F2 %s: the form with "yaml" is refused', (_l, _e, src) => {
    const yaml = src.replace("./lib.mjs", "yaml");
    expect(() => builderImports(yaml)).toThrow(/^fixture-cache: a builder /);
    expect(contractViolations(yaml)).not.toEqual([]);
  });

  it.each([
    // The 28 forms of note ab3affb1.
    'export /* c */ { a } from "yaml";',
    'export // c\n{ a } from "yaml";',
    'export /* c */ * from "yaml";',
    'export { a } /* c */ from "yaml";',
    'export { a } // c\nfrom "yaml";',
    'export { a } from /* c */ "yaml";',
    'export * /* c */ from "yaml";',
    'export * as /* c */ n from "yaml";',
    'export * as "s t" from "yaml";',
    'export { "s t" as b } from "yaml";',
    'import { a } /* c */ from "yaml";',
    'import a /* c */ from "yaml";',
    'import /* c */ "yaml";',
    'import defer * as n from "yaml";',
    'const x = import.defer("yaml");',
    'const x = import /* c */ . defer("yaml");',
    'const x = import\n("yaml");',
    'const x = import // c\n("yaml");',
    'import \u00e9 from "yaml";',
    'import\u00a0{a}\u00a0from "yaml";',
    'import {\r\n  a, // c\r\n} from "yaml";\r\n',
    'export // c\u2028{ a } from "yaml";',
    'process.getBuiltinModule("module")',
    'import { createRequire as c } from "module";',
    'import { a /* the a */ } from /* why */ "yaml";\nimport { b /* the b */ } from "./lib.mjs";\n',
    'const q = 1;\nexport { q /* kept */ };\nimport { z } from "yaml";\nimport { b /* the b */ } from "./lib.mjs";\n',
    'const q = 1, r = 2;\nexport { q /* kept */ } from /* x */ "yaml";\nexport { r /* also */ };\n',
    'const q = 1;\nexport { q };\nimport { z } from "yaml";\nimport { b } from "./lib.mjs";\n',
    // More forms: escapes, newer or invalid syntax, and code the text can hide.
    'import { createRequire as c } from "node:modul\\x65";',
    'import y from "y\\u0061ml";',
    'process.getBuiltinM\\u006fdule("module");',
    'process["getBuiltinM\\x6fdule"]("module");',
    'const x = import.defer("./lib.mjs");',
    'import source x from "./lib.mjs";',
    'import x = require("./lib.mjs");',
    'import { a } from "./lib.mjs"; const = 1;',
    'const t = `${"`"}`; export { q /* ` */ } from "yaml"; // `',
    'const r = /["\'`/*]/; import { z } from "yaml"; // */',
  ])("F2: a form is refused, never dropped: %j", (src) => {
    expect(() => builderImports(src)).toThrow(/^fixture-cache: a builder /);
  });

  it("F2: import text in a string, a template or a comment is not an import", () => {
    expect(
      builderImports(
        [
          '// import a from "yaml";',
          "const s = 'export { a } from \"yaml\";';",
          'const t = `import b from "yaml"; ${s}`;',
          'import { lib } from "./lib.mjs"; // from "yaml"',
          "export { t };",
        ].join("\n"),
      ),
    ).toEqual(["./lib.mjs"]);
  });
});

// ---- CAP-153 fix 2 (review remark 3, note 3ea0ea2a). Appended; no line above is edited.

describe("fix 2: a fixture that holds its checkout's path is not stored", () => {
  it.each(["a stored file", "the result"])(
    "leak: the checkout path (or its realpath) in %s throws and stores nothing",
    (where) => {
      const s = fixSetup('import { lib } from "./lib.mjs";\n');
      const alias = join(tempDir(), "checkout");
      symlinkSync(s.root, alias);
      for (const held of [alias, realpathSync(alias)]) {
        const inFile = where === "a stored file";
        const build = (argv: readonly string[]): string => {
          const { out } = JSON.parse(argv[1] ?? "") as { out: string };
          writeFileSync(join(out, "f.txt"), inFile ? `at ${held}/dist\n` : "x");
          return JSON.stringify({ at: inFile ? "" : `${held}/dist` });
        };
        expect(() =>
          cachedFixtureWith(
            { ...s.opts, root: alias },
            s.spec,
            tempDir(),
            build,
          ),
        ).toThrow(/^fixture-cache: .* holds the checkout path$/);
      }
      expect(existsSync(join(s.opts.cacheDir, "entries"))).toBe(false);
    },
  );
});

// ---- CAP-153 fix 3 (QE note b7cd6fe8, gaps 1 to 3). Appended; no line above is edited.

describe("fix 3: disguised specifiers, eval and Function are refused", () => {
  it.each([
    "../../../dist/%2e%2e/src/x.js",
    "../../../dist/.%2E/src/x.js",
    "../../../dist/a%2ejs",
    "../../../dist/..\\\\src/x.js",
    "../../../dist/.\\t./src/x.js",
    "../../../dist/../src/x.js?/../../dist/a.js",
    "../../../dist/../src/x.js#/../../dist/a.js",
    "./l%69b.mjs",
  ])("fix 3: the specifier %s is refused", (spec) => {
    expect(() => builderImports(`import "${spec}";`)).toThrow(
      /^fixture-cache: a builder may not import /,
    );
  });

  it.each([
    "eval('import/**/(\"./lib.mjs\")');",
    "(0, eval)('import\\x28\"./lib.mjs\")');",
    "globalThis.eval('imp' + 'ort(\"./lib.mjs\")');",
    "\\u0065val('1');",
    "const f = new Function('return import/**/(\"./lib.mjs\")');",
    "const F = Function;",
  ])("fix 3: a builder that uses eval or Function is refused: %s", (src) => {
    expect(() => builderImports(src)).toThrow(
      /^fixture-cache: a builder may not use (?:eval|Function)$/,
    );
  });

  it("fix 3: eval and Function in a comment, a string or a longer name pass", () => {
    expect(
      builderImports(
        [
          "// eval and Function",
          "/** @type {Function} eval */",
          "const s = 'eval(1); new Function()';",
          "const evaluate = (isFunction) => `${s} eval ${isFunction}`;",
          'import { a } from "../../../dist/core/a-b_c.js";',
          'import fs from "node:fs/promises";',
        ].join("\n"),
      ),
    ).toEqual(["../../../dist/core/a-b_c.js", "node:fs/promises"]);
  });

  it("fix 3: node:module is refused with no other forbidden name in the source", () => {
    expect(() => builderImports('import m from "node:module";')).toThrow(
      /^fixture-cache: a builder may not import "node:module"$/,
    );
  });

  it.each(["repo/.git/objects/ab/cd", "repo/.git/index"])(
    "fix 3: the checkout path in %s is allowed and stored",
    (rel) => {
      const s = fixSetup("export {};\n");
      const build = (argv: readonly string[]): string => {
        const { out } = JSON.parse(argv[1] ?? "") as { out: string };
        mkdirSync(dirname(join(out, rel)), { recursive: true });
        writeFileSync(join(out, rel), `at ${s.root}\n`);
        return "1";
      };
      const call = (): boolean =>
        cachedFixtureWith(s.opts, s.spec, tempDir(), build).hit;
      expect([call(), call()]).toEqual([false, true]);
    },
  );
});

// ---- CI fix (hosted run 49901709439, macOS). Appended; no line above is edited.

describe("CI fix: a damaged entry that could not be cleared is not stored over", () => {
  // macOS lets a rename replace an empty directory in a read-only parent, so the
  // emptied entry took the new one (the F1 rows above). Linux refuses that, so
  // here the build makes entries/ writable again before the store.
  it("a store after a failed clear is skipped; the next writable call clears and stores", () => {
    const s = fixSetup("export {};\n");
    const entries = join(s.opts.cacheDir, "entries");
    const call = (build = s.build): boolean =>
      cachedFixtureWith(s.opts, s.spec, tempDir(), build).hit;
    call();
    const entry = join(entries, fixtureKey(s.opts, s.spec).key);
    rmSync(join(entry, "manifest.json"));
    chmodSync(entries, 0o555);
    const hits: boolean[] = [];
    try {
      hits.push(
        call((argv) => {
          expect(readdirSync(entry)).toEqual([]); // Emptied, not removed.
          chmodSync(entries, 0o755);
          return s.build(argv);
        }),
      );
    } finally {
      chmodSync(entries, 0o755);
    }
    expect(readdirSync(entry)).toEqual([]);
    hits.push(call(), call());
    expect(hits).toEqual([false, false, true]);
    expect(s.logs.map((l) => l.split(" ")[2])).toEqual([
      "miss",
      "corrupt",
      "corrupt",
      "hit",
    ]);
  });
});

// ---- CAP-160 F4 (QE affa83b4). Appended; no line above is edited.

// More forms a builder source may not hold, inside ADR-0035 section 1.4's "reads no
// clock, randomness or environment": each is named in the violations it causes.
const NONDETERMINISTIC_F4: readonly (readonly [string, RegExp])[] = [
  ["new Date without arguments", /\bnew\s+Date\b(?!\s*\()/],
  ["Date() without new", /(?<!\bnew\s+)(?<![\w$.])Date\s*\(/],
  ["process.hrtime", /\bprocess\.hrtime\b/],
  ["crypto.getRandomValues", /\bgetRandomValues\b/],
  ["process.pid", /\bprocess\.pid\b/],
  ["os.hostname()", /\bhostname\s*\(/],
];

/** The section 1.4 violations, then each F4 form the source holds, by name. */
function contractViolations160(source: string): string[] {
  return [
    ...contractViolations(source),
    ...NONDETERMINISTIC_F4.filter(([, form]) => form.test(source)).map(
      ([name]) => name,
    ),
  ];
}

describe("CAP-160 F4: the determinism grep rejects the clock, random and host forms", () => {
  it.each([
    ["const d = new Date;", "new Date without arguments"],
    ["const d = new Date\n;", "new Date without arguments"],
    ["const s = Date();", "Date() without new"],
    ["const t = process.hrtime();", "process.hrtime"],
    ["const t = process.hrtime.bigint();", "process.hrtime"],
    [
      "const b = crypto.getRandomValues(new Uint8Array(4));",
      "crypto.getRandomValues",
    ],
    ["const p = process.pid;", "process.pid"],
    ['import os from "node:os";\nconst h = os.hostname();', "os.hostname()"],
  ])("rejects %j and names %s", (source, name) => {
    expect(contractViolations160(source)).toContain(name);
  });

  it("the section 1.4 forms are still rejected", () => {
    for (const source of [
      "const t = Date.now();",
      "const d = new Date();",
      "const r = Math.random();",
      'import { randomUUID } from "node:crypto";',
      'import { randomBytes } from "node:crypto";',
      "const p = performance.now();",
      "const e = process.env.HOME;",
    ])
      expect(contractViolations160(source), source).not.toEqual([]);
  });

  it("allowed forms pass", () => {
    const source = [
      'import { writeFileSync } from "node:fs";',
      "const d = new Date(0);",
      'const e = new Date("2020-01-01");',
      "const u = Date.UTC(2020, 0, 1);",
      "const url = import.meta.url;",
      "const updated = toDate(x);",
    ].join("\n");
    expect(contractViolations160(source)).toEqual([]);
  });

  it("every heavy builder on the real tree passes the F4 forms too", () => {
    const dir = join(repo, "test/helpers/heavy-builders");
    const builders = list(dir).filter((f) => f.endsWith(".mjs"));
    for (const f of builders) {
      expect([
        f,
        contractViolations160(readFileSync(join(dir, f), "utf8")),
      ]).toEqual([f, []]);
    }
  });
});

// ---- CAP-160 F5 (criterion 6, ADR-0035 section 1.4). Appended; no line above is edited.

describe("CAP-160 F5: .git/objects/info/alternates is scanned for leaks", () => {
  const ALTERNATES = "repo/.git/objects/info/alternates";

  it.each<[string, (s: Scratch, alias: string) => string, string]>([
    ["destination path", (_s, alias) => alias, "destination"],
    ["destination realpath", (_s, alias) => realpathSync(alias), "destination"],
    ["checkout path", (s) => s.root, "checkout"],
  ])("the %s in alternates throws and stores nothing", (_l, held, named) => {
    const s = scratch();
    const alias = join(tempDir(), "alias");
    symlinkSync(tempDir(), alias);
    const build = fakeBuild({
      ...FILES,
      [ALTERNATES]: () => `${held(s, alias)}/src/.git/objects\n`,
    });
    expect(() => run(s, build, alias)).toThrow(
      `${ALTERNATES} holds the ${named} path`,
    );
    expectNothingStored(s);
  });

  it("control: the path in other .git/objects/ files and .git/index, with no alternates, is stored", () => {
    const s = scratch();
    const build = fakeBuild({
      ...FILES,
      "repo/.git/objects/ab/cd": (out) => out,
      "repo/.git/objects/info/packs": (out) => out,
      "repo/.git/index": (out) => out,
    });
    expect(run(s, build).hit).toBe(false);
    expect(list(join(s.opts.cacheDir, "entries"))).toHaveLength(1);
    expect(run(s, build).hit).toBe(true);
  });
});

// ---- CAP-160 QE round 4 (criterion 6): the two mutants the F5 cases let live.
// Appended; no line above is edited.

describe("CAP-160 QE: the alternates rule at the edges", () => {
  it("a repository at the destination's root is scanned too", () => {
    const s = scratch();
    const build = fakeBuild({
      ...FILES,
      ".git/objects/info/alternates": (out) => `${out}/src/.git/objects\n`,
    });
    expect(() => run(s, build)).toThrow(
      "fixture-cache: .git/objects/info/alternates holds the destination path",
    );
    expectNothingStored(s);
  });

  it("an alternates file with a relative path is stored, then a hit", () => {
    const s = scratch();
    const build = fakeBuild({
      ...FILES,
      "repo/.git/objects/info/alternates": "../../../src/.git/objects\n",
    });
    expect([run(s, build).hit, run(s, build).hit]).toEqual([false, true]);
    expect(build.calls).toHaveLength(1);
  });
});
