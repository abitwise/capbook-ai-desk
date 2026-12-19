// CAP-170 (CAP-148 gap G1): init on a repository whose only history is a commit
// checked out in a linked worktree with a detached HEAD. for-each-ref lists no
// ref and HEAD does not resolve, but `git worktree list --porcelain` names the
// commit, also when the worktree's directory is gone (ADR-0026 OQ-170-1). A
// failed listing names no commit, so it is not history (case c5).
import {
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  rmSync,
  statSync,
  writeFileSync,
} from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { run, type Io } from "../../src/cli/main.js";
import { hasHistory } from "../../src/core/book/git.js";
import { commitCount, git, HOST, NOW, tempDir } from "../helpers/book.js";

const io: Io = {
  now: new Date(NOW),
  env: {},
  cwd: "/",
  host: HOST,
  pid: process.pid,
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

const HINT =
  "run init in an empty directory or one holding only an empty git repository";

const ID = ["-c", "user.name=t", "-c", "user.email=t@t.invalid"];

interface Envelope {
  data: { entries?: string[] };
  errors: { code: string; message: string; hint?: string }[];
}

/** G1: commit C on main, a detached worktree at C in `wt`, then main deleted. */
function g1(): { dir: string; wt: string; commit: string } {
  const dir = tempDir();
  git(dir, "init", "-q");
  git(dir, "symbolic-ref", "HEAD", "refs/heads/main");
  git(dir, ...ID, "commit", "-q", "--allow-empty", "-m", "C");
  const commit = git(dir, "rev-parse", "HEAD").trim();
  const wt = path.join(tempDir(), "wt");
  git(dir, "worktree", "add", "-q", "--detach", wt);
  git(dir, "update-ref", "-d", "refs/heads/main");
  return { dir, wt, commit };
}

/** A worktree `name` of `dir` on a branch with no commit. */
function unbornWorktree(dir: string, name: string, commit: string): string {
  const wt = path.join(tempDir(), name);
  git(dir, "worktree", "add", "-q", "--detach", wt, commit);
  git(wt, "symbolic-ref", "HEAD", `refs/heads/unborn-${name}`);
  return wt;
}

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

/** Runs init and asserts the refusal, with .git byte-identical. */
async function refusedInit(dir: string, ...secrets: string[]): Promise<void> {
  const before = snapshot(path.join(dir, ".git"));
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
  expect(snapshot(path.join(dir, ".git"))).toBe(before);
}

async function okInit(dir: string): Promise<void> {
  const r = await run(["init", "--book", dir, "--json"], io);
  expect(r.code).toBe(0);
  expect((JSON.parse(r.stdout) as Envelope).errors).toEqual([]);
  expect(commitCount(dir)).toBe(1);
}

describe("CAP-170 criterion 1: a detached linked worktree is history", () => {
  it("c1: init is refused and the worktree still has C checked out", async () => {
    const { dir, wt, commit } = g1();
    expect(hasHistory(dir)).toBe(true);

    await refusedInit(dir, commit, wt);

    expect(git(wt, "rev-parse", "HEAD").trim()).toBe(commit);
  });

  it("c2: refused when the worktree's directory is deleted; a book after git worktree prune", async () => {
    const { dir, wt, commit } = g1();
    rmSync(wt, { recursive: true });

    await refusedInit(dir, commit, wt);

    git(dir, "worktree", "prune");
    expect(hasHistory(dir)).toBe(false);
    await okInit(dir);
  });

  it("c3: any worktree counts, not only the first or the last", () => {
    const { dir, commit } = g1();
    unbornWorktree(dir, "aa", commit);
    unbornWorktree(dir, "zz", commit);

    expect(hasHistory(dir)).toBe(true);
  });
});

describe("CAP-170 criterion 3: still a new repository", () => {
  it("c4: an empty repository, an empty .git and a garbage ref file", async () => {
    const empty = tempDir();
    git(empty, "init", "-q");

    const emptyGit = tempDir();
    mkdirSync(path.join(emptyGit, ".git"));

    const garbage = tempDir();
    git(garbage, "init", "-q");
    mkdirSync(path.join(garbage, ".git", "refs", "heads"), { recursive: true });
    writeFileSync(
      path.join(garbage, ".git", "refs", "heads", "a"),
      "garbage\n",
    );

    for (const dir of [empty, emptyGit, garbage]) {
      expect(hasHistory(dir)).toBe(false);
      await okInit(dir);
    }
  });

  it("c4b: a worktree on an unborn branch, and an empty SHA-256 repository, are not history", async () => {
    const { dir, wt } = g1();
    git(wt, "symbolic-ref", "HEAD", "refs/heads/unborn");
    expect(hasHistory(dir)).toBe(false);

    const sha256 = tempDir();
    git(sha256, "init", "-q", "--object-format=sha256");
    expect(hasHistory(sha256)).toBe(false);
    await okInit(sha256);
  });
});

describe("CAP-170 c5: git cannot list the refs or the worktrees", () => {
  it("a garbage line in packed-refs: exit 1, GIT_FAILED, nothing written or echoed", async () => {
    const { dir, commit, wt } = g1();
    writeFileSync(
      path.join(dir, ".git", "packed-refs"),
      "# pack-refs with: peeled fully-peeled sorted \nc5-garbage-line\n",
    );

    const r = await run(["init", "--book", dir, "--json"], io);

    expect(r.code).toBe(1);
    const out = JSON.parse(r.stdout) as Envelope;
    expect(out.errors.map((e) => e.code)).toEqual(["GIT_FAILED"]);
    expect(readdirSync(dir)).toEqual([".git"]);
    for (const s of [commit, wt, "c5-garbage-line"])
      expect(r.stdout + r.stderr).not.toContain(s);
  });
});

// QE (cap170-qe): cases for mutants of hasHistory that the cases above let live.
describe("CAP-170 QE: which HEAD lines count", () => {
  /** Adds a worktree at `at`, detached at `commit`. */
  const detached = (dir: string, at: string, commit: string): void => {
    git(dir, "worktree", "add", "-q", "--detach", at, commit);
  };

  it("q1: a commit in the middle of the listing counts (git sorts worktrees by full path)", async () => {
    const { dir, wt, commit } = g1();
    const parent = path.dirname(wt);
    for (const name of ["aa", "zz"]) {
      detached(dir, path.join(parent, name), commit);
      git(path.join(parent, name), "symbolic-ref", "HEAD", "refs/heads/none");
    }
    const heads = git(dir, "worktree", "list", "--porcelain")
      .split("\n")
      .filter((line) => line.startsWith("HEAD "));
    const zeros = `HEAD ${"0".repeat(commit.length)}`;
    expect(heads).toEqual([zeros, zeros, `HEAD ${commit}`, zeros]);

    await refusedInit(dir, commit, wt);
  });

  it("q2: a commit id that starts with zeros counts", async () => {
    const dir = tempDir();
    git(dir, "init", "-q", "--object-format=sha1");
    const tree = git(dir, "write-tree").trim();
    const text = path.join(tempDir(), "commit");
    const who = "t <t@t.invalid> 1767225600 +0000";
    writeFileSync(
      text,
      `tree ${tree}\nauthor ${who}\ncommitter ${who}\n\nC16\n`,
    );
    const commit = git(dir, "hash-object", "-w", "-t", "commit", text).trim();
    expect(commit).toBe("00008f6cb61137dd9e18c4b5e0ac47065cea59f7");
    const wt = path.join(tempDir(), "wt");
    detached(dir, wt, commit);

    await refusedInit(dir, commit, wt);
  });

  it("q3: a commit in a SHA-256 repository counts", async () => {
    const dir = tempDir();
    git(dir, "init", "-q", "--object-format=sha256");
    git(dir, "symbolic-ref", "HEAD", "refs/heads/main");
    git(dir, ...ID, "commit", "-q", "--allow-empty", "-m", "C");
    const commit = git(dir, "rev-parse", "HEAD").trim();
    expect(commit).toHaveLength(64);
    const wt = path.join(tempDir(), "wt");
    detached(dir, wt, commit);
    git(dir, "update-ref", "-d", "refs/heads/main");

    await refusedInit(dir, commit, wt);
  });

  it("q4: a locked worktree whose directory is gone counts, also after git worktree prune", async () => {
    const { dir, wt, commit } = g1();
    git(dir, "worktree", "lock", "--reason", "q4-reason", wt);
    rmSync(wt, { recursive: true });
    git(dir, "worktree", "prune");

    await refusedInit(dir, commit, wt, "q4-reason");
  });

  it("q5: a directory named like a HEAD line is not history", async () => {
    const dir = path.join(tempDir(), "HEAD abc123");
    mkdirSync(dir);
    git(dir, "init", "-q");

    expect(hasHistory(dir)).toBe(false);
    await okInit(dir);
  });
});

describe("CAP-170 QE: the repository's own HEAD and a worktree as the target", () => {
  it("q6: the target's own detached HEAD counts with no ref, also with core.bare set", async () => {
    const { dir, wt, commit } = g1();
    git(dir, "worktree", "remove", wt);
    writeFileSync(path.join(dir, ".git", "HEAD"), `${commit}\n`);

    await refusedInit(dir, commit);

    // With core.bare the listing says `bare` and gives no HEAD line for it.
    git(dir, "config", "core.bare", "true");
    expect(git(dir, "worktree", "list", "--porcelain")).not.toContain("HEAD ");
    await refusedInit(dir, commit);
  });

  it("q7: a linked worktree with no commit is refused when another worktree has C", async () => {
    const { dir, wt, commit } = g1();
    const target = unbornWorktree(dir, "target", commit);
    const before = snapshot(path.join(dir, ".git"));

    await refusedInit(target, commit, wt);

    expect(snapshot(path.join(dir, ".git"))).toBe(before);
  });
});
