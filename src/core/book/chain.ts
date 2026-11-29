// The chain check doctor and step 2a share (ADR-0004 gf-arch24 item 3, rules a
// to f). The ledger is read as bytes and split at LF; the first line that fails
// any rule is the one CHAIN_BROKEN. Nothing here throws: every step of a line
// check is caught as that line's failure. A string or key that is not
// well-formed makes its line "not an entry" (ADR-0001 gf-arch37), checked before
// any canonicalJson or hash call, because sha256 throws on a lone surrogate.
import { canonicalJson } from "../model/canonical.js";
import { byCodeUnit } from "../model/order.js";
import { APPROVAL_ITEM_KINDS } from "./approval.js";
import { bareSha256, GENESIS_PREV, type LedgerEntry } from "./ledger.js";
import { spellingFault } from "./paths.js";

export type ChainResult =
  { ok: true; entries: LedgerEntry[] } | { ok: false; line: number };

export interface ReplayedState {
  op: "write" | "delete";
  sha256: string | null;
}

const LF = 0x0a;
const HEX64 = /^[0-9a-f]{64}$/;
const ENTRY_KEYS = [
  "at",
  "command",
  "files",
  "hash",
  "prev",
  "profile",
  "run",
  "seq",
];
const FILE_KEYS = ["op", "path", "sha256"];
const APPROVAL_KEYS = ["instruction", "items", "mode"];
const ITEM_KEYS = ["id", "kind"];
const KINDS: readonly string[] = APPROVAL_ITEM_KINDS;
const STRICT = new TextDecoder("utf-8", { fatal: true, ignoreBOM: true });

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

/** Own keys exactly `keys` (any order); rule c checks the order. */
function hasKeys(v: Record<string, unknown>, keys: readonly string[]): boolean {
  const own = Object.keys(v);
  return own.length === keys.length && keys.every((k) => Object.hasOwn(v, k));
}

/** The JSON value of `text`, or undefined when it holds a string or key that is not well-formed. */
function parseWellFormed(text: string): unknown {
  let wellFormed = true;
  const value: unknown = JSON.parse(text, (key, v: unknown) => {
    if (!key.isWellFormed() || (typeof v === "string" && !v.isWellFormed())) {
      wellFormed = false;
    }
    return v;
  });
  return wellFormed ? value : undefined;
}

/** ADR-0012's approval, in the shape buildApproval returns. */
function isApproval(v: unknown): boolean {
  if (!isRecord(v) || !hasKeys(v, APPROVAL_KEYS)) return false;
  if (typeof v.instruction !== "string" || v.mode !== "chat") return false;
  if (!Array.isArray(v.items)) return false;
  let last: { kind: string; id: string } | undefined;
  for (const item of v.items as unknown[]) {
    if (!isRecord(item) || !hasKeys(item, ITEM_KEYS)) return false;
    const { kind, id } = item;
    if (typeof kind !== "string" || !KINDS.includes(kind)) return false;
    if (typeof id !== "string") return false;
    if (
      last !== undefined &&
      (byCodeUnit(last.kind, kind) || byCodeUnit(last.id, id)) > 0
    ) {
      return false;
    }
    last = { kind, id };
  }
  return true;
}

/** Rule b's `files`: not empty, sorted by path, unique, each item well shaped; rule e on each path. */
function isFiles(v: unknown): boolean {
  if (!Array.isArray(v) || v.length === 0) return false;
  let last: string | undefined;
  for (const item of v as unknown[]) {
    if (!isRecord(item) || !hasKeys(item, FILE_KEYS)) return false;
    const { op, path, sha256 } = item;
    if (typeof path !== "string") return false;
    const write =
      op === "write" && typeof sha256 === "string" && HEX64.test(sha256);
    const del = op === "delete" && sha256 === null;
    if (!write && !del) return false;
    if (last !== undefined && byCodeUnit(last, path) >= 0) return false;
    // Rule e: the writer's own spelling function, and well-formed text.
    if (!path.isWellFormed() || spellingFault(path) !== undefined) return false;
    last = path;
  }
  return true;
}

/** Rules b to e for one LF-terminated line; the entry, or undefined when it fails. */
function lineEntry(
  bytes: Uint8Array,
  line: number,
  prev: string,
): LedgerEntry | undefined {
  const text = STRICT.decode(bytes);
  const v = parseWellFormed(text);
  if (!isRecord(v)) return undefined;
  const keys = Object.hasOwn(v, "approval")
    ? [...ENTRY_KEYS, "approval"]
    : ENTRY_KEYS;
  if (!hasKeys(v, keys)) return undefined;
  if (Object.hasOwn(v, "approval") && !isApproval(v.approval)) return undefined;
  const { at, command, files, hash, prev: prevHash, profile, run, seq } = v;
  if (
    typeof at !== "string" ||
    typeof command !== "string" ||
    typeof profile !== "string" ||
    (run !== null && typeof run !== "string") ||
    !Number.isSafeInteger(seq) ||
    typeof hash !== "string" ||
    !HEX64.test(hash) ||
    typeof prevHash !== "string" ||
    !HEX64.test(prevHash) ||
    !isFiles(files)
  ) {
    return undefined;
  }
  // Rule c: canonical bytes.
  if (canonicalJson(v) !== text) return undefined;
  // Rules a and d: the links.
  if (seq !== line || prevHash !== prev) return undefined;
  const { hash: _hash, ...body } = v;
  void _hash;
  if (bareSha256(canonicalJson(body)) !== hash) return undefined;
  return v as unknown as LedgerEntry;
}

/** The LF-terminated lines of `bytes`, each without its LF, and a final unterminated tail. */
function splitLines(bytes: Uint8Array): { lines: Uint8Array[]; tail: boolean } {
  const lines: Uint8Array[] = [];
  let start = 0;
  for (let i = 0; i < bytes.length; i++) {
    if (bytes[i] === LF) {
      lines.push(bytes.subarray(start, i));
      start = i + 1;
    }
  }
  const tail = start < bytes.length;
  if (tail) lines.push(bytes.subarray(start));
  return { lines, tail };
}

function sameBytes(a: Uint8Array | undefined, b: Uint8Array): boolean {
  return a !== undefined && Buffer.compare(a, b) === 0;
}

/** Rule f: the first HEAD line the disk lacks or holds differently, or undefined. */
function headFault(
  disk: Uint8Array[],
  diskTail: boolean,
  head: Uint8Array,
): number | undefined {
  const { lines } = splitLines(head);
  // Only HEAD's LF-terminated lines count; a final unterminated HEAD tail is ignored.
  const count =
    head.length > 0 && head[head.length - 1] !== LF
      ? lines.length - 1
      : lines.length;
  for (let i = 0; i < count; i++) {
    const torn = diskTail && i === disk.length - 1;
    if (torn || !sameBytes(disk[i], lines[i] as Uint8Array)) return i + 1;
  }
  return undefined;
}

/**
 * Checks the ledger bytes against rules a to f (ADR-0004 gf-arch24 item 3).
 * `headBytes` is HEAD's ledger blob, or null when HEAD holds none or git could
 * not read it. The failure is the smallest failing line; a cut tail gives the
 * number of lines on disk plus 1. Never throws.
 */
export function checkChain(
  bytes: Uint8Array,
  headBytes: Uint8Array | null,
): ChainResult {
  const { lines, tail } = splitLines(bytes);
  let failed: number | undefined = bytes.length === 0 ? 1 : undefined;
  const entries: LedgerEntry[] = [];
  let prev = GENESIS_PREV;
  for (let i = 0; i < lines.length && failed === undefined; i++) {
    const line = i + 1;
    let entry: LedgerEntry | undefined;
    if (!(tail && i === lines.length - 1)) {
      try {
        entry = lineEntry(lines[i] as Uint8Array, line, prev);
      } catch {
        entry = undefined;
      }
    }
    if (entry === undefined) failed = line;
    else {
      entries.push(entry);
      prev = entry.hash;
    }
  }
  if (headBytes !== null) {
    const head = headFault(lines, tail, headBytes);
    if (head !== undefined && (failed === undefined || head < failed)) {
      failed = head;
    }
  }
  return failed === undefined
    ? { ok: true, entries }
    : { ok: false, line: failed };
}

/** Each ledgered path's last state, by replaying the entries in order. */
export function replay(
  entries: readonly LedgerEntry[],
): Map<string, ReplayedState> {
  const state = new Map<string, ReplayedState>();
  for (const entry of entries) {
    for (const f of entry.files)
      state.set(f.path, { op: f.op, sha256: f.sha256 });
  }
  return state;
}
