// The doctor scan, shared with CAP-009 step 2a (ADR-0004 gf-arch24 items 2 and
// 3; ADR-0011 gf-arch24). It checks the chain, replays the ledger, walks the book
// and compares by the item 2 table. Only regular files at ledgered paths are
// opened (to hash them); untracked entries, the lock and the guard are listed and
// never opened. Messages and hints are fixed text; `file` is a data slot
// (ADR-0007 gf-arch24).
import type { ErrorCode } from "../codes.js";
import { byCodeUnit } from "../model/order.js";
import type { Problem } from "../result.js";
import { adoptClass } from "./adopt.js";
import { checkChain, replay } from "./chain.js";
import type { LedgerEntry } from "./ledger.js";
import { BREAK_FILE, LEDGER_FILE, LOCK_FILE, SCRATCH_DIR } from "./paths.js";
import {
  hashListedFile,
  walkBook,
  type ReadBookFileResult,
  type WalkEntry,
} from "./read.js";

/** A doctor finding; `blocking` per ADR-0011, `raw` only for a name that is not UTF-8. */
export interface Finding extends Problem<ErrorCode> {
  blocking: boolean;
  raw?: Buffer;
}

export interface ScanInput {
  /** The ledger as the book read returned it (no bound: ADR-0004 gf-arch32). */
  ledger: ReadBookFileResult;
  /**
   * HEAD's ledger blob, or null (rule f passes), or "too-short": HEAD's ledger
   * is too much longer than the disk to read (ADR-0004 gf-arch52 step 5).
   */
  headBytes: Uint8Array | null | "too-short";
  /** Paths listed in .capdesk/install.json whose bytes are unchanged. */
  installIgnored: ReadonlySet<string>;
}

export interface ScanResult {
  findings: Finding[];
  /** The intact chain's entries, or null when CHAIN_BROKEN was found. */
  chain: { entries: LedgerEntry[] } | null;
}

const CHAIN_HINT =
  "copy .capdesk/ledger.jsonl out of the book first, as it may hold entries that git lacks; then restore it from git and run capdesk doctor again";
// A hint names `capdesk ledger adopt` only where adopt can take that finding at
// that path (ADR-0011 gf-arch58 "Remedy hints").
const MODIFIED_ADOPT_HINT =
  "restore it from git, or fix any fault listed for the file, then record it with capdesk ledger adopt";
const MODIFIED_HINT =
  "restore it from git; ledger adopt cannot record a change to this file";
const MODIFIED_STRATEGY_HINT =
  "make it a readable regular file and run capdesk doctor again, or restore it from git, which discards any unrecorded edit";
const MISSING_HINT =
  "restore it from git; ledger adopt cannot record a deletion";
const OWNER_EDIT_HINT = "record the edit with capdesk ledger adopt";
const UNTRACKED_ADOPT_HINT =
  "the core manages this location: record it with capdesk ledger adopt, or move it out of the book";
const UNTRACKED_CORE_HINT =
  "the core manages this location and ledger adopt cannot record a new file here: move it out of the book, then run the command again";
const UNTRACKED_OTHER_HINT =
  "the core never reads this path: move it out of the book, or leave it";
// The BOOK_LOCKED guard hint, word for word (lock.ts, ADR-0004 gf-arch21 item 4).
const UNTRACKED_GUARD_HINT =
  "if no capdesk process is running, remove .capdesk/lock.break and run the command again";
const UNTRACKED_LOCK_HINT =
  ".capdesk/lock is not a regular file: if no capdesk process is running, remove it";

const NOT_REGULAR = "the ledgered path is not a regular file";
const TOO_SHORT =
  "the ledger is more than 67108864 bytes shorter than the ledger in git HEAD";
const UNTRACKED = "the entry is not in the ledger";
const STRATEGY = "strategy.md";

/** The ADR-0006 layout: named root files and core directories (ADR-0011 blocking set). */
const CORE_FILES = new Set([
  STRATEGY,
  "policy.yaml",
  "instruments.yaml",
  "unknowns.yaml",
  ".gitignore",
  ".gitattributes",
]);
const CORE_DIRS = [
  "policy",
  "positions",
  "imports",
  "prices",
  "reports",
  "runs",
  ".capdesk",
];

/** Whether a FILE_UNTRACKED at `file` blocks writes (ADR-0011, gf-arch24). */
function blocks(file: string): boolean {
  if (file === BREAK_FILE) return false;
  return (
    CORE_FILES.has(file) ||
    CORE_DIRS.some((d) => file === d || file.startsWith(`${d}/`))
  );
}

/** The FILE_UNTRACKED hint at `file`, chosen by path (the entry is never opened). */
export function untrackedHint(file: string): string {
  if (file === LOCK_FILE) return UNTRACKED_LOCK_HINT;
  if (file === BREAK_FILE) return UNTRACKED_GUARD_HINT;
  const cls = adoptClass(file);
  if (cls === "strategy" || cls === "prices") return UNTRACKED_ADOPT_HINT;
  return blocks(file) ? UNTRACKED_CORE_HINT : UNTRACKED_OTHER_HINT;
}

/**
 * The FILE_MODIFIED hint at `file`, chosen by path: strategy.md is to be made
 * readable (adopt then takes its edit as OWNER_EDIT; a restore discards it), the
 * config and a dated prices file (CAP-086) may be adopted once their listed
 * faults are fixed, and adopt takes no edit anywhere else.
 */
export function modifiedHint(file: string): string {
  const cls = adoptClass(file);
  if (cls === "strategy") return MODIFIED_STRATEGY_HINT;
  return cls === "config" || cls === "prices"
    ? MODIFIED_ADOPT_HINT
    : MODIFIED_HINT;
}

function chainBroken(message: string, line?: number): Finding {
  return {
    code: "CHAIN_BROKEN",
    message,
    file: LEDGER_FILE,
    ...(line === undefined ? {} : { line }),
    hint: CHAIN_HINT,
    blocking: true,
  };
}

function finding(
  code: ErrorCode,
  message: string,
  file: string,
  hint: string,
): Finding {
  return { code, message, file, hint, blocking: true };
}

/** `.git` in any letter case as the last component. */
function isDotGit(file: string): boolean {
  return file.slice(file.lastIndexOf("/") + 1).toLowerCase() === ".git";
}

/** A finding for an entry that is not at a ledgered path, or undefined for none. */
function untracked(
  entry: WalkEntry,
  installIgnored: ReadonlySet<string>,
): Finding | undefined {
  const file = entry.path;
  const lock = entry.utf8 && file === LOCK_FILE;
  if (lock && entry.kind === "file") {
    return undefined; // a live or stale lock; doctor does not judge it
  }
  if (entry.utf8 && installIgnored.has(file)) return undefined;
  let message: string;
  if (entry.errno !== undefined) {
    message =
      entry.kind === "dir"
        ? `the directory cannot be listed (${entry.errno})`
        : `the entry cannot be inspected (${entry.errno})`;
  } else if (lock) {
    message = UNTRACKED; // any other type, a directory included (gf-arch29)
  } else if (entry.kind === "dir" && !isDotGit(file)) {
    return undefined; // a directory is never a finding in itself
  } else {
    message = entry.utf8
      ? UNTRACKED
      : "the entry is not in the ledger; its name is not valid UTF-8";
  }
  return {
    code: "FILE_UNTRACKED",
    message,
    file,
    hint: untrackedHint(file),
    blocking: blocks(file),
    ...(entry.utf8 ? {} : { raw: entry.raw }),
  };
}

/**
 * The item 2 table for one ledgered write path. An entry whose lstat failed is
 * listed, so present: FILE_MODIFIED with its errno. A path below an entry that
 * carries an errno (never descended) is FILE_MISSING naming that errno.
 */
function atLedgered(
  root: string,
  file: string,
  expected: string,
  byPath: ReadonlyMap<string, WalkEntry>,
): Finding | undefined {
  const entry = byPath.get(file);
  if (entry === undefined) {
    let message = "a ledgered file is missing";
    for (let i = file.indexOf("/"); i !== -1; i = file.indexOf("/", i + 1)) {
      const errno = byPath.get(file.slice(0, i))?.errno;
      if (errno !== undefined) {
        message = `the ledgered file cannot be reached (${errno})`;
        break;
      }
    }
    return finding("FILE_MISSING", message, file, MISSING_HINT);
  }
  if (entry.errno !== undefined) {
    return finding(
      "FILE_MODIFIED",
      `the ledgered file cannot be read (${entry.errno})`,
      file,
      modifiedHint(file),
    );
  }
  if (entry.kind !== "file") {
    return finding("FILE_MODIFIED", NOT_REGULAR, file, modifiedHint(file));
  }
  const hashed = hashListedFile(root, file);
  if (hashed.ok) {
    if (hashed.sha256 === `sha256:${expected}`) return undefined;
    return file === STRATEGY
      ? finding(
          "OWNER_EDIT",
          "strategy.md was edited outside the core",
          file,
          OWNER_EDIT_HINT,
        )
      : finding(
          "FILE_MODIFIED",
          "the file differs from its ledger entry",
          file,
          modifiedHint(file),
        );
  }
  if (hashed.reason === "missing") {
    return finding(
      "FILE_MISSING",
      "a ledgered file is missing",
      file,
      MISSING_HINT,
    );
  }
  if (hashed.reason === "not-regular") {
    return finding("FILE_MODIFIED", NOT_REGULAR, file, modifiedHint(file));
  }
  return finding(
    "FILE_MODIFIED",
    `the ledgered file cannot be read (${hashed.errno ?? "UNKNOWN"})`,
    file,
    modifiedHint(file),
  );
}

/**
 * The scan (ADR-0004 gf-arch24 items 2 and 3). A ledger the book read could not
 * return, or a broken chain, gives exactly one CHAIN_BROKEN and nothing derived
 * from the ledger. Otherwise every out-of-band change on disk, unordered.
 */
export function scanBook(root: string, input: ScanInput): ScanResult {
  const { ledger } = input;
  if (!ledger.ok) {
    const message =
      ledger.reason === "unreadable"
        ? `the ledger cannot be read (${ledger.errno ?? "UNKNOWN"})`
        : "the ledger is not a regular file in a real .capdesk directory";
    return { findings: [chainBroken(message)], chain: null };
  }
  const head = input.headBytes;
  const tooShort = head === "too-short";
  const chain = checkChain(ledger.bytes, tooShort ? null : head);
  // A1 (Tech Lead b4663efc): rules a to e on the disk first; only an otherwise
  // intact disk gets the no-line finding.
  if (chain.ok && tooShort) {
    return { findings: [chainBroken(TOO_SHORT)], chain: null };
  }
  if (!chain.ok) {
    return {
      findings: [
        chainBroken("the ledger chain is broken at this line", chain.line),
      ],
      chain: null,
    };
  }
  const writes = new Map<string, string>();
  for (const [file, state] of replay(chain.entries)) {
    if (state.op === "write" && state.sha256 !== null)
      writes.set(file, state.sha256);
  }
  const walked = walkBook(root, {
    skip: [".git", SCRATCH_DIR],
    listOnly: [LOCK_FILE],
  });
  const byPath = new Map<string, WalkEntry>();
  for (const entry of walked) if (entry.utf8) byPath.set(entry.path, entry);
  const findings: Finding[] = [];
  for (const [file, expected] of writes) {
    const found = atLedgered(root, file, expected, byPath);
    if (found !== undefined) findings.push(found);
  }
  for (const entry of walked) {
    // The ledger is the core file the chain check above has read; it is in no entry.
    if (entry.utf8 && (writes.has(entry.path) || entry.path === LEDGER_FILE)) {
      continue;
    }
    const found = untracked(entry, input.installIgnored);
    if (found !== undefined) findings.push(found);
  }
  return { findings, chain: { entries: chain.entries } };
}

/** A finding as a result carries it: `blocking` and `raw` dropped (ADR-0011 gf-arch52). */
export function stripFinding({
  blocking: _b,
  raw: _r,
  ...problem
}: Finding): Problem<ErrorCode> {
  void _b;
  void _r;
  return problem;
}

/**
 * Orders findings after the GIT_FAILED, CHAIN_BROKEN and config groups
 * (ADR-0004 gf-arch24 item 6): by `file`, then `code`, with byCodeUnit; ties on
 * the raw name bytes (two names that decode to the same text).
 */
export function orderFindings<F extends Problem<ErrorCode> & { raw?: Buffer }>(
  list: readonly F[],
): F[] {
  const rawOf = (f: F) => f.raw ?? Buffer.from(f.file ?? "");
  return [...list].sort(
    (a, b) =>
      byCodeUnit(a.file ?? "", b.file ?? "") ||
      byCodeUnit(a.code, b.code) ||
      Buffer.compare(rawOf(a), rawOf(b)),
  );
}
