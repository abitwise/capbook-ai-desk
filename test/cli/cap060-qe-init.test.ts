// CAP-060 QE (Gap 3, criteria 3 and 4 edges): init on a repository whose HEAD
// cannot be used, beyond the `garbage` HEAD of the engineer's tests. Each case
// must give gitInit's fixed GIT_FAILED pair, exit 1, no book file, and leave
// .git/HEAD (and the ref it names) byte-identical. The broken-branch case is
// the one where `rev-parse --git-dir` passes and only `symbolic-ref -q HEAD`
// refuses, so it pins that half of the check.
import {
  existsSync,
  mkdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { run, type Io } from "../../src/cli/main.js";
import { git, HOST, NOW, tempDir } from "../helpers/book.js";

const io: Io = {
  now: new Date(NOW),
  env: {},
  cwd: "/",
  host: HOST,
  pid: process.pid,
};

const PAIR = {
  code: "GIT_FAILED",
  message: "git could not create the repository",
  hint: "make .git a git repository or remove it, then run init again",
};

const BOOK_PATHS = [
  ".capdesk",
  ".gitattributes",
  ".gitignore",
  "instruments.yaml",
  "unknowns.yaml",
  "policy",
  "positions",
  "imports",
  "prices",
  "reports",
  "runs",
];

const CASES: [string, (dir: string) => string[]][] = [
  [
    "HEAD names a branch whose ref file holds garbage",
    (dir) => {
      writeFileSync(path.join(dir, ".git/HEAD"), "ref: refs/heads/main\n");
      mkdirSync(path.join(dir, ".git/refs/heads"), { recursive: true });
      writeFileSync(path.join(dir, ".git/refs/heads/main"), "garbage\n");
      return [".git/HEAD", ".git/refs/heads/main"];
    },
  ],
  [
    "HEAD is empty",
    (dir) => {
      writeFileSync(path.join(dir, ".git/HEAD"), "");
      return [".git/HEAD"];
    },
  ],
  [
    "HEAD names a ref outside refs/",
    (dir) => {
      writeFileSync(path.join(dir, ".git/HEAD"), "ref: garbage\n");
      return [".git/HEAD"];
    },
  ],
  [
    "HEAD is a directory",
    (dir) => {
      rmSync(path.join(dir, ".git/HEAD"));
      mkdirSync(path.join(dir, ".git/HEAD"));
      return [];
    },
  ],
];

describe("CAP-060 QE Gap 3: init refuses every unusable HEAD with no book file", () => {
  for (const [name, corrupt] of CASES) {
    it(`${name}: exit 1, exactly the gitInit pair, no book file, git files unchanged`, async () => {
      const dir = tempDir();
      git(dir, "init", "-q");
      const kept = corrupt(dir);
      const before = kept.map((p) => readFileSync(path.join(dir, p)));

      const r = await run(["init", "--book", dir, "--json"], io);

      expect(r.code).toBe(1);
      expect((JSON.parse(r.stdout) as { errors: unknown[] }).errors).toEqual([
        PAIR,
      ]);
      expect(r.stdout).not.toContain("garbage");
      expect(r.stderr).not.toContain("garbage");
      for (const p of BOOK_PATHS)
        expect(existsSync(path.join(dir, p))).toBe(false);
      kept.forEach((p, i) => {
        expect(
          readFileSync(path.join(dir, p)).equals(before[i] as Buffer),
        ).toBe(true);
      });
    });
  }
});
