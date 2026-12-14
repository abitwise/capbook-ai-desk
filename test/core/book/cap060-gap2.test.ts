// CAP-060 Gap 2 (criteria 1, 2 and 10 (a) to (d)); ADR-0004 (cap-060-arch).
// A ledgered file `d` is deleted while the commit fails, then `d/x` is
// written. The commit set leaves out the deleted path that is a directory on
// disk, so the recovering commit lands; the check after the commit and
// doctor's UNCOMMITTED pass a tree at `d` only when every record under it is a
// ledgered write. Hooks are POSIX sh, as test/core/book/cap104-qe.test.ts makes them.
import {
  chmodSync,
  existsSync,
  mkdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { run } from "../../../src/cli/main.js";
import { applyChanges } from "../../../src/core/book/writer.js";
import { commitCount, git, HOST, makeBook, NOW } from "../../helpers/book.js";

/** The commit-failed pair (CAP-007 criterion 7). */
const FIRST = {
  code: "GIT_FAILED",
  message: "git could not commit the change",
  hint: "files and ledger are consistent; the next successful write commits them",
};
/** The gf-arch67 pair. */
const PAIR = {
  code: "GIT_FAILED",
  message: "git could not confirm that the commit matches the ledger",
  hint: "a file may have changed while capdesk committed it; run capdesk doctor",
};
const ID = ["-c", "user.name=t", "-c", "user.email=t@t.invalid"];

function write(root: string, files: Record<string, string | null>) {
  return applyChanges(
    root,
    {
      command: "test write",
      profile: "interactive",
      run: null,
      now: NOW,
      pid: process.pid,
      host: HOST,
    },
    () =>
      new Map(
        Object.entries(files).map(([p, v]) => [
          p,
          v === null ? null : new TextEncoder().encode(v),
        ]),
      ),
  );
}

function hookFile(root: string): string {
  return path.join(root, ".git", "hooks", "pre-commit");
}

function preCommit(root: string, body: string): void {
  const file = hookFile(root);
  mkdirSync(path.dirname(file), { recursive: true });
  writeFileSync(file, `#!/bin/sh\nset -e\ncd '${root}'\n${body}`);
  chmodSync(file, 0o755);
}

async function doctorList(root: string): Promise<string[]> {
  const r = await run(["doctor", "--book", root, "--json"], {
    now: new Date(NOW),
    env: {},
    cwd: "/",
    host: HOST,
    pid: process.pid,
  });
  return (
    JSON.parse(r.stdout) as { errors: { code: string; file?: string }[] }
  ).errors.map((e) => `${e.code}:${e.file ?? ""}`);
}

async function uncommitted(root: string): Promise<string[]> {
  return (await doctorList(root)).filter((e) => e.startsWith("UNCOMMITTED:"));
}

/** HEAD's tree, recursive: "<type> <path>" per record. */
function headTree(root: string): string[] {
  return git(root, "ls-tree", "-r", "--full-tree", "HEAD")
    .split("\n")
    .filter((l) => l !== "")
    .map((l) => {
      const [meta = "", name = ""] = l.split("\t");
      return `${meta.split(" ")[1] ?? ""} ${name}`;
    });
}

/**
 * Criterion 1's start: `d` written and committed, its delete refused by a
 * pre-commit hook (exit 1, GIT_FAILED), the hook removed. `before` runs first.
 */
function failedDelete(before?: (root: string) => void): string {
  const root = makeBook();
  before?.(root);
  expect(write(root, { d: "d\n" }).ok).toBe(true);
  preCommit(root, "exit 1\n");
  const commits = commitCount(root);
  expect(write(root, { d: null })).toEqual({
    ok: false,
    errors: [FIRST],
    warnings: [],
  });
  expect(commitCount(root)).toBe(commits);
  rmSync(hookFile(root));
  return root;
}

/** Criterion 1's recovering write of `d/x`: exit 0, one commit. */
function recover(root: string): void {
  const commits = commitCount(root);
  expect(write(root, { "d/x": "x\n" })).toMatchObject({ ok: true });
  expect(commitCount(root)).toBe(commits + 1);
}

describe("CAP-060 Gap 2: a deleted file that became a directory", () => {
  it("criterion 1: the recovering write and the next 3 each commit once; doctor lists 0 UNCOMMITTED", async () => {
    const root = failedDelete();
    recover(root);
    const tree = headTree(root);
    expect(tree).toContain("blob d/x");
    expect(tree.some((r) => r.endsWith(" d"))).toBe(false);
    expect(git(root, "status", "--porcelain")).toBe("");
    expect(await uncommitted(root)).toEqual([]);

    for (const [p, v] of [
      ["d/y", "y\n"],
      ["e", "e\n"],
      ["d/x", "x2\n"],
    ] as const) {
      const commits = commitCount(root);
      expect(write(root, { [p]: v })).toMatchObject({ ok: true });
      expect(commitCount(root)).toBe(commits + 1);
      expect(await uncommitted(root)).toEqual([]);
    }
    expect(git(root, "show", "HEAD:d/x")).toBe("x2\n");
  });

  it("criterion 2: an untracked and an ignored owner file under d/ are never staged or committed", () => {
    const root = failedDelete();
    mkdirSync(path.join(root, "d"));
    writeFileSync(path.join(root, "d", "notes.txt"), "owner notes\n");
    writeFileSync(path.join(root, "d", "cache.tmp"), "owner cache\n");
    writeFileSync(path.join(root, ".git", "info", "exclude"), "cache.tmp\n");
    recover(root);
    const tree = git(root, "ls-tree", "-r", "--name-only", "HEAD");
    const files = git(root, "ls-files");
    for (const p of ["d/notes.txt", "d/cache.tmp"]) {
      expect(tree.split("\n")).not.toContain(p);
      expect(files.split("\n")).not.toContain(p);
    }
    expect(readFileSync(path.join(root, "d", "notes.txt"), "utf8")).toBe(
      "owner notes\n",
    );
    expect(readFileSync(path.join(root, "d", "cache.tmp"), "utf8")).toBe(
      "owner cache\n",
    );
  });
});

describe("CAP-060 criterion 10: the limits of the (cap-060-arch) rule", () => {
  it("(a) a hook adds the unledgered d/u: the commit lands, the pair; doctor lists UNCOMMITTED at d only", async () => {
    const root = failedDelete();
    preCommit(root, "printf 'u\\n' > d/u\ngit add -f -- d/u\n");
    const commits = commitCount(root);
    expect(write(root, { "d/x": "x\n" })).toEqual({
      ok: false,
      errors: [PAIR],
      warnings: [],
    });
    expect(commitCount(root)).toBe(commits + 1);
    const tree = headTree(root);
    expect(tree).toContain("blob d/x");
    expect(tree).toContain("blob d/u");
    rmSync(hookFile(root));
    expect(await uncommitted(root)).toEqual(["UNCOMMITTED:d"]);
  });

  it("(b) the owner commits d/notes.txt by hand: doctor lists UNCOMMITTED at d", async () => {
    const root = failedDelete();
    recover(root);
    expect(await uncommitted(root)).toEqual([]);
    writeFileSync(path.join(root, "d", "notes.txt"), "notes\n");
    git(root, "add", "-f", "--", "d/notes.txt");
    git(root, ...ID, "commit", "-q", "-m", "hand");
    expect(await uncommitted(root)).toEqual(["UNCOMMITTED:d"]);
  });

  it("(c) a refused delete of d/x: GIT_FAILED, HEAD keeps d/x, doctor lists UNCOMMITTED at d and d/x", async () => {
    const root = failedDelete();
    recover(root);
    preCommit(root, "exit 1\n");
    expect(write(root, { "d/x": null })).toEqual({
      ok: false,
      errors: [FIRST],
      warnings: [],
    });
    expect(git(root, "show", "HEAD:d/x")).toBe("x\n");
    rmSync(hookFile(root));
    expect(await uncommitted(root)).toEqual([
      "UNCOMMITTED:d",
      "UNCOMMITTED:d/x",
    ]);
  });

  it("(d) a hand-committed sibling dd does not count under d: the recovering write exits 0, 0 UNCOMMITTED", async () => {
    const root = failedDelete((r) => {
      writeFileSync(path.join(r, "dd"), "sibling\n");
      git(r, "add", "-f", "--", "dd");
      git(r, ...ID, "commit", "-q", "-m", "hand dd");
    });
    recover(root);
    expect(git(root, "cat-file", "-t", "HEAD:dd").trim()).toBe("blob");
    expect(existsSync(path.join(root, "dd"))).toBe(true);
    expect(await uncommitted(root)).toEqual([]);
  });
});
