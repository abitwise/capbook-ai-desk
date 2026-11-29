// Shared helpers for book tests (CAP-007): temp dirs, before/after snapshots and
// git probes. Git runs through execFileSync against the temp repository only.
import { execFileSync } from "node:child_process";
import {
  mkdtempSync,
  readdirSync,
  readFileSync,
  readlinkSync,
  realpathSync,
  rmSync,
} from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { createHash } from "node:crypto";
import { afterEach } from "vitest";
import { initBook } from "../../src/core/book/init.js";

const made: string[] = [];

/** A fresh temp dir, through realpath (macOS /var is /private/var); removed after each test. */
export function tempDir(): string {
  const dir = realpathSync(mkdtempSync(path.join(tmpdir(), "capdesk-book-")));
  made.push(dir);
  return dir;
}

afterEach(() => {
  for (const dir of made.splice(0))
    rmSync(dir, { recursive: true, force: true });
});

/** Runs git in `dir`; returns stdout. */
export function git(dir: string, ...args: string[]): string {
  return execFileSync("git", ["-C", dir, ...args], {
    encoding: "utf8",
    stdio: ["ignore", "pipe", "pipe"],
  });
}

/** The commit count on HEAD, 0 when there is no commit. */
export function commitCount(dir: string): number {
  try {
    return Number(git(dir, "rev-list", "--count", "HEAD").trim());
  } catch {
    return 0;
  }
}

function headOf(dir: string): string | null {
  try {
    return git(dir, "rev-parse", "HEAD").trim();
  } catch {
    return null;
  }
}

function walk(root: string, rel: string, out: Map<string, string>): void {
  for (const entry of readdirSync(path.join(root, rel), {
    withFileTypes: true,
  })) {
    const child = rel === "" ? entry.name : `${rel}/${entry.name}`;
    if (child === ".git") continue;
    if (entry.isSymbolicLink()) {
      out.set(child, `symlink:${readlinkSync(path.join(root, child))}`);
    } else if (entry.isDirectory()) {
      out.set(`${child}/`, "dir");
      walk(root, child, out);
    } else {
      const bytes = readFileSync(path.join(root, child));
      out.set(child, createHash("sha256").update(bytes).digest("hex"));
    }
  }
}

export interface Snapshot {
  files: Record<string, string>;
  head: string | null;
  commits: number;
}

/** sha256 of every file outside .git (and every dir), plus HEAD and the commit count. */
export function snapshot(dir: string): Snapshot {
  const files = new Map<string, string>();
  walk(dir, "", files);
  return {
    files: Object.fromEntries([...files].sort(([a], [b]) => (a < b ? -1 : 1))),
    head: headOf(dir),
    commits: commitCount(dir),
  };
}

export const NOW = "2026-11-28T12:00:00.000Z";
export const HOST = "test-host";

/** A fresh book made by init in-process with fixed now and host. */
export function makeBook(dispatch?: string): string {
  const root = tempDir();
  const result = initBook({
    book: root,
    dispatch,
    profile: "interactive",
    now: NOW,
    pid: process.pid,
    host: HOST,
  });
  if (!result.ok) throw new Error(`makeBook: ${result.errors[0].code}`);
  return root;
}

/** The ledger lines, parsed. */
export function ledger(dir: string): Record<string, unknown>[] {
  return readFileSync(path.join(dir, ".capdesk/ledger.jsonl"), "utf8")
    .split("\n")
    .filter((line) => line !== "")
    .map((line) => JSON.parse(line) as Record<string, unknown>);
}
