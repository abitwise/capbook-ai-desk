// CAP-148 (CAP-146 S-1 follow-up): init on a repository whose refs git can name
// but not read. `hasHistory` lists ref names only, so a ref that names a missing
// object is history, whatever HEAD is. Criterion 1: HEAD is an unborn main,
// refs/heads/a names a missing object and refs/heads/b holds a commit; init
// refuses and makes no root commit. Criterion 2: the same with no commit at all.
// Criterion 3: hasHistory on those repositories and on the ones with no history.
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
import { hasHistory } from "../../src/core/book/git.js";
import { commitCount, git, HOST, NOW, tempDir } from "../helpers/book.js";

const io: Io = {
  now: new Date(NOW),
  env: {},
  cwd: "/",
  host: HOST,
  pid: process.pid,
};

/** A 40-hex object id that no object store holds. */
const MISSING = "1".repeat(40);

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

const PACKED_HEADER = "# pack-refs with: peeled fully-peeled sorted \n";

interface Envelope {
  data: { entries: string[] };
  errors: { code: string; message: string; hint?: string }[];
}

type Form = "loose" | "packed" | "lost";

const file = (dir: string, rel: string): string => path.join(dir, ".git", rel);

/** A repository whose HEAD names refs/heads/main. */
function repo(): string {
  const dir = tempDir();
  git(dir, "init", "-q");
  git(dir, "symbolic-ref", "HEAD", "refs/heads/main");
  return dir;
}

/**
 * Makes refs/heads/a name a missing object: a hand-written id (loose), a
 * hand-written packed-refs entry (git pack-refs refuses a missing object), or a
 * commit whose loose object file is then deleted (lost). Returns the object id.
 */
function damageRefA(dir: string, form: Form): string {
  if (form === "loose") {
    writeFileSync(file(dir, "refs/heads/a"), `${MISSING}\n`);
    return MISSING;
  }
  if (form === "packed") {
    writeFileSync(
      file(dir, "packed-refs"),
      `${PACKED_HEADER}${MISSING} refs/heads/a\n`,
    );
    return MISSING;
  }
  const tree = git(dir, "mktree").trim();
  const lost = git(dir, ...ID, "commit-tree", "-m", "lost", tree).trim();
  git(dir, "update-ref", "refs/heads/a", lost);
  rmSync(file(dir, `objects/${lost.slice(0, 2)}/${lost.slice(2)}`));
  expect(() => git(dir, "cat-file", "-e", lost)).toThrow();
  return lost;
}

/** Criterion 1: unborn main, damaged a, and commit C on b. */
function s1(form: Form): { dir: string; commit: string; lost: string } {
  const dir = repo();
  git(dir, ...ID, "commit", "-q", "--allow-empty", "-m", "C");
  const commit = git(dir, "rev-parse", "HEAD").trim();
  git(dir, "branch", "b");
  git(dir, "update-ref", "-d", "refs/heads/main");
  const lost = damageRefA(dir, form);
  return { dir, commit, lost };
}

/** Criterion 2: no commit; the only ref is a damaged refs/heads/a. */
function onlyA(form: Form): { dir: string; lost: string } {
  const dir = repo();
  return { dir, lost: damageRefA(dir, form) };
}

/** HEAD, packed-refs and the three branch refs, as bytes. */
function refStore(dir: string): string {
  const read = (rel: string): string =>
    existsSync(file(dir, rel))
      ? readFileSync(file(dir, rel), "latin1")
      : "<none>";
  return [
    "HEAD",
    "packed-refs",
    "refs/heads/main",
    "refs/heads/a",
    "refs/heads/b",
  ]
    .map((rel) => `${rel}=${read(rel)}`)
    .join("\n");
}

/** Runs init and asserts the refusal: criterion 1 and 2's shared bullets. */
async function refusedInit(dir: string, ...ids: string[]): Promise<void> {
  const before = refStore(dir);
  const r = await run(["init", "--book", dir, "--json"], io);
  expect(r.code).toBe(2);
  const out = JSON.parse(r.stdout) as Envelope;
  expect(out.errors.map((e) => e.code)).toEqual(["INIT_TARGET_NOT_EMPTY"]);
  expect(out.errors[0]?.message).toBe(
    `${dir} is not empty: the git repository already has commits`,
  );
  expect(out.errors[0]?.hint).toBe(HINT);
  expect(out.data.entries).toEqual([]);
  for (const id of ids) {
    expect(r.stdout).not.toContain(id);
    expect(r.stderr).not.toContain(id);
  }
  for (const p of BOOK_PATHS) expect(existsSync(path.join(dir, p))).toBe(false);
  expect(refStore(dir)).toBe(before);
}

describe("CAP-148 criterion 1: unborn HEAD, a damaged first ref, history on another branch", () => {
  it.each<{ form: Form }>([
    { form: "loose" },
    { form: "packed" },
    { form: "lost" },
  ])(
    "$form: init refuses, makes no root commit and leaves every ref as found",
    async ({ form }) => {
      const { dir, commit, lost } = s1(form);

      await refusedInit(dir, lost, commit);

      expect(existsSync(file(dir, "refs/heads/main"))).toBe(false);
      expect(git(dir, "rev-list", "--count", "b").trim()).toBe("1");
      expect(git(dir, "rev-parse", "b").trim()).toBe(commit);
    },
  );
});

describe("CAP-148 criterion 2: no commit and the only ref names a missing object", () => {
  it.each<{ form: Form }>([
    { form: "loose" },
    { form: "packed" },
    { form: "lost" },
  ])(
    "$form: init refuses; after the ref is deleted init makes a whole book",
    async ({ form }) => {
      const { dir, lost } = onlyA(form);

      await refusedInit(dir, lost);

      git(dir, "update-ref", "-d", "refs/heads/a");
      const r = await run(["init", "--book", dir, "--json"], io);
      expect(r.code).toBe(0);
      expect((JSON.parse(r.stdout) as Envelope).errors).toEqual([]);
      for (const p of BOOK_PATHS)
        expect(existsSync(path.join(dir, p))).toBe(true);
      expect(commitCount(dir)).toBe(1);
      expect(git(dir, "status", "--porcelain")).toBe("");
    },
  );
});

describe("CAP-148 criterion 3: hasHistory", () => {
  it("true for the repositories of criteria 1 and 2", () => {
    for (const form of ["loose", "packed", "lost"] as const) {
      expect(hasHistory(s1(form).dir)).toBe(true);
      expect(hasHistory(onlyA(form).dir)).toBe(true);
    }
  });

  it("false for an empty repository, no .git, an empty .git, a garbage .git file and a repository whose only ref file holds garbage", () => {
    const empty = tempDir();
    git(empty, "init", "-q");
    expect(hasHistory(empty)).toBe(false);

    expect(hasHistory(tempDir())).toBe(false);

    const emptyGit = tempDir();
    mkdirSync(path.join(emptyGit, ".git"));
    expect(hasHistory(emptyGit)).toBe(false);

    const fileGit = tempDir();
    writeFileSync(path.join(fileGit, ".git"), "garbage\n");
    expect(hasHistory(fileGit)).toBe(false);

    const garbageRef = repo();
    writeFileSync(file(garbageRef, "refs/heads/a"), "garbage\n");
    expect(hasHistory(garbageRef)).toBe(false);
  });
});
