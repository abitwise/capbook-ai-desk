// Git auto-commit (ADR-0004 step 5). git runs through execFileSync (node:util is
// banned in src/core). Every call passes --literal-pathspecs, so a file named
// `a*` or `:(glob)x` matches only itself, and an explicit --git-dir and
// --work-tree, so an inherited GIT_DIR or GIT_WORK_TREE cannot redirect it.
// Hooks and signing are the owner's and are never bypassed. Git output is
// untrusted text and is never echoed.
import { execFileSync } from "node:child_process";
import { lstatSync } from "node:fs";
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

/** Whether `git` succeeds; false on any failure (no repository: exit 128). */
function succeeds(root: string, args: readonly string[]): boolean {
  try {
    git(root, args);
    return true;
  } catch {
    return false;
  }
}

/**
 * `git init` when the book's .git is absent or not a repository (an empty
 * directory, say). init runs it before it makes .capdesk/, so a failure leaves
 * no half-made book. Any git failure is GIT_FAILED.
 */
export function gitInit(
  root: string,
): { ok: true } | { ok: false; errors: Errors } {
  if (succeeds(root, ["rev-parse", "--git-dir"])) return { ok: true };
  if (succeeds(root, ["init", "-q"])) return { ok: true };
  return {
    ok: false,
    errors: [
      {
        code: "GIT_FAILED",
        message: "git could not create the repository",
        hint: "make .git a git repository or remove it, then run init again",
      },
    ],
  };
}

/**
 * Whether the book's .git is a repository with history (ADR-0026 gf-arch21,
 * QE gap 7): any ref, or a HEAD that resolves. Read-only; a .git that is not a
 * repository has no history.
 */
export function hasHistory(root: string): boolean {
  try {
    if (git(root, ["for-each-ref", "--count=1"]).trim() !== "") return true;
  } catch {
    return false; // not a repository
  }
  return succeeds(root, ["rev-parse", "--verify", "-q", "HEAD"]);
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

/** The members of `paths` that git listed, by exact name (a dir pathspec lists its files). */
function listed(out: string, paths: string[]): Set<string> {
  const names = new Set(out.split("\u{0}"));
  return new Set(paths.filter((p) => names.has(p)));
}

function inIndex(root: string, paths: string[]): Set<string> {
  const out = git(root, ["ls-files", "-z", "--cached", "--", ...paths]);
  return listed(out, paths);
}

function inHead(root: string, paths: string[]): Set<string> {
  let out: string;
  try {
    out = git(root, [
      "ls-tree",
      "-r",
      "-z",
      "--name-only",
      "HEAD",
      "--",
      ...paths,
    ]);
  } catch {
    return new Set(); // no HEAD yet
  }
  return listed(out, paths);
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
    const paths = [...scope].sort(byCodeUnit);
    const seq = entries.at(-1)?.seq ?? 0;
    // Stage set, read before staging: on disk or in the index. The ledger is
    // always on disk. -f: no ignore rule keeps a ledgered path out (gf-arch21
    // rule d).
    const indexed = inIndex(root, paths);
    const stage = paths.filter((p) => onDisk(root, p) || indexed.has(p));
    git(root, ["add", "-A", "-f", "--", ...stage]);
    // Commit set, read after staging: in the index or in HEAD. A delete staged
    // by a failed run is in HEAD only; a path a failed run staged and that was
    // then deleted is in neither once `add` has dropped it.
    const known = new Set([...inIndex(root, paths), ...inHead(root, paths)]);
    git(root, [
      ...identityArgs(root),
      "commit",
      "-q",
      "-m",
      `capdesk: ${command}`,
      "-m",
      `Capdesk-Ledger-Seq: ${String(seq)}`,
      "--",
      ...paths.filter((p) => known.has(p)),
    ]);
    return { ok: true };
  } catch {
    return { ok: false, errors: GIT_FAILED };
  }
}
