import { mkdirSync, symlinkSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { pathProblems } from "../../../src/core/book/paths.js";
import { tempDir } from "../../helpers/book.js";

describe("change-set paths (NFR-14)", () => {
  it.each([
    "../x",
    "a/../../x",
    "a/..",
    "/etc/x",
    "a\\b",
    "a\u{0}b",
    "a//b",
    "./a",
    "a/",
    "",
    ".git/hooks/pre-commit",
    ".GIT/config",
    ".git",
    ".capdesk/lock",
    ".capdesk/ledger.jsonl",
    ".CAPDESK/LOCK",
  ])("refuses %j, naming it", (p) => {
    const root = tempDir();
    expect(pathProblems(root, [p])).toEqual([
      expect.objectContaining({ code: "PATH_REFUSED", file: p }),
    ]);
  });

  it("refuses a path through a symlink to a dir outside the book", () => {
    const root = tempDir();
    const outside = tempDir();
    symlinkSync(outside, path.join(root, "out"));
    expect(pathProblems(root, ["out/x", "out/deep/x"])).toEqual([
      expect.objectContaining({ code: "PATH_REFUSED", file: "out/x" }),
      expect.objectContaining({ code: "PATH_REFUSED", file: "out/deep/x" }),
    ]);
  });

  it("refuses a target that is itself a symlink out of the book, or dangling", () => {
    const root = tempDir();
    const outside = tempDir();
    symlinkSync(path.join(outside, "f"), path.join(root, "f"));
    expect(pathProblems(root, ["f"])).toEqual([
      expect.objectContaining({ code: "PATH_REFUSED", file: "f" }),
    ]);
  });

  it("allows a path through a symlink to a dir inside the book", () => {
    const root = tempDir();
    mkdirSync(path.join(root, "real"));
    symlinkSync(path.join(root, "real"), path.join(root, "in"));
    expect(pathProblems(root, ["in/x"])).toEqual([]);
  });

  it("allows plain book-relative POSIX paths, new and nested", () => {
    const root = tempDir();
    expect(
      pathProblems(root, [
        "a.yaml",
        "positions/0001-0123456789abcdef.yaml",
        ".capdesk/state.yaml",
        ".gitignore",
        "x/.git-ish",
      ]),
    ).toEqual([]);
  });

  it("lists every refused path, in the order given", () => {
    const root = tempDir();
    expect(
      pathProblems(root, ["ok", "../a", "b//c"]).map((p) => p.file),
    ).toEqual(["../a", "b//c"]);
  });
});
