import { chmodSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import { commitBook, gitInit } from "../../../src/core/book/git.js";
import {
  appendEntry,
  bareSha256,
  makeEntry,
  readLedger,
  type LedgerEntry,
  type LedgerFile,
} from "../../../src/core/book/ledger.js";
import { commitCount, git, tempDir } from "../../helpers/book.js";

afterEach(() => {
  vi.unstubAllEnvs();
});

/** A git repo with a .capdesk dir and no commit. */
function repo(): string {
  const root = tempDir();
  mkdirSync(path.join(root, ".capdesk"));
  gitInit(root);
  return root;
}

/** Writes the files, appends one ledger entry for them, returns every entry. */
function record(
  root: string,
  files: Record<string, string | null>,
): LedgerEntry[] {
  const listed: LedgerFile[] = [];
  for (const [p, text] of Object.entries(files)) {
    if (text === null) {
      rmSync(path.join(root, p), { force: true });
      listed.push({ op: "delete", path: p, sha256: null });
    } else {
      mkdirSync(path.dirname(path.join(root, p)), { recursive: true });
      writeFileSync(path.join(root, p), text);
      listed.push({ op: "write", path: p, sha256: bareSha256(text) });
    }
  }
  const entry = makeEntry(readLedger(root).at(-1), {
    at: "2026-11-28T12:00:00.000Z",
    command: "test write",
    profile: "interactive",
    run: null,
    files: listed,
  });
  appendEntry(root, entry);
  return readLedger(root);
}

const committedFiles = (root: string) =>
  git(root, "show", "--name-only", "--format=", "HEAD")
    .split("\n")
    .filter((l) => l !== "");

describe("git auto-commit (ADR-0004 step 5)", () => {
  it("commits with subject capdesk: <command> and the Capdesk-Ledger-Seq trailer", () => {
    const root = repo();
    expect(commitBook(root, "test write", record(root, { a: "1" }))).toEqual({
      ok: true,
    });
    expect(git(root, "log", "-1", "--format=%s").trim()).toBe(
      "capdesk: test write",
    );
    expect(
      git(
        root,
        "log",
        "-1",
        "--format=%(trailers:key=Capdesk-Ledger-Seq,valueonly)",
      ).trim(),
    ).toBe("1");
  });

  it("falls back to the capdesk identity when none is configured", () => {
    const root = repo();
    commitBook(root, "test write", record(root, { a: "1" }));
    expect(git(root, "log", "-1", "--format=%an <%ae>").trim()).toBe(
      "capdesk <capdesk@localhost.invalid>",
    );
  });

  it("uses a repo-local identity when one is set", () => {
    const root = repo();
    git(root, "config", "user.name", "Owner Example");
    git(root, "config", "user.email", "owner@example.invalid");
    commitBook(root, "test write", record(root, { a: "1" }));
    expect(git(root, "log", "-1", "--format=%an <%ae>").trim()).toBe(
      "Owner Example <owner@example.invalid>",
    );
  });

  it("matches pathspecs literally: an untracked ab stays out of a commit of a*", () => {
    const root = repo();
    writeFileSync(path.join(root, "ab"), "out of band");
    commitBook(root, "test write", record(root, { "a*": "1" }));
    expect(committedFiles(root)).toEqual([".capdesk/ledger.jsonl", "a*"]);
  });

  it("leaves the owner's other staged changes out", () => {
    const root = repo();
    writeFileSync(path.join(root, "staged"), "owner");
    git(root, "add", "staged");
    commitBook(root, "test write", record(root, { a: "1" }));
    expect(committedFiles(root)).toEqual([".capdesk/ledger.jsonl", "a"]);
    expect(git(root, "diff", "--cached", "--name-only").trim()).toBe("staged");
  });

  it("commits into the book even when GIT_DIR points at another repository", () => {
    const root = repo();
    const other = repo();
    vi.stubEnv("GIT_DIR", path.join(other, ".git"));
    vi.stubEnv("GIT_WORK_TREE", other);
    const result = commitBook(root, "test write", record(root, { a: "1" }));
    vi.unstubAllEnvs();
    expect(result).toEqual({ ok: true });
    expect(commitCount(root)).toBe(1);
    expect(commitCount(other)).toBe(0);
  });

  it("commits every entry not yet in HEAD, and a delete", () => {
    const root = repo();
    commitBook(root, "test write", record(root, { a: "1", b: "2" }));
    record(root, { c: "3" }); // commit skipped, as after a failure
    const entries = record(root, { a: null });
    expect(commitBook(root, "test write", entries)).toEqual({ ok: true });
    expect(committedFiles(root)).toEqual([".capdesk/ledger.jsonl", "a", "c"]);
    expect(git(root, "ls-files").split("\n").filter(Boolean)).toEqual([
      ".capdesk/ledger.jsonl",
      "b",
      "c",
    ]);
  });

  it("drops a path written and deleted before any commit", () => {
    const root = repo();
    record(root, { n: "1" });
    const entries = record(root, { n: null, m: "2" });
    expect(commitBook(root, "test write", entries)).toEqual({ ok: true });
    expect(committedFiles(root)).toEqual([".capdesk/ledger.jsonl", "m"]);
  });

  it("gives GIT_FAILED, echoing nothing from git, when a hook refuses", () => {
    const root = repo();
    const hook = path.join(root, ".git/hooks/pre-commit");
    writeFileSync(hook, "#!/bin/sh\necho hook-secret-output >&2\nexit 1\n");
    chmodSync(hook, 0o755);
    const result = commitBook(root, "test write", record(root, { a: "1" }));
    expect(result).toMatchObject({
      ok: false,
      errors: [{ code: "GIT_FAILED" }],
    });
    expect(JSON.stringify(result)).not.toContain("hook-secret");
    expect(commitCount(root)).toBe(0);
  });

  it("gives GIT_FAILED when the book has no repository", () => {
    const root = tempDir();
    mkdirSync(path.join(root, ".capdesk"));
    expect(
      commitBook(root, "test write", record(root, { a: "1" })),
    ).toMatchObject({
      ok: false,
      errors: [{ code: "GIT_FAILED" }],
    });
  });
});
