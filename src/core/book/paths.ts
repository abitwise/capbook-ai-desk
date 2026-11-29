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
export const SCRATCH_DIR = ".capdesk/scratch";

// The path itself and everything under it is the writer's (rule c, item 4).
const RESERVED = [LEDGER_FILE, LOCK_FILE, BREAK_FILE, SCRATCH_DIR];

/**
 * Code points git's is_hfs_dotgit ignores (HFS+ drops them from names):
 * U+200C to U+200F, U+202A to U+202E, U+206A to U+206F and U+FEFF.
 */
function ignorable(cp: number): boolean {
  return (
    (cp >= 0x200c && cp <= 0x200f) ||
    (cp >= 0x202a && cp <= 0x202e) ||
    (cp >= 0x206a && cp <= 0x206f) ||
    cp === 0xfeff
  );
}

/**
 * One segment as a case-folding disk may see it (Security R2): ignorable code
 * points removed, then upper- and lower-cased, which maps U+017F to `s` and
 * U+212A to `k`.
 */
function fold(segment: string): string {
  let kept = "";
  for (const ch of segment) {
    if (!ignorable(ch.codePointAt(0) ?? 0)) kept += ch;
  }
  return kept.toUpperCase().toLowerCase();
}

/** A folded segment as NTFS names it (git's is_ntfs_dotgit): cut at `:`, trailing dots and spaces dropped. */
function ntfsName(folded: string): string {
  const colon = folded.indexOf(":");
  const name = colon === -1 ? folded : folded.slice(0, colon);
  return name.replace(/[. ]+$/, "");
}

/** Why the path's spelling is refused, or undefined when it is a plain relative POSIX path. */
export function spellingFault(p: string): string | undefined {
  if (p === "") return "empty path";
  if (p.startsWith("/")) return "absolute path";
  if (p.includes("\\") || p.includes(String.fromCodePoint(0)))
    return "backslash or NUL in path";
  const segments = p.split("/");
  if (segments.some((s) => s === "" || s === "." || s === ".."))
    return "empty, '.' or '..' segment";
  const names = segments.map((s) => ntfsName(fold(s)));
  // git's own rule: .git (or its NTFS short name) in any segment (gf-arch21 rule a).
  if (names.some((n) => n === ".git" || n === "git~1"))
    return "path inside .git";
  const folded = names.join("/");
  if (RESERVED.some((r) => folded === r || folded.startsWith(`${r}/`)))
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
