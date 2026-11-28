// Change-set path rules (NFR-14, ADR-0004 gf-arch21 item 2): book-relative
// POSIX paths only, nothing in .git, nothing the writer reserves, and no
// symbolic link on the path. Every path accepted is one git can record. The
// path goes in `file`; the message is fixed text.
import { lstatSync, realpathSync } from "node:fs";
import path from "node:path";
import type { ErrorCode } from "../codes.js";
import type { Problem } from "../result.js";

export const LEDGER_FILE = ".capdesk/ledger.jsonl";
export const LOCK_FILE = ".capdesk/lock";
/** The stale-lock break guard (ADR-0004 gf-arch21 item 4). */
export const BREAK_FILE = ".capdesk/lock.break";
const SCRATCH_DIR = ".capdesk/scratch";

// Compared in lower case: macOS and Windows file systems ignore letter case.
const RESERVED = new Set([LEDGER_FILE, LOCK_FILE, BREAK_FILE]);

/** Why the path's spelling is refused, or undefined when it is a plain relative POSIX path. */
function spellingFault(p: string): string | undefined {
  if (p === "") return "empty path";
  if (p.startsWith("/")) return "absolute path";
  if (p.includes("\\") || p.includes("\u{0}"))
    return "backslash or NUL in path";
  const segments = p.split("/");
  if (segments.some((s) => s === "" || s === "." || s === ".."))
    return "empty, '.' or '..' segment";
  const lower = p.toLowerCase();
  // git's own rule: .git in any segment (gf-arch21 rule a).
  if (lower.split("/").includes(".git")) return "path inside .git";
  if (RESERVED.has(lower) || lower.startsWith(`${SCRATCH_DIR}/`))
    return "path reserved for the writer";
  return undefined;
}

/**
 * Why the path's existing components are refused (gf-arch21 rule b): any
 * symbolic link below the book root, the final component included, wherever it
 * points; or an existing ancestor that is not a directory. Undefined when fine.
 */
function diskFault(realRoot: string, p: string): string | undefined {
  const segments = p.split("/");
  let at = realRoot;
  for (const [i, segment] of segments.entries()) {
    at = path.join(at, segment);
    let stat;
    try {
      stat = lstatSync(at);
    } catch (err) {
      if ((err as { code?: unknown }).code === "ENOENT") return undefined;
      throw err;
    }
    if (stat.isSymbolicLink()) return "symbolic link on the path";
    if (i < segments.length - 1 && !stat.isDirectory())
      return "a parent on the path is not a directory";
  }
  return undefined;
}

/** Every refused path in `paths`, in the order given (one failing check, every fault). */
export function pathProblems(
  root: string,
  paths: Iterable<string>,
): Problem<ErrorCode>[] {
  const realRoot = realpathSync(root);
  const problems: Problem<ErrorCode>[] = [];
  for (const p of paths) {
    const fault = spellingFault(p) ?? diskFault(realRoot, p);
    if (fault !== undefined) {
      problems.push({
        code: "PATH_REFUSED",
        message: `path refused: ${fault}`,
        file: p,
        hint: "use a book-relative POSIX path that stays inside the book",
      });
    }
  }
  return problems;
}
