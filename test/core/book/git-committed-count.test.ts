// CAP-088 (folded into CAP-009 C1-T0): the commit step counts HEAD's ledger
// entries past Node's 1 MiB execFileSync default, so a capdesk commit holds only
// the ledger and the paths of entries not yet in HEAD. Synthetic books in temp
// dirs; the big ledger is built with the core's own makeEntry and appendEntry.
import { mkdirSync, statSync, writeFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  commitBook,
  committedCount,
  gitInit,
  parseBlobSize,
} from "../../../src/core/book/git.js";
import {
  appendEntry,
  bareSha256,
  makeEntry,
  readLedger,
  type LedgerFile,
} from "../../../src/core/book/ledger.js";
import { git, tempDir } from "../../helpers/book.js";

const LEDGER = ".capdesk/ledger.jsonl";
const AT = "2026-11-30T12:00:00.000Z";

function repo(): string {
  const root = tempDir();
  mkdirSync(path.join(root, ".capdesk"));
  gitInit(root);
  return root;
}

function append(root: string, files: LedgerFile[]): void {
  const entry = makeEntry(readLedger(root).at(-1), {
    at: AT,
    command: "test write",
    profile: "interactive",
    run: null,
    files,
  });
  appendEntry(root, entry);
}

function writeFile(root: string, p: string, text: string): LedgerFile {
  mkdirSync(path.dirname(path.join(root, p)), { recursive: true });
  writeFileSync(path.join(root, p), text);
  return { op: "write", path: p, sha256: bareSha256(text) };
}

function commitAll(root: string): void {
  git(root, "add", "-A");
  git(
    root,
    "-c",
    "user.name=t",
    "-c",
    "user.email=t@t.invalid",
    "commit",
    "-q",
    "-m",
    "fixture",
  );
}

/**
 * A big book: entry 1 writes unknowns.yaml, then `extra` entries of 100 listed
 * paths whose names are about 200 characters (not on disk), so HEAD's ledger is
 * over 1048576 bytes. HEAD equals the disk. Returns the entry count.
 */
function bigBook(root: string, extra = 40): number {
  append(root, [writeFile(root, "unknowns.yaml", "unknowns: []\n")]);
  for (let e = 0; e < extra; e++) {
    const files: LedgerFile[] = [];
    for (let i = 0; i < 100; i++) {
      const name = `big/${String(e).padStart(3, "0")}-${String(i).padStart(3, "0")}-${"n".repeat(190)}.txt`;
      files.push({ op: "write", path: name, sha256: bareSha256(name) });
    }
    files.sort((a, b) => (a.path < b.path ? -1 : 1));
    append(root, files);
  }
  commitAll(root);
  expect(statSync(path.join(root, LEDGER)).size).toBeGreaterThan(1048576);
  return extra + 1;
}

describe("parseBlobSize (ADR-0004 gf-arch52 rule f step 2)", () => {
  it("accepts ASCII digits with an optional LF, and nothing else", () => {
    const enc = (s: string) => new TextEncoder().encode(s);
    expect(parseBlobSize(enc("0"))).toBe(0);
    expect(parseBlobSize(enc("1048577\n"))).toBe(1048577);
    expect(parseBlobSize(enc("9007199254740991\n"))).toBe(9007199254740991);
    for (const bad of [
      "",
      "\n",
      " 1\n",
      "1 \n",
      "1\n\n",
      "1\r\n",
      "-1\n",
      "+1",
      "1e3",
      "0x10",
      "9007199254740992",
      "１",
    ]) {
      expect(parseBlobSize(enc(bad))).toBeUndefined();
    }
  });
});

describe("committedCount past 1 MiB (CAP-088)", () => {
  it("88-1: counts exactly n entries of a HEAD ledger over 1048576 bytes", () => {
    const root = repo();
    const n = bigBook(root);
    expect(committedCount(root)).toBe(n);
  }, 120_000);

  it("88-1: gives 0 with no HEAD, and with a HEAD that holds no ledger", () => {
    const root = repo();
    append(root, [writeFile(root, "a.txt", "a\n")]);
    expect(committedCount(root)).toBe(0);
    writeFileSync(path.join(root, "other.txt"), "x\n");
    git(root, "add", "other.txt");
    git(
      root,
      "-c",
      "user.name=t",
      "-c",
      "user.email=t@t.invalid",
      "commit",
      "-q",
      "-m",
      "no ledger",
    );
    expect(committedCount(root)).toBe(0);
  });

  it("88-2: a commit for 1 new entry on a big book holds only the ledger and its paths; a hand edit stays out", () => {
    const root = repo();
    const started = Date.now();
    bigBook(root);
    append(root, [writeFile(root, "new.txt", "new\n")]);
    writeFileSync(path.join(root, "unknowns.yaml"), "unknowns: [edited]\n");
    expect(commitBook(root, "test", readLedger(root))).toEqual({ ok: true });
    const changed = git(root, "show", "--name-only", "--format=", "HEAD")
      .split("\n")
      .filter((l) => l !== "");
    expect(changed).toEqual([LEDGER, "new.txt"]);
    expect(git(root, "status", "--porcelain", "--", "unknowns.yaml")).toBe(
      " M unknowns.yaml\n",
    );
    // The measured fixture time, for the engineer's note (not an assertion).
    console.log(
      `CAP-088 fixture and commit: ${String(Date.now() - started)} ms`,
    );
  }, 120_000);

  it("88-3: on a small book the commit holds the same paths as before", () => {
    const root = repo();
    append(root, [writeFile(root, "unknowns.yaml", "unknowns: []\n")]);
    commitAll(root);
    append(root, [writeFile(root, "new.txt", "new\n")]);
    writeFileSync(path.join(root, "unknowns.yaml"), "unknowns: [edited]\n");
    expect(commitBook(root, "test", readLedger(root))).toEqual({ ok: true });
    const changed = git(root, "show", "--name-only", "--format=", "HEAD")
      .split("\n")
      .filter((l) => l !== "");
    expect(changed).toEqual([LEDGER, "new.txt"]);
    expect(committedCount(root)).toBe(2);
  });
});
