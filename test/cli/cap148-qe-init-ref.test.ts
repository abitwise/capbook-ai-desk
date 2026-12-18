// CAP-148 QE edges (task cap148-qe). The engineer's cap148-init-ref file damages
// refs/heads/a only. Here the damaged ref lives in the other namespaces git
// lists (tags, stash, remotes, notes), behind a symbolic ref, under a name that
// must not be echoed, and in a repository that .git names through a gitfile.
// Each is history by ADR-0026 gf-arch21 (git lists the ref by name), so init
// refuses and leaves every byte of the repository as found. Last, a floor case:
// a repository whose refs git cannot list at all (a corrupt packed-refs) gets no
// book file and no commit. Its error code is not pinned: whether a refused
// listing is history is outside CAP-148.
import {
  existsSync,
  readdirSync,
  readFileSync,
  renameSync,
  rmSync,
  statSync,
  writeFileSync,
} from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { run, type Io } from "../../src/cli/main.js";
import { hasHistory } from "../../src/core/book/git.js";
import { git, HOST, NOW, tempDir } from "../helpers/book.js";

const io: Io = {
  now: new Date(NOW),
  env: {},
  cwd: "/",
  host: HOST,
  pid: process.pid,
};

/** CAP-007 criterion 1's book paths outside .git. */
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

const HINT =
  "run init in an empty directory or one holding only an empty git repository";

const ID = ["-c", "user.name=t", "-c", "user.email=t@t.invalid"];

interface Envelope {
  data: { entries?: string[] };
  errors: { code: string; message: string; hint?: string }[];
}

/** A repository whose HEAD names refs/heads/main, with commit C when asked. */
function repo(commit: boolean): string {
  const dir = tempDir();
  git(dir, "init", "-q");
  git(dir, "symbolic-ref", "HEAD", "refs/heads/main");
  if (commit) git(dir, ...ID, "commit", "-q", "--allow-empty", "-m", "C");
  return dir;
}

/** Points `ref` at a new commit, then deletes that commit's loose object. */
function loseObjectAt(dir: string, ref: string): string {
  const tree = git(dir, "mktree").trim();
  const lost = git(dir, ...ID, "commit-tree", "-m", "lost", tree).trim();
  git(dir, "update-ref", ref, lost);
  rmSync(path.join(dir, ".git", "objects", lost.slice(0, 2), lost.slice(2)));
  expect(() => git(dir, "cat-file", "-e", lost)).toThrow();
  return lost;
}

/** CAP-148 criterion 1's history: C on refs/heads/b, then main deleted. */
function historyOnB(dir: string): string {
  git(dir, ...ID, "commit", "-q", "--allow-empty", "-m", "C");
  const commit = git(dir, "rev-parse", "HEAD").trim();
  git(dir, "branch", "b");
  git(dir, "update-ref", "-d", "refs/heads/main");
  return commit;
}

/** Every file under `gitDir` with its bytes, so any write shows. */
function snapshot(gitDir: string): string {
  const out: string[] = [];
  const walk = (rel: string): void => {
    const abs = path.join(gitDir, rel);
    if (statSync(abs).isDirectory()) {
      for (const name of readdirSync(abs).sort()) walk(path.join(rel, name));
    } else {
      out.push(`${rel}=${readFileSync(abs).toString("base64")}`);
    }
  };
  walk(".");
  return out.join("\n");
}

/** Runs init and asserts CAP-148's refusal, with `gitDir` byte-identical. */
async function refusedInit(
  dir: string,
  gitDir: string,
  ...secrets: string[]
): Promise<void> {
  const before = snapshot(gitDir);
  const r = await run(["init", "--book", dir, "--json"], io);
  expect(r.code).toBe(2);
  const out = JSON.parse(r.stdout) as Envelope;
  expect(out.errors.map((e) => e.code)).toEqual(["INIT_TARGET_NOT_EMPTY"]);
  expect(out.errors[0]?.message).toBe(
    `${dir} is not empty: the git repository already has commits`,
  );
  expect(out.errors[0]?.hint).toBe(HINT);
  expect(out.data.entries).toEqual([]);
  for (const s of secrets) expect(r.stdout + r.stderr).not.toContain(s);
  for (const p of BOOK_PATHS) expect(existsSync(path.join(dir, p))).toBe(false);
  expect(snapshot(gitDir)).toBe(before);
}

describe("CAP-148 QE: the only ref names a lost object, outside refs/heads", () => {
  it.each([
    { ref: "refs/tags/v1" },
    { ref: "refs/stash" },
    { ref: "refs/remotes/origin/x" },
    { ref: "refs/notes/commits" },
  ])(
    "$ref: hasHistory is true and init refuses with .git byte-identical",
    async ({ ref }) => {
      const dir = repo(false);
      const lost = loseObjectAt(dir, ref);

      expect(hasHistory(dir)).toBe(true);
      await refusedInit(dir, path.join(dir, ".git"), lost);
    },
  );

  it("a symbolic ref to the lost ref: init refuses", async () => {
    const dir = repo(false);
    const lost = loseObjectAt(dir, "refs/heads/a");
    git(dir, "symbolic-ref", "refs/heads/s", "refs/heads/a");

    expect(hasHistory(dir)).toBe(true);
    await refusedInit(dir, path.join(dir, ".git"), lost);
  });
});

describe("CAP-148 QE: criterion 1 with a damaged ref name that must not be echoed", () => {
  it.each([
    { name: "refs/heads/0-qe-sentinel-sorts-first" },
    { name: "refs/heads/zz-qe-sentinel-sorts-last" },
  ])(
    "$name: init refuses, echoes neither name nor id, and makes no root commit",
    async ({ name }) => {
      const dir = repo(false);
      const commit = historyOnB(dir);
      const lost = loseObjectAt(dir, name);

      await refusedInit(dir, path.join(dir, ".git"), lost, commit, "sentinel");

      expect(existsSync(path.join(dir, ".git", "refs", "heads", "main"))).toBe(
        false,
      );
      expect(git(dir, "rev-list", "--count", "b").trim()).toBe("1");
    },
  );
});

describe("CAP-148 QE: .git is a gitfile naming a criterion 1 repository", () => {
  it("init refuses and the named repository is byte-identical", async () => {
    const real = repo(false);
    const commit = historyOnB(real);
    const lost = loseObjectAt(real, "refs/heads/a");
    const gitDir = path.join(tempDir(), "real.git");
    renameSync(path.join(real, ".git"), gitDir);
    const dir = tempDir();
    writeFileSync(path.join(dir, ".git"), `gitdir: ${gitDir}\n`);
    const gitfile = readFileSync(path.join(dir, ".git"));

    expect(hasHistory(dir)).toBe(true);
    await refusedInit(dir, gitDir, lost, commit, gitDir);

    expect(readFileSync(path.join(dir, ".git")).equals(gitfile)).toBe(true);
    expect(readdirSync(dir)).toEqual([".git"]);
    expect(git(dir, "rev-list", "--count", "refs/heads/b").trim()).toBe("1");
  });
});

describe("CAP-148 QE floor: a repository whose refs git cannot list", () => {
  it("a corrupt packed-refs holding b = C: init fails, makes no book file and no commit, .git byte-identical", async () => {
    const dir = repo(false);
    const commit = historyOnB(dir);
    writeFileSync(
      path.join(dir, ".git", "packed-refs"),
      `# pack-refs with: peeled fully-peeled sorted \n${commit} refs/heads/b\nqe-garbage-line\n`,
    );
    rmSync(path.join(dir, ".git", "refs", "heads", "b"));
    const before = snapshot(path.join(dir, ".git"));

    const r = await run(["init", "--book", dir, "--json"], io);

    expect(r.code).not.toBe(0);
    const out = JSON.parse(r.stdout) as Envelope;
    expect(out.errors).toHaveLength(1);
    expect(r.stdout + r.stderr).not.toContain(commit);
    expect(r.stdout + r.stderr).not.toContain("qe-garbage-line");
    for (const p of BOOK_PATHS)
      expect(existsSync(path.join(dir, p))).toBe(false);
    expect(readdirSync(dir)).toEqual([".git"]);
    expect(snapshot(path.join(dir, ".git"))).toBe(before);
  });
});
