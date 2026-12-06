// Owner approval records (ADR-0012, gf-arch20): the instruction check that runs
// in the guarded writer's group 4, and the record stored in the ledger entry of
// the approved write. Messages are fixed text: never the instruction or the file's
// bytes (ADR-0007). The only I/O is the shared input-file reader (CAP-057).
import type { ErrorCode } from "../codes.js";
import { byCodeUnit } from "../model/order.js";
import type { Problem } from "../result.js";
import type { Config } from "./config.js";
import { readInputFile } from "./input-file.js";

/** The item kinds, as data (ADR-0012, ADR-0025 adds `mapping`). */
export const APPROVAL_ITEM_KINDS = [
  "adopt",
  "artifact",
  "instruments",
  "mapping",
  "policy",
  "positions",
] as const;

export type ApprovalItemKind = (typeof APPROVAL_ITEM_KINDS)[number];

export interface ApprovalItem {
  kind: ApprovalItemKind;
  id: string;
}

/** The ledger entry's `approval` field. */
export interface Approval {
  /** The owner's message, exactly as decoded: never trimmed or normalised. */
  instruction: string;
  /** Sorted by kind, then id. */
  items: ApprovalItem[];
  mode: Config["approval_mode"];
}

/** `--approval <text>`, or `--approval-file <path>` as given and as resolved by src/cli. */
export type ApprovalInput = { text: string } | { file: string; path: string };

export type InstructionResult =
  { ok: true; instruction: string } | { ok: false; error: Problem<ErrorCode> };

// ADR-0012 gf-arch20: a fixed set, never trim() or \s, which follow Node's Unicode version.
const BLANK = new Set([0x09, 0x0a, 0x0b, 0x0c, 0x0d, 0x20, 0xfeff]);

function blank(text: string): boolean {
  for (const ch of text) {
    if (!BLANK.has(ch.codePointAt(0) ?? 0)) return false;
  }
  return true;
}

const PASS_HINT =
  "pass the owner's instruction with --approval <text> or --approval-file <path>";

function required(
  message: string,
  where: { file?: string; field?: string },
  hint = PASS_HINT,
): InstructionResult {
  return {
    ok: false,
    error: { code: "APPROVAL_REQUIRED", message, ...where, hint },
  };
}

/**
 * The approval check (ADR-0026 step 3 group 4): the instruction, or exactly one
 * problem. Order: no input; the file read (INPUT_FILE_*); the fatal UTF-8 decode,
 * or for text the well-formed test; then the blank test. The first fault stops it.
 */
export function readInstruction(
  input: ApprovalInput | undefined,
): InstructionResult {
  if (input === undefined) {
    return required("this write needs the owner's approval", {});
  }
  if ("text" in input) {
    if (!input.text.isWellFormed()) {
      return required("the approval holds an unpaired surrogate", {
        field: "approval",
      });
    }
    if (blank(input.text)) {
      return required("the approval holds only whitespace", {
        field: "approval",
      });
    }
    return { ok: true, instruction: input.text };
  }
  const read = readInputFile(input.path, input.file);
  if (!read.ok) return { ok: false, error: read.error };
  const where = { file: input.file };
  if (read.bytes.length === 0) {
    return required("the approval file is empty", where);
  }
  let text: string;
  try {
    text = new TextDecoder("utf-8", { fatal: true, ignoreBOM: true }).decode(
      read.bytes,
    );
  } catch {
    return required(
      "the approval file is not valid UTF-8",
      where,
      "save the approval file as UTF-8",
    );
  }
  if (blank(text)) {
    return required("the approval file holds only whitespace", where);
  }
  return { ok: true, instruction: text };
}

/** The record: the instruction as given, the items sorted by kind then id. */
export function buildApproval(
  instruction: string,
  items: readonly ApprovalItem[],
  mode: Config["approval_mode"],
): Approval {
  const sorted = items
    .map(({ kind, id }) => ({ kind, id }))
    .sort((a, b) => byCodeUnit(a.kind, b.kind) || byCodeUnit(a.id, b.id));
  return { instruction, items: sorted, mode };
}
