import { mkdirSync, symlinkSync, writeFileSync } from "node:fs";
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
    // gf-arch21 rule a: .git in any segment; rule c and item 4: writer-reserved.
    "sub/.git/config",
    "sub/.GIT/x",
    "a/.git",
    ".capdesk/scratch/x",
    ".CAPDESK/Scratch/y",
    ".capdesk/lock.break",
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

  // Planned contract change (ADR-0004 gf-arch21 rule b): this case allowed
  // in/x before; git refuses a path beyond a symlink, so the writer does too.
  it("refuses a path through a symlink to a dir inside the book", () => {
    const root = tempDir();
    mkdirSync(path.join(root, "real"));
    symlinkSync(path.join(root, "real"), path.join(root, "in"));
    expect(pathProblems(root, ["in/x"])).toEqual([
      expect.objectContaining({
        code: "PATH_REFUSED",
        file: "in/x",
        message: "path refused: symbolic link on the path",
      }),
    ]);
  });

  it("refuses a final component that is a symlink inside the book", () => {
    const root = tempDir();
    writeFileSync(path.join(root, "real"), "x");
    symlinkSync(path.join(root, "real"), path.join(root, "f"));
    expect(pathProblems(root, ["f"])).toEqual([
      expect.objectContaining({ code: "PATH_REFUSED", file: "f" }),
    ]);
  });

  it("refuses a path whose existing parent is a file", () => {
    const root = tempDir();
    writeFileSync(path.join(root, "f"), "x");
    expect(pathProblems(root, ["f/x", "f/y/z"])).toEqual([
      expect.objectContaining({ code: "PATH_REFUSED", file: "f/x" }),
      expect.objectContaining({ code: "PATH_REFUSED", file: "f/y/z" }),
    ]);
  });

  it("allows a book root reached through a symlink (the rule starts at realpath(root))", () => {
    const real = tempDir();
    mkdirSync(path.join(real, "d"));
    const link = path.join(tempDir(), "book");
    symlinkSync(real, link);
    expect(pathProblems(link, ["d/x", "new/y"])).toEqual([]);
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
        ".capdesk/scratchy",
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
