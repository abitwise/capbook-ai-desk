// The hash-chained ledger (ADR-0004): `.capdesk/ledger.jsonl`, one canonical JSON
// entry per core write, append-only. Hashes are bare 64 lowercase hex, as in the
// ADR-0004 example; hash.ts keeps its `sha256:` prefix and the prefix is cut here.
import {
  closeSync,
  constants,
  fstatSync,
  fsyncSync,
  ftruncateSync,
  openSync,
  readFileSync,
} from "node:fs";
import path from "node:path";
import { canonicalJson } from "../model/canonical.js";
import { sha256 } from "../model/hash.js";
import { byCodeUnit } from "../model/order.js";
import type { Approval } from "./approval.js";
import { LEDGER_FILE } from "./paths.js";
import { writeAll } from "./write-all.js";

export const GENESIS_PREV = "0".repeat(64);

export interface LedgerFile {
  op: "write" | "delete";
  path: string;
  /** Of the bytes after the write; null for a delete. */
  sha256: string | null;
}

export interface LedgerEntry {
  /** The owner's approval on a gated write (ADR-0012); absent on every other entry. */
  approval?: Approval;
  at: string;
  command: string;
  files: LedgerFile[];
  hash: string;
  prev: string;
  profile: string;
  run: string | null;
  seq: number;
}

/** sha256 as bare 64 lowercase hex. */
export function bareSha256(data: string | Uint8Array): string {
  return sha256(data).slice("sha256:".length);
}

/**
 * The next entry after `last` (genesis when undefined); files sorted by path. An
 * approval goes into the body before hashing, and only when given: canonicalJson
 * refuses an undefined value, and an absent key keeps every older hash unchanged.
 */
export function makeEntry(
  last: LedgerEntry | undefined,
  fields: Pick<
    LedgerEntry,
    "approval" | "at" | "command" | "profile" | "run" | "files"
  >,
): LedgerEntry {
  const body = {
    ...(fields.approval === undefined ? {} : { approval: fields.approval }),
    at: fields.at,
    command: fields.command,
    files: [...fields.files].sort((a, b) => byCodeUnit(a.path, b.path)),
    prev: last === undefined ? GENESIS_PREV : last.hash,
    profile: fields.profile,
    run: fields.run,
    seq: last === undefined ? 1 : last.seq + 1,
  };
  return { ...body, hash: bareSha256(canonicalJson(body)) };
}

/** The stored line: canonical JSON and LF. */
export function entryLine(entry: LedgerEntry): string {
  return `${canonicalJson(entry)}\n`;
}

const HEX64 = /^[0-9a-f]{64}$/;

/**
 * Every entry in the ledger text, in order; [] for no ledger. A torn or
 * malformed line throws (INTERNAL_ERROR): appending after it would corrupt the
 * chain. A line holding a string, key or value, that is not well-formed (an
 * unpaired surrogate escape) is not an entry either (ADR-0001 "YAML strings").
 * Full chain checks are doctor's (CAP-008, CAP-009).
 */
export function parseLedger(text: string): LedgerEntry[] {
  if (text === "") return [];
  if (!text.endsWith("\n")) {
    throw new Error("ledger: the last line is not terminated");
  }
  return text
    .slice(0, -1)
    .split("\n")
    .map((line, i) => {
      let wellFormed = true;
      let entry: Partial<LedgerEntry> | null;
      try {
        entry = JSON.parse(line, (key, value: unknown) => {
          if (
            !key.isWellFormed() ||
            (typeof value === "string" && !value.isWellFormed())
          ) {
            wellFormed = false;
          }
          return value;
        }) as Partial<LedgerEntry> | null;
      } catch {
        // V8's SyntaxError quotes the line: nothing of it leaves (NFR-14).
        entry = null;
      }
      if (
        !wellFormed ||
        typeof entry !== "object" ||
        entry === null ||
        !Number.isSafeInteger(entry.seq) ||
        typeof entry.hash !== "string" ||
        !HEX64.test(entry.hash) ||
        !Array.isArray(entry.files)
      ) {
        throw new Error(`ledger: line ${String(i + 1)} is not an entry`);
      }
      return entry as LedgerEntry;
    });
}

// Defence in depth behind the book gate (NFR-14): the ledger is never opened
// through a symlink, never blocked on, and never read or written unless it is a
// regular file. notABook refuses all of these first; the checks here cover the
// race window after it. O_NOFOLLOW gives ELOOP for a link. O_NONBLOCK keeps a
// swapped FIFO from blocking the open (a write open with no reader gives ENXIO)
// and has no effect on a regular file. fstat then refuses anything that is not a
// regular file before a byte is read or written. Every case stays a thrown
// error (INTERNAL_ERROR, exit 1), R-064-2.
const READ_FLAGS =
  constants.O_RDONLY | constants.O_NONBLOCK | constants.O_NOFOLLOW;
const APPEND_FLAGS =
  constants.O_WRONLY |
  constants.O_APPEND |
  constants.O_CREAT |
  constants.O_NONBLOCK |
  constants.O_NOFOLLOW;

/** Fixed text: no path and no ledger bytes (ADR-0007). */
function mustBeRegular(fd: number): void {
  if (!fstatSync(fd).isFile()) {
    throw new Error("ledger: the ledger is not a regular file");
  }
}

/** The ledger's entries; [] when the file does not exist yet. */
export function readLedger(root: string): LedgerEntry[] {
  let fd: number;
  try {
    fd = openSync(path.join(root, LEDGER_FILE), READ_FLAGS);
  } catch (err) {
    if ((err as { code?: unknown }).code === "ENOENT") return [];
    throw err;
  }
  let text: string;
  try {
    mustBeRegular(fd);
    text = readFileSync(fd, "utf8");
  } finally {
    closeSync(fd);
  }
  return parseLedger(text);
}

/**
 * Cuts this call's own unfinished bytes off the ledger (D-168-1), only when the
 * size shows that nothing but `written` bytes was added since `old`. A fault here
 * is swallowed: the caller throws the first error, and a line left cut is
 * CHAIN_BROKEN for doctor, as before.
 */
function cutBack(fd: number, old: number, written: number): void {
  if (written === 0) return;
  try {
    if (fstatSync(fd).size !== old + written) return;
    ftruncateSync(fd, old);
    fsyncSync(fd);
  } catch {
    // nothing more is changed
  }
}

/**
 * Appends one entry (O_APPEND, never through a symlink) and fsyncs it. `line`
 * is written verbatim and not checked: writeChangeSet passes the line it has
 * already read back, so canonicalJson runs once for it. Every byte is written, or
 * the part written is cut back and the first error is thrown. A fault in the
 * fsync alone leaves the whole line, which is never cut.
 */
export function appendEntry(
  root: string,
  entry: LedgerEntry,
  line: string = entryLine(entry),
): void {
  const fd = openSync(path.join(root, LEDGER_FILE), APPEND_FLAGS, 0o666);
  try {
    mustBeRegular(fd);
    const old = fstatSync(fd).size;
    const done = { written: 0 };
    try {
      writeAll(fd, Buffer.from(line), done);
    } catch (err) {
      cutBack(fd, old, done.written);
      throw err;
    }
    fsyncSync(fd);
  } finally {
    closeSync(fd);
  }
}
