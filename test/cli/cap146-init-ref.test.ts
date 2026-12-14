// CAP-146 (CAP-060 G1 and G1b): init on a repository where a ref names a
// missing object. `git for-each-ref` fails there, and hasHistory used to read
// that as "not a repository". Now only a .git that `rev-parse --git-dir`
// rejects has no history; any other repository falls to the HEAD check. A
// refused init gives INIT_TARGET_NOT_EMPTY, exit 2, makes no book file and
// leaves .git as found.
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

interface Envelope {
  ok: boolean;
  data: { entries: string[] };
  errors: { code: string; message: string; hint?: string }[];
}

/** A repository, with 1 empty commit when `commit` is true. */
function repo(commit: boolean): string {
  const dir = tempDir();
  git(dir, "init", "-q");
  if (commit) {
    git(
      dir,
      "-c",
      "user.name=t",
      "-c",
      "user.email=t@t.invalid",
      "commit",
      "-q",
      "--allow-empty",
      "-m",
      "one",
    );
  }
  return dir;
}

const file = (dir: string, rel: string): string => path.join(dir, ".git", rel);

/** HEAD's branch, as a ref name: refs/heads/<branch>. */
const headRef = (dir: string): string =>
  git(dir, "symbolic-ref", "HEAD").trim();

const PACKED_HEADER = "# pack-refs with: peeled fully-peeled sorted \n";

/** Criterion 1, loose: HEAD's branch ref file names a missing object. */
function g1Loose(): { dir: string; commit: string; damaged: string } {
  const dir = repo(true);
  const commit = git(dir, "rev-parse", "HEAD").trim();
  const damaged = file(dir, headRef(dir));
  writeFileSync(damaged, `${MISSING}\n`);
  return { dir, commit, damaged };
}

/** Criterion 1, packed: HEAD's branch is in packed-refs and names a missing object. */
function g1Packed(): {
  dir: string;
  commit: string;
  damaged: string;
  original: Buffer;
} {
  const dir = repo(true);
  const commit = git(dir, "rev-parse", "HEAD").trim();
  const ref = headRef(dir);
  git(dir, "pack-refs", "--all");
  const damaged = file(dir, "packed-refs");
  const original = readFileSync(damaged);
  writeFileSync(damaged, `${PACKED_HEADER}${MISSING} ${ref}\n`);
  expect(existsSync(file(dir, ref))).toBe(false);
  return { dir, commit, damaged, original };
}

/** Criterion 2: no commit, HEAD names refs/heads/main, which names a missing object. */
function g1NoHistory(): { dir: string; damaged: string } {
  const dir = repo(false);
  writeFileSync(file(dir, "HEAD"), "ref: refs/heads/main\n");
  const damaged = file(dir, "refs/heads/main");
  mkdirSync(path.dirname(damaged), { recursive: true });
  writeFileSync(damaged, `${MISSING}\n`);
  return { dir, damaged };
}

/** Criterion 3, loose: 1 commit on HEAD's branch, and refs/heads/a names a missing object. */
function g1bLoose(): { dir: string; commit: string; damaged: string } {
  const dir = repo(true);
  const commit = git(dir, "rev-parse", "HEAD").trim();
  const damaged = file(dir, "refs/heads/a");
  writeFileSync(damaged, `${MISSING}\n`);
  return { dir, commit, damaged };
}

/** Criterion 3, packed: the missing object is the one entry of packed-refs. */
function g1bPacked(): { dir: string; commit: string; damaged: string } {
  const dir = repo(true);
  const commit = git(dir, "rev-parse", "HEAD").trim();
  const damaged = file(dir, "packed-refs");
  writeFileSync(damaged, `${PACKED_HEADER}${MISSING} refs/heads/a\n`);
  return { dir, commit, damaged };
}

/** Runs init and asserts the refusal; .git/HEAD and `damaged` stay byte-identical. */
async function refusedInit(dir: string, damaged: string): Promise<void> {
  const head = file(dir, "HEAD");
  const headBefore = readFileSync(head);
  const damagedBefore = readFileSync(damaged);
  const r = await run(["init", "--book", dir, "--json"], io);
  expect(r.code).toBe(2);
  const out = JSON.parse(r.stdout) as Envelope;
  expect(out.errors).toHaveLength(1);
  const [error] = out.errors;
  expect(error?.code).toBe("INIT_TARGET_NOT_EMPTY");
  expect(error?.message).toContain(dir);
  expect(error?.message).toContain("the git repository already has commits");
  expect(error?.hint).toBe(HINT);
  expect(out.data.entries).toEqual([]);
  expect(r.stdout).not.toContain(MISSING);
  expect(r.stderr).not.toContain(MISSING);
  for (const p of BOOK_PATHS) expect(existsSync(path.join(dir, p))).toBe(false);
  expect(readFileSync(head).equals(headBefore)).toBe(true);
  expect(readFileSync(damaged).equals(damagedBefore)).toBe(true);
}

/** The re-run after the owner repairs the ref: still the history refusal, not BOOK_EXISTS. */
async function refusedAgain(dir: string): Promise<void> {
  const again = await run(["init", "--book", dir, "--json"], io);
  expect(again.code).toBe(2);
  expect(
    (JSON.parse(again.stdout) as Envelope).errors.map((e) => e.code),
  ).toEqual(["INIT_TARGET_NOT_EMPTY"]);
}

describe("CAP-146: init on a repository with a ref that names a missing object", () => {
  it("criterion 1 (loose): HEAD's branch names a missing object, so init refuses the history; after the ref is restored it still refuses", async () => {
    const { dir, commit, damaged } = g1Loose();
    await refusedInit(dir, damaged);
    expect(git(dir, "cat-file", "-t", commit).trim()).toBe("commit");

    writeFileSync(damaged, `${commit}\n`);
    await refusedAgain(dir);
  });

  it("criterion 1 (packed): the same when the damaged ref is in packed-refs", async () => {
    const { dir, commit, damaged, original } = g1Packed();
    await refusedInit(dir, damaged);
    expect(git(dir, "cat-file", "-t", commit).trim()).toBe("commit");

    writeFileSync(damaged, original);
    await refusedAgain(dir);
  });

  it("criterion 2: no commit and HEAD's branch names a missing object, so init refuses; after the ref is deleted init makes a whole book", async () => {
    const { dir, damaged } = g1NoHistory();
    await refusedInit(dir, damaged);

    rmSync(damaged);
    const r = await run(["init", "--book", dir, "--json"], io);
    expect(r.code).toBe(0);
    for (const p of BOOK_PATHS)
      expect(existsSync(path.join(dir, p))).toBe(true);
    expect(commitCount(dir)).toBe(1);
    expect(git(dir, "status", "--porcelain")).toBe("");
  });

  it("criterion 3 (loose): a damaged refs/heads/a does not hide HEAD's history", async () => {
    const { dir, commit, damaged } = g1bLoose();
    await refusedInit(dir, damaged);
    expect(git(dir, "rev-list", "--count", "HEAD").trim()).toBe("1");
    expect(git(dir, "rev-parse", "HEAD").trim()).toBe(commit);
  });

  it("criterion 3 (packed): the same when the damaged refs/heads/a is in packed-refs", async () => {
    const { dir, commit, damaged } = g1bPacked();
    await refusedInit(dir, damaged);
    expect(git(dir, "rev-list", "--count", "HEAD").trim()).toBe("1");
    expect(git(dir, "rev-parse", "HEAD").trim()).toBe(commit);
  });

  it("hasHistory: true for a repository whose refs cannot be listed but whose HEAD resolves; false for a .git that is not a repository", () => {
    expect(hasHistory(g1Loose().dir)).toBe(true);
    expect(hasHistory(g1NoHistory().dir)).toBe(true);
    expect(hasHistory(g1bLoose().dir)).toBe(true);

    expect(hasHistory(tempDir())).toBe(false);

    const emptyGit = tempDir();
    mkdirSync(path.join(emptyGit, ".git"));
    expect(hasHistory(emptyGit)).toBe(false);

    const fileGit = tempDir();
    writeFileSync(path.join(fileGit, ".git"), "garbage\n");
    expect(hasHistory(fileGit)).toBe(false);

    const badHead = repo(false);
    writeFileSync(file(badHead, "HEAD"), "garbage\n");
    expect(hasHistory(badHead)).toBe(false);
  });
});
