// CAP-064 T3 (QE G4): a change-set path spelled with U+0130 (LATIN CAPITAL
// LETTER I WITH DOT ABOVE) must never write into `.git`. On a case-folding
// volume (macOS APFS default) the OS may treat `.gİt` as `.git`. The test runs
// and asserts on every leg: no skip, no todo. On Linux it passes before and
// after this ticket (outcome i): it is evidence, not a red-first unit test.
// On macOS a plain `if` first proves the volume folds case, so a pass means
// something there.
import { execFileSync } from "node:child_process";
import { lstatSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { expect, it } from "vitest";
import {
  applyChanges,
  type WriteContext,
} from "../../../src/core/book/writer.js";
import { git, HOST, makeBook, NOW, snapshot } from "../../helpers/book.js";

const ctx: WriteContext = {
  command: "test dotgit",
  profile: "interactive",
  run: null,
  now: NOW,
  pid: process.pid,
  host: HOST,
};

const SPELLING = `.g${String.fromCodePoint(0x130)}t/config`;
const BYTES = new TextEncoder().encode("[core]\n\tbare = true\n");

it("a U+0130 spelling of .git/config never changes .git/config (G4, every leg)", () => {
  const root = makeBook();
  if (process.platform === "darwin") {
    // The volume must fold case, or a pass proves nothing.
    const probe = path.join(root, "CaseProbe");
    writeFileSync(probe, "probe\n");
    try {
      lstatSync(path.join(root, "caseprobe"));
    } catch {
      throw new Error(
        "the volume does not fold case: this leg proves nothing about U+0130 (BLOCKED, report to Security/NFR)",
      );
    } finally {
      rmSync(probe, { force: true });
    }
  }
  const dotGitConfig = path.join(root, ".git/config");
  const before = readFileSync(dotGitConfig);
  const beforeBook = snapshot(root);

  const result = applyChanges(root, ctx, () => new Map([[SPELLING, BYTES]]));

  // Never into .git, whichever outcome.
  expect(readFileSync(dotGitConfig).equals(before)).toBe(true);
  if (result.ok) {
    // (i) the path is a distinct, ordinary file: committed under its own name.
    expect(git(root, "status", "--porcelain")).toBe("");
    const tree = execFileSync(
      "git",
      ["-C", root, "ls-tree", "-r", "-z", "--name-only", "HEAD"],
      { encoding: "buffer" },
    );
    const names = tree
      .toString("utf8")
      .split("\0")
      .filter((name) => name !== "");
    expect(names).toContain(SPELLING);
  } else {
    // (ii) refused, and the book is unchanged.
    expect(result.errors).toMatchObject([
      { code: "PATH_REFUSED", file: SPELLING },
    ]);
    expect(result.errors).toHaveLength(1);
    expect(snapshot(root)).toEqual(beforeBook);
  }
});
