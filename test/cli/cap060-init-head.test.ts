// CAP-060 Gap 3 (criteria 3 and 4): init on a repository whose .git/HEAD is
// garbage. gitInit checks the repository after `git init`, so init gives the
// fixed GIT_FAILED pair, exit 1, and makes no book file; HEAD is left as found.
import { existsSync, readFileSync, writeFileSync } from "node:fs";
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

/** gitInit's fixed pair, unchanged by CAP-060. */
const PAIR = {
  code: "GIT_FAILED",
  message: "git could not create the repository",
  hint: "make .git a git repository or remove it, then run init again",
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

interface Envelope {
  errors: { code: string; message: string; hint?: string }[];
}

function corrupt(dir: string): Buffer {
  const head = path.join(dir, ".git", "HEAD");
  const saved = readFileSync(head);
  writeFileSync(head, "garbage\n");
  return saved;
}

async function refusedInit(dir: string): Promise<void> {
  const head = path.join(dir, ".git", "HEAD");
  const before = readFileSync(head);
  const r = await run(["init", "--book", dir, "--json"], io);
  expect(r.code).toBe(1);
  const out = JSON.parse(r.stdout) as Envelope;
  expect(out.errors).toEqual([PAIR]);
  expect(r.stdout).not.toContain("garbage");
  expect(r.stderr).not.toContain("garbage");
  for (const p of BOOK_PATHS) expect(existsSync(path.join(dir, p))).toBe(false);
  expect(readFileSync(head).equals(before)).toBe(true);
}

describe("CAP-060 Gap 3: init on a corrupt .git/HEAD", () => {
  it("criterion 3: a repository with 1 commit gives GIT_FAILED and no book; after HEAD is restored, init refuses the history", async () => {
    const dir = tempDir();
    git(dir, "init", "-q");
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
    const commit = git(dir, "rev-parse", "HEAD").trim();
    const refs = git(dir, "for-each-ref");
    const saved = corrupt(dir);

    await refusedInit(dir);

    writeFileSync(path.join(dir, ".git", "HEAD"), saved);
    expect(git(dir, "rev-parse", "HEAD").trim()).toBe(commit);
    expect(git(dir, "cat-file", "-t", commit).trim()).toBe("commit");
    expect(git(dir, "for-each-ref")).toBe(refs);

    const again = await run(["init", "--book", dir, "--json"], io);
    expect(again.code).toBe(2);
    expect(
      (JSON.parse(again.stdout) as Envelope).errors.map((e) => e.code),
    ).toEqual(["INIT_TARGET_NOT_EMPTY"]);
  });

  it("criterion 4: a repository with no commit and no ref gives GIT_FAILED and no book", async () => {
    const dir = tempDir();
    git(dir, "init", "-q");
    expect(git(dir, "for-each-ref")).toBe("");
    corrupt(dir);

    await refusedInit(dir);
  });
});
