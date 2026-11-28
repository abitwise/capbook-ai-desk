// Change-set path rules (NFR-14, ADR-0004): book-relative POSIX paths only,
// nothing outside the book root, nothing in .git, nothing the writer reserves.
// The path goes in `file`; the message is fixed text.
import { lstatSync, realpathSync } from "node:fs";
import path from "node:path";
import type { ErrorCode } from "../codes.js";
import type { Problem } from "../result.js";

export const LEDGER_FILE = ".capdesk/ledger.jsonl";
export const LOCK_FILE = ".capdesk/lock";

// Compared in lower case: macOS and Windows file systems ignore letter case.
const RESERVED = new Set([LEDGER_FILE, LOCK_FILE]);

/** Why the path's spelling is refused, or undefined when it is a plain relative POSIX path. */
function spellingFault(p: string): string | undefined {
  if (p === "") return "empty path";
  if (p.startsWith("/")) return "absolute path";
  if (p.includes("\\") || p.includes("\u{0}"))
    return "backslash or NUL in path";
  const segments = p.split("/");
  if (segments.some((s) => s === "" || s === "." || s === ".."))
    return "empty, '.' or '..' segment";
  if (segments[0]?.toLowerCase() === ".git") return "path inside .git";
  if (RESERVED.has(p.toLowerCase())) return "path reserved for the writer";
  return undefined;
}

function inside(realRoot: string, real: string): boolean {
  return real === realRoot || real.startsWith(realRoot + path.sep);
}

/** Whether the deepest existing entry on the path resolves inside the book. */
function contained(realRoot: string, root: string, p: string): boolean {
  let at = path.join(root, p);
  for (;;) {
    let exists = true;
    try {
      lstatSync(at);
    } catch {
      exists = false;
    }
    if (exists) {
      try {
        return inside(realRoot, realpathSync(at));
      } catch {
        return false; // a dangling symlink
      }
    }
    at = path.dirname(at);
  }
}

/** Every refused path in `paths`, in the order given (one failing check, every fault). */
export function pathProblems(
  root: string,
  paths: Iterable<string>,
): Problem<ErrorCode>[] {
  const realRoot = realpathSync(root);
  const problems: Problem<ErrorCode>[] = [];
  for (const p of paths) {
    const fault =
      spellingFault(p) ??
      (contained(realRoot, root, p) ? undefined : "path leads out of the book");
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
