// CAP-146 QE edges (task cap146-qe). The engineer's cap146-init-ref file damages
// a ref by writing an id by hand. Here the object is really lost: a commit is
// written, a ref is pointed at it with update-ref, and its loose object file is
// deleted, as object loss leaves a repository. Then a pin on the plan's
// out-of-scope case (Tech Lead a92510d2): an unborn HEAD with a damaged sibling
// ref still gets a whole book, so a fix that reads every failed for-each-ref as
// history fails here.
import { existsSync, readFileSync, rmSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { run, type Io } from "../../src/cli/main.js";
import { commitCount, git, HOST, NOW, tempDir } from "../helpers/book.js";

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

const ID = ["-c", "user.name=t", "-c", "user.email=t@t.invalid"];

interface Envelope {
  data: { entries?: string[] };
  errors: { code: string; message: string; hint?: string }[];
}

/** A repository on branch main, with 1 empty commit when `commit` is true. */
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

/** HEAD and the loose refs and packed-refs, as bytes. */
function refStore(dir: string): string {
  const g = path.join(dir, ".git");
  const read = (rel: string): string =>
    existsSync(path.join(g, rel))
      ? readFileSync(path.join(g, rel), "latin1")
      : "<none>";
  return ["HEAD", "packed-refs", "refs/heads/main", "refs/heads/a"]
    .map((rel) => `${rel}=${read(rel)}`)
    .join("\n");
}

describe("CAP-146 QE: init on a repository whose ref names a lost object", () => {
  it.each([
    {
      name: "criterion 1: HEAD's branch, with C",
      commit: true,
      ref: "refs/heads/main",
    },
    {
      name: "criterion 2: HEAD's branch, no commit",
      commit: false,
      ref: "refs/heads/main",
    },
    {
      name: "criterion 3: refs/heads/a, with C on main",
      commit: true,
      ref: "refs/heads/a",
    },
  ])(
    "$name: init refuses, makes no book file and leaves the refs as found",
    async ({ commit, ref }) => {
      const dir = repo(commit);
      const c = commit ? git(dir, "rev-parse", "main").trim() : undefined;
      const lost = loseObjectAt(dir, ref);
      const before = refStore(dir);

      const r = await run(["init", "--book", dir, "--json"], io);

      expect(r.code).toBe(2);
      const out = JSON.parse(r.stdout) as Envelope;
      expect(out.errors.map((e) => e.code)).toEqual(["INIT_TARGET_NOT_EMPTY"]);
      expect(out.errors[0]?.message).toBe(
        `${dir} is not empty: the git repository already has commits`,
      );
      expect(out.data.entries).toEqual([]);
      expect(r.stdout + r.stderr).not.toContain(lost);
      for (const p of BOOK_PATHS)
        expect(existsSync(path.join(dir, p))).toBe(false);
      expect(refStore(dir)).toBe(before);
      if (c !== undefined) git(dir, "cat-file", "-e", c);
    },
  );
});

describe("CAP-146 QE: the out-of-scope unborn case is unchanged (plan a92510d2)", () => {
  it("an unborn main with refs/heads/a naming a lost object still gets a whole book and 1 commit", async () => {
    const dir = repo(false);
    loseObjectAt(dir, "refs/heads/a");
    const sibling = readFileSync(path.join(dir, ".git", "refs", "heads", "a"));

    const r = await run(["init", "--book", dir, "--json"], io);

    expect(r.code).toBe(0);
    expect((JSON.parse(r.stdout) as Envelope).errors).toEqual([]);
    for (const p of BOOK_PATHS)
      expect(existsSync(path.join(dir, p))).toBe(true);
    expect(commitCount(dir)).toBe(1);
    expect(git(dir, "status", "--porcelain")).toBe("");
    expect(
      readFileSync(path.join(dir, ".git", "refs", "heads", "a")).equals(
        sibling,
      ),
    ).toBe(true);
  });
});
