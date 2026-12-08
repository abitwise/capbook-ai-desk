// The policy check (CAP-010 T3; ADR-0026 gf-arch25 item 7): S1 the input file
// read, S2 decode and parse (aliases refused, ADR-0001 gf-arch42), S3 the shape,
// S4 the rules. A stage that fails ends the check. Under the ADR-0007 gf-arch18
// cap: the first CHECK_ERRORS_MAX errors in the order built, plus the total.
// Messages are fixed text; input and book text go in `field` or `data` only.
// CAP-011: with `--instruments <draft>` (ADR-0009), S1 reads both files and lists
// every fault, the positional first (ADR-0026 gf-arch15); S4 reads the master,
// checks the draft as instruments set does (without SLEEVE_UNKNOWN), and runs the
// rules on the master merged with it.
import { CHECK_ERRORS_MAX } from "../book/config.js";
import { readInputFile } from "../book/input-file.js";
import { decodeUtf8 } from "../book/versions.js";
import type { ErrorCode, WarningCode } from "../codes.js";
import {
  INSTRUMENTS_FILE,
  readInstruments,
  readMaster,
} from "../instruments/master.js";
import { checkInstrumentsInput, mergeMaster } from "../instruments/set.js";
import { parseBook } from "../model/yaml.js";
import type { Errors, Problem } from "../result.js";
import { checkShape, type Policy } from "./schema.js";

export interface SleeveInUse {
  instrument: string;
  sleeve: string;
}

export interface CheckFailure {
  ok: false;
  /** The first CHECK_ERRORS_MAX errors. */
  errors: Errors;
  /** Every error found: `data.errors_total`. */
  total: number;
  /** One per kept SLEEVE_IN_USE error, in the same order: `data.sleeves_in_use`. */
  sleevesInUse: SleeveInUse[];
}

export interface CheckSuccess {
  ok: true;
  policy: Policy;
  defaultsApplied: string[];
  warnings: Problem<WarningCode>[];
}

const SUM_TOLERANCE = 1e-9;
const HINT_INVALID = "correct the value";
const HINT_YAML =
  "write one YAML 1.2 document with unique keys and no tags, merge keys or aliases";

/** Caps the list; the pairs follow the kept SLEEVE_IN_USE errors (D5 is last). */
function capped(
  all: Problem<ErrorCode>[],
  pairs: SleeveInUse[] = [],
): CheckFailure | undefined {
  const kept = all.slice(0, CHECK_ERRORS_MAX);
  const [first, ...rest] = kept;
  if (first === undefined) return undefined;
  const inUse = kept.filter((e) => e.code === "SLEEVE_IN_USE").length;
  return {
    ok: false,
    errors: [first, ...rest],
    total: all.length,
    sleevesInUse: pairs.slice(0, inUse),
  };
}

/** Binary64 `+` in list order; passes within 1e-9 of 1 (gf-arch25 Sums). */
function sumsToOne(values: readonly number[]): boolean {
  let sum = 0;
  for (const v of values) sum += v;
  return Math.abs(sum - 1) <= SUM_TOLERANCE;
}

/** The `--instruments <draft>` as read: the argument as given and its bytes. */
export interface Draft {
  given: string;
  bytes: Uint8Array;
}

/** A master entry for D4 and D5, with the file and index its SLEEVE_IN_USE names. */
interface Row {
  id: string;
  sleeve?: string | null;
  file: string;
  index: number;
}

/**
 * The master the rules run on: the book's in file order, or (C4, the CAP-011
 * plan's reading) the book's merged with the draft, in the order it would be
 * written; a draft entry names the draft and its index, a carried one
 * instruments.yaml and its index there.
 */
function masterRows(
  root: string,
  draft: Draft | undefined,
): Row[] | CheckFailure {
  if (draft === undefined) {
    const master = readInstruments(root);
    if (!master.ok) return capped(master.errors) as CheckFailure;
    return master.instruments.map((m, index) => ({
      ...m,
      file: INSTRUMENTS_FILE,
      index,
    }));
  }
  const master = readMaster(root);
  if (!master.ok) return capped(master.errors) as CheckFailure;
  const checked = checkInstrumentsInput(
    draft.bytes,
    draft.given,
    master.entries,
    null,
  );
  if (!checked.ok) return capped(checked.errors) as CheckFailure;
  return mergeMaster(master.entries, checked.entries).map((m) => ({
    id: m.entry.id,
    sleeve: m.entry.sleeve,
    file: m.from === "book" ? INSTRUMENTS_FILE : draft.given,
    index: m.index,
  }));
}

/**
 * S4 against the book's instruments.yaml, read first (C5): a fault there is the
 * only error. With a draft, the draft's own check comes next, and a fault there
 * ends the check too. Then D1 to D5, in rule order, each in document order.
 * Policy-side errors carry `file`, the policy file as given or the stored
 * version's path.
 */
export function checkRules(
  root: string,
  policy: Policy,
  file: string,
  draft?: Draft,
): CheckFailure | undefined {
  const rows = masterRows(root, draft);
  if (!Array.isArray(rows)) return rows;
  const errors: Problem<ErrorCode>[] = [];
  const bad = (field: string, message: string) =>
    errors.push({
      code: "VALUE_INVALID",
      message,
      file,
      field,
      hint: HINT_INVALID,
    });
  // D1: each later duplicate of a sleeve id.
  const firstAt = new Map<string, number>();
  policy.sleeves.forEach((s, i) => {
    const at = firstAt.get(s.id);
    if (at === undefined) firstAt.set(s.id, i);
    else bad(`sleeves[${i}].id`, `the sleeve id repeats sleeves[${at}].id`);
  });
  // D2: the targets.
  if (!sumsToOne(policy.sleeves.map((s) => s.target))) {
    bad("sleeves[].target", "the sleeve targets do not sum to 1 within 1e-9");
  }
  // D3: the weights, one error per sleeve.
  policy.sleeves.forEach((s, i) => {
    if (
      s.vehicles !== undefined &&
      !sumsToOne(s.vehicles.map((v) => v.weight))
    ) {
      bad(
        `sleeves[${i}].vehicles[].weight`,
        "the vehicle weights of this sleeve do not sum to 1 within 1e-9",
      );
    }
  });
  // D4: vehicle instruments exist in the master.
  const ids = new Set(rows.map((m) => m.id));
  policy.sleeves.forEach((s, i) => {
    s.vehicles?.forEach((v, j) => {
      if (ids.has(v.instrument)) return;
      errors.push({
        code: "INSTRUMENT_UNKNOWN",
        message: "the vehicle instrument is not in instruments.yaml",
        file,
        field: `sleeves[${i}].vehicles[${j}].instrument`,
        hint: "add the instrument to instruments.yaml with capdesk instruments set, or correct the id",
      });
    });
  });
  // D5: an instrument's sleeve names a sleeve of this policy (C4), master order.
  const pairs: SleeveInUse[] = [];
  for (const m of rows) {
    if (m.sleeve === undefined || m.sleeve === null || firstAt.has(m.sleeve)) {
      continue;
    }
    pairs.push({ instrument: m.id, sleeve: m.sleeve });
    errors.push({
      code: "SLEEVE_IN_USE",
      message: "an instrument names a sleeve this policy does not have",
      file: m.file,
      field: `[${m.index}].sleeve`,
      hint: "add the sleeve to the policy, or give the instrument a sleeve of this policy",
    });
  }
  return capped(errors, pairs);
}

/** The ADR-0017 warning for `cash.excess_must_be_labelled: true` (policy validate, policy set, compute; decision 11). */
export function excessWarnings(
  policy: Policy,
  file: string,
): Problem<WarningCode>[] {
  return policy.cash.excess_must_be_labelled
    ? [
        {
          code: "EXCESS_LABELS_UNAVAILABLE",
          message:
            "cash excess labels arrive in M1; until then any excess cash is reported as a breach",
          file,
          field: "cash.excess_must_be_labelled",
        },
      ]
    : [];
}

/** A caller's file: the argument as typed and its path resolved by src/cli. */
export interface InputPath {
  given: string;
  absPath: string;
}

/**
 * S1 to S4 on a caller's policy file. `given` is the argument as typed. With a
 * draft, S1 reads both files and lists every fault, the positional first.
 */
export function checkPolicyFile(
  root: string,
  given: string,
  absPath: string,
  instruments?: InputPath,
): CheckSuccess | CheckFailure {
  const read = readInputFile(absPath, given);
  const other =
    instruments === undefined
      ? undefined
      : readInputFile(instruments.absPath, instruments.given);
  if (!read.ok || (other !== undefined && !other.ok)) {
    const faults = [read, other].flatMap((r) =>
      r === undefined || r.ok ? [] : [r.error],
    );
    return capped(faults) as CheckFailure;
  }
  const draft =
    instruments === undefined || other === undefined
      ? undefined
      : { given: instruments.given, bytes: other.bytes };
  const malformed = (message: string, line?: number) =>
    capped([
      {
        code: "YAML_MALFORMED",
        message,
        file: given,
        ...(line === undefined ? {} : { line }),
        hint: HINT_YAML,
      },
    ]) as CheckFailure;
  const text = decodeUtf8(read.bytes);
  if (text === null) return malformed("the policy file is not valid UTF-8");
  const parsed = parseBook(text);
  if (!parsed.ok) {
    return malformed(
      `the policy file is not valid YAML: ${parsed.reason}`,
      parsed.line,
    );
  }
  const shaped = checkShape(parsed.value);
  if (!shaped.ok) {
    return capped(
      shaped.problems.map((p) => ({ ...p, file: given })),
    ) as CheckFailure;
  }
  const refused = checkRules(root, shaped.policy, given, draft);
  if (refused !== undefined) return refused;
  return {
    ok: true,
    policy: shaped.policy,
    defaultsApplied: shaped.defaultsApplied,
    warnings: excessWarnings(shaped.policy, given),
  };
}
