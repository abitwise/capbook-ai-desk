// Git auto-commit (ADR-0004 step 5). git runs through execFileSync (node:util is
// banned in src/core). Every call passes --literal-pathspecs, so a file named
// `a*` or `:(glob)x` matches only itself, and an explicit --git-dir and
// --work-tree, so an inherited GIT_DIR or GIT_WORK_TREE cannot redirect it.
// Hooks and signing are the owner's and are never bypassed. Git output is
// untrusted text and is never echoed.
import { execFileSync } from "node:child_process";
import { existsSync, lstatSync } from "node:fs";
import path from "node:path";
import { byCodeUnit } from "../model/order.js";
import type { Errors } from "../result.js";
import type { LedgerEntry } from "./ledger.js";
import { LEDGER_FILE } from "./paths.js";

const FALLBACK_IDENTITY = {
  "user.name": "capdesk",
  "user.email": "capdesk@localhost.invalid",
} as const;

export const GIT_FAILED: Errors = [
  {
    code: "GIT_FAILED",
    message: "git could not commit the change",
    hint: "files and ledger are consistent; the next successful write commits them",
  },
];

function git(root: string, args: readonly string[]): string {
  return execFileSync(
    "git",
    [
      "--literal-pathspecs",
      `--git-dir=${path.join(root, ".git")}`,
      `--work-tree=${root}`,
      ...args,
    ],
    { cwd: root, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] },
  );
}

/** `git init` when the book has no .git yet. */
export function gitInit(root: string): void {
  if (!existsSync(path.join(root, ".git"))) git(root, ["init", "-q"]);
}

/** The number of ledger entries in HEAD; 0 with no HEAD or no ledger in it. */
function committedCount(root: string): number {
  let text: string;
  try {
    text = git(root, ["show", `HEAD:${LEDGER_FILE}`]);
  } catch {
    return 0;
  }
  return text.split("\n").filter((line) => line !== "").length;
}

/** `-c` pairs for each identity key the owner has not configured. */
function identityArgs(root: string): string[] {
  const args: string[] = [];
  for (const [key, value] of Object.entries(FALLBACK_IDENTITY)) {
    try {
      git(root, ["config", "--get", key]);
    } catch {
      args.push("-c", `${key}=${value}`);
    }
  }
  return args;
}

function onDisk(root: string, p: string): boolean {
  try {
    lstatSync(path.join(root, p));
    return true;
  } catch {
    return false;
  }
}

/**
 * The paths git can record: on disk, or known to the index or HEAD. A path
 * written and then deleted before any commit is known to neither and drops out.
 */
function recordable(root: string, paths: string[]): string[] {
  const missing = paths.filter((p) => !onDisk(root, p));
  if (missing.length === 0) return paths;
  const known = new Set(
    [
      git(root, ["ls-files", "-z", "--cached", "--", ...missing]),
      gitHead(root, missing),
    ].flatMap((out) => out.split("\u{0}")),
  );
  return paths.filter((p) => onDisk(root, p) || known.has(p));
}

function gitHead(root: string, paths: string[]): string {
  try {
    return git(root, [
      "ls-tree",
      "-r",
      "-z",
      "--name-only",
      "HEAD",
      "--",
      ...paths,
    ]);
  } catch {
    return ""; // no HEAD yet
  }
}

/**
 * Commits the ledger and the paths of every entry not yet in HEAD, with message
 * `capdesk: <command>` and trailer `Capdesk-Ledger-Seq: <seq>`. A pathspec
 * commit leaves the owner's other staged changes out. Any failure is GIT_FAILED.
 */
export function commitBook(
  root: string,
  command: string,
  entries: readonly LedgerEntry[],
): { ok: true } | { ok: false; errors: Errors } {
  try {
    const committed = committedCount(root);
    const scope = new Set([LEDGER_FILE]);
    for (const entry of entries) {
      if (entry.seq <= committed) continue;
      for (const file of entry.files) scope.add(file.path);
    }
    const paths = recordable(root, [...scope].sort(byCodeUnit));
    const seq = entries.at(-1)?.seq ?? 0;
    git(root, ["add", "-A", "--", ...paths]);
    git(root, [
      ...identityArgs(root),
      "commit",
      "-q",
      "-m",
      `capdesk: ${command}`,
      "-m",
      `Capdesk-Ledger-Seq: ${String(seq)}`,
      "--",
      ...paths,
    ]);
    return { ok: true };
  } catch {
    return { ok: false, errors: GIT_FAILED };
  }
}
