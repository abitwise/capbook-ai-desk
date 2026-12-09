// Package file list (CAP-053; Security/NFR item A6 in context cap-001; NFR-08, NFR-09):
// `npm pack` ships only package.json, a README or licence file, dist/ and kit/. A path
// from .claude/, .grugops/, memory-bank/, test/ or any other development directory in
// the tarball would carry the owner's name and local paths to every installer.
// Every case runs `npm pack --dry-run --json` (no network, nothing written to the pack
// directory); the repository's package.json, dist/ and kit/ are only read.
import { execFileSync } from "node:child_process";
import {
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, describe, expect, it } from "vitest";

const root = fileURLToPath(new URL("../..", import.meta.url));
const manifest = JSON.parse(
  readFileSync(join(root, "package.json"), "utf8"),
) as {
  files: string[];
  bin: Record<string, string>;
  exports: Record<string, Record<string, string>>;
};

// The ten development directories criterion 1 of CAP-053 names.
const DEV_DIRS = [
  ".claude",
  ".grugops",
  ".github",
  "memory-bank",
  "test",
  "evals",
  "scripts",
  "tools",
  "src",
  "coverage",
];

// execFileSync blocks the worker's event loop, so vitest's timeout cannot interrupt a hung
// child: each call carries its own SIGKILL timer, and the two kill times together stay below
// the 10_000 ms case timeout declared on the describe below (npm 7_000, git 2_000).
const NPM_KILL_MS = 7_000;
const GIT_KILL_MS = 2_000;

function packedPaths(cwd: string): string[] {
  const out = execFileSync(
    "npm",
    ["pack", "--dry-run", "--json", "--ignore-scripts", "--no-update-notifier"],
    {
      cwd,
      encoding: "utf8",
      maxBuffer: 64 * 1024 * 1024,
      timeout: NPM_KILL_MS,
      killSignal: "SIGKILL",
    },
  );
  let packs: unknown;
  try {
    packs = JSON.parse(out);
  } catch {
    throw new Error(`npm pack printed no JSON: ${out}`);
  }
  if (!Array.isArray(packs) || packs.length !== 1) {
    throw new Error(`npm pack did not list exactly one package: ${out}`);
  }
  return (packs[0] as { files: { path: string }[] }).files.map((f) => f.path);
}

// One line per packed path that is not package.json, a root README or licence file,
// or under dist/ or kit/.
function packProblems(paths: string[]): string[] {
  const allowed = (p: string) =>
    p === "package.json" ||
    /^(README|LICEN[CS]E)(\.[A-Za-z0-9]+)?$/i.test(p) ||
    p.startsWith("dist/") ||
    p.startsWith("kit/");
  return paths
    .filter((p) => !allowed(p))
    .map((p) => `packed outside the allowlist: ${p}`);
}

// One line per packed file that holds an absolute home path (/home/<name>, /Users/<name>).
function homePathHits(cwd: string, paths: string[]): string[] {
  const hits: string[] = [];
  for (const p of paths) {
    const m = /\/(?:home|Users)\/[A-Za-z0-9._-]+/.exec(
      readFileSync(join(cwd, p), "utf8"),
    );
    if (m) hits.push(`${p}: ${m[0]}`);
  }
  return hits;
}

const temps: string[] = [];
afterEach(() => {
  for (const dir of temps.splice(0)) rmSync(dir, { recursive: true });
});

// A temp package: the given manifest, a README, a licence, three dist/ stubs, a kit/ file,
// root AGENTS.md and CLAUDE.md, and one decoy file in each development directory (plus
// extra files, if any).
function makeTree(pkg: unknown, extra: Record<string, string> = {}): string {
  const dir = mkdtempSync(join(tmpdir(), "cap053-"));
  temps.push(dir);
  const files: Record<string, string> = {
    "package.json": `${JSON.stringify(pkg, null, 2)}\n`,
    "README.md": "readme\n",
    LICENSE: "licence\n",
    "dist/index.js": "export {};\n",
    "dist/index.d.ts": "export {};\n",
    "dist/cli/index.js": "export {};\n",
    "kit/charter.md": "charter\n",
    "AGENTS.md": "agents\n",
    "CLAUDE.md": "claude\n",
    ...Object.fromEntries(DEV_DIRS.map((d) => [`${d}/decoy.txt`, "decoy\n"])),
    ...extra,
  };
  for (const [path, text] of Object.entries(files)) {
    mkdirSync(dirname(join(dir, path)), { recursive: true });
    writeFileSync(join(dir, path), text);
  }
  return dir;
}

// Each case declares { timeout: 10_000 }: the CAP-112 criterion 3 rule, max(4 x the longest
// run alone, 2 x the longest run under a 24-worker burn at load 20 or more) rounded up to
// the next 5000 ms, then held to at least 10_000 and at most 60_000. Measured 2026-12-09:
// 244 ms alone (4 x = 978), 805 ms under load (2 x = 1611), so the rounded value is 5_000
// and the 10_000 floor sets T for all five.
describe("package file list (npm pack --dry-run)", () => {
  it(
    "holds only the allowlist, the bin, the exports and every tracked kit file",
    { timeout: 10_000 },
    () => {
      const paths = packedPaths(root);
      expect(packProblems(paths)).toEqual([]);
      const wanted = [
        ...Object.values(manifest.bin),
        ...Object.values(manifest.exports["."]!),
      ].map((p) => p.replace(/^\.\//, ""));
      const tracked = execFileSync("git", ["ls-files", "-z", "kit"], {
        cwd: root,
        encoding: "utf8",
        timeout: GIT_KILL_MS,
        killSignal: "SIGKILL",
      })
        .split("\0")
        .filter(Boolean);
      expect(tracked.length).toBeGreaterThan(0);
      for (const p of [...wanted, ...tracked, "package.json"]) {
        expect(paths).toContain(p);
      }
    },
  );

  it(
    "leaves out a file in each of the ten development directories",
    { timeout: 10_000 },
    () => {
      const dir = makeTree(manifest);
      expect(packedPaths(dir).sort()).toEqual([
        "LICENSE",
        "README.md",
        "dist/cli/index.js",
        "dist/index.d.ts",
        "dist/index.js",
        "kit/charter.md",
        "package.json",
      ]);
    },
  );

  it(
    "has 0 absolute home paths in the packed files",
    { timeout: 10_000 },
    () => {
      expect(homePathHits(root, packedPaths(root))).toEqual([]);
    },
  );

  it(
    "finds an absolute home path in a packed file",
    { timeout: 10_000 },
    () => {
      const dir = makeTree(manifest, {
        "kit/leak.md": "see /Users/someone/book\n",
        "kit/bare.md": "a bare /home/ with no name\n",
      });
      expect(homePathHits(dir, packedPaths(dir))).toEqual([
        "kit/leak.md: /Users/someone",
      ]);
    },
  );

  it(
    "fails and names a memory-bank path added to the allowlist",
    { timeout: 10_000 },
    () => {
      const dir = makeTree(
        { ...manifest, files: [...manifest.files, "memory-bank/"] },
        { "memory-bank/owner.md": "owner\n" },
      );
      expect(packProblems(packedPaths(dir))).toEqual([
        "packed outside the allowlist: memory-bank/decoy.txt",
        "packed outside the allowlist: memory-bank/owner.md",
      ]);
    },
  );
});
