// The chain check doctor and step 2a share (ADR-0004 gf-arch24 item 3, rules a
// to f). The ledger is read as bytes and walked line by line at LF; the first
// line that fails any rule is the one CHAIN_BROKEN. Nothing here throws: every step of a line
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

/**
 * Checks the ledger bytes against rules a to f (ADR-0004 gf-arch24 item 3).
 * `headBytes` is HEAD's ledger blob, or null when HEAD holds none or git could
 * not read it. The failure is the smallest failing line; a cut tail gives the
 * number of lines on disk plus 1. One cursor walks the disk and HEAD line by
 * line and stops at the first failing line, so no line is split ahead (QE gap
 * 2). Never throws.
 */
export function checkChain(
  bytes: Uint8Array,
  headBytes: Uint8Array | null,
): ChainResult {
  const entries: LedgerEntry[] = [];
  let prev = GENESIS_PREV;
  let start = 0;
  // HEAD's cursor; -1 once HEAD has no LF-terminated line left (a final
  // unterminated HEAD tail is ignored).
  let headStart = headBytes === null ? -1 : 0;
  for (let line = 1; ; line++) {
    let head: Uint8Array | undefined;
    if (headBytes !== null && headStart !== -1) {
      const end = headBytes.indexOf(LF, headStart);
      head = end === -1 ? undefined : headBytes.subarray(headStart, end);
      headStart = end === -1 ? -1 : end + 1;
    }
    if (start >= bytes.length) {
      // Rule a: 0 bytes fail at line 1. Rule f: a HEAD line the disk lacks.
      return line === 1 || head !== undefined
        ? { ok: false, line }
        : { ok: true, entries };
    }
    const end = bytes.indexOf(LF, start);
    if (end === -1) return { ok: false, line }; // a torn tail
    const disk = bytes.subarray(start, end);
    start = end + 1;
    let entry: LedgerEntry | undefined;
    try {
      entry = lineEntry(disk, line, prev);
    } catch {
      entry = undefined;
    }
    // Rule f: HEAD's line held differently.
    if (
      entry === undefined ||
      (head !== undefined && Buffer.compare(head, disk) !== 0)
    ) {
      return { ok: false, line };
    }
    entries.push(entry);
    prev = entry.hash;
  }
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
