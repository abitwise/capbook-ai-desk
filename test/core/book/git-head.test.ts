// CAP-008 fix round, gap 4 (Tech Lead amendment 78ba28ac, T4-A; ADR-0004
// gf-arch24 item 5): a readable repository whose HEAD resolves to an id that is
// not a commit is "failed", never "unborn". Real git on synthetic temp books.
import { rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { headState } from "../../../src/core/book/git.js";
import { git, makeBook, tempDir } from "../../helpers/book.js";
import { doctorJson } from "../../helpers/doctor.js";

const TIMEOUT = 30_000;

/** A book whose HEAD commit object (loose, as the writer made it) is deleted. */
function lostCommit(): string {
  const root = makeBook();
  const id = git(root, "rev-parse", "HEAD").trim();
  rmSync(path.join(root, ".git/objects", id.slice(0, 2), id.slice(2)));
  return root;
}

describe("headState: a HEAD that resolves to no commit is failed (QE gap 4)", () => {
  it("gives failed when HEAD's commit object is lost", () => {
    expect(headState(lostCommit())).toEqual({ state: "failed" });
  });

  it("gives failed for a detached HEAD of 40 zeros", () => {
    const root = makeBook();
    writeFileSync(path.join(root, ".git/HEAD"), `${"0".repeat(40)}\n`);
    expect(headState(root)).toEqual({ state: "failed" });
  });

  it("gives failed for a detached HEAD naming a tree", () => {
    const root = makeBook();
    const tree = git(root, "rev-parse", "HEAD^{tree}").trim();
    writeFileSync(path.join(root, ".git/HEAD"), `${tree}\n`);
    expect(headState(root)).toEqual({ state: "failed" });
  });

  it("gives unborn for a fresh git init", () => {
    const root = tempDir();
    git(root, "init", "-q");
    expect(headState(root)).toEqual({ state: "unborn" });
  });

  it("accepted residual (Orchestrator 7702dfdf): a branch ref holding garbage reads as unborn", () => {
    const root = makeBook();
    const ref = git(root, "symbolic-ref", "HEAD").trim();
    writeFileSync(path.join(root, ".git", ref), "garbage\n");
    expect(headState(root)).toEqual({ state: "unborn" });
  });
});

describe("doctor on a lost HEAD commit (QE gap 4)", () => {
  it(
    "gives exit 1 and exactly 1 GIT_FAILED, with no UNCOMMITTED and no CHAIN_BROKEN",
    () => {
      const r = doctorJson(lostCommit());
      expect(r.code).toBe(1);
      expect(r.errors).toEqual([
        {
          code: "GIT_FAILED",
          message: "git could not read the book's repository",
          hint: "check that git is installed and that .git is a git repository; the git checks were skipped",
        },
      ]);
    },
    TIMEOUT,
  );
});
