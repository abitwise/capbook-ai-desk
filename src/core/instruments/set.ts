// `instruments set <file> [--dry-run]` as a library function returning the CLI
// result (CAP-011; ADR-0009, ADR-0026 gf-arch25 and gf-arch76, ADR-0007
// gf-arch18). A partial upsert by id: a new id is added, an existing id replaced
// whole, every other entry carried forward; the core writes the whole master,
// sorted by id, and the `instrument:` unknowns that follow from it, in one change
// set. Group 5, the same on the dry run and the apply (the order the tests assert):
// 1. the book reads: instruments.yaml, then unknowns.yaml (each parse released
//    before the next), then the policy head; a fault is the only error;
// 2. the input check: the file read, the parse, the shape (a list), each entry
//    in file order (keys in ADR-0006 order, then unknown keys by code unit), then
//    the cross-entry rules, each in file order: a repeated id, an isin another
//    master entry has, an exposure map that does not hold in its stored form
//    (keys sorted by code unit, read back as the master reader reads it:
//    Security F1), SLEEVE_UNKNOWN (only with a policy head); the first CHECK_ERRORS_MAX errors and data.errors_total;
// 3. VERSION_TOO_LARGE checks 1 (bytes) and 2 (parse work) on the built master;
// 4. the unknowns built and check 3;
// 5. the self-parse of the built master;
// 6. NO_CHANGE last, on the master bytes; SLEEVES_UNCHECKED without a head.
// Messages are fixed text; input text goes in `field` (cut, C3) or `data` only.
import { z } from "zod";
import type { ApprovalInput } from "../book/approval.js";
import { CHECK_ERRORS_MAX } from "../book/config.js";
import { readInputFile } from "../book/input-file.js";
import { bareSha256, readLedger } from "../book/ledger.js";
import { VERSION_FILE_MAX_BYTES } from "../book/read.js";
import {
  readUnknowns,
  storedUnknown,
  syncUnknowns,
  UNKNOWNS_FILE,
  type Unknown,
} from "../book/unknowns.js";
import { decodeUtf8, readHeads, readVersion } from "../book/versions.js";
import {
  applyChangesOrUnchanged,
  NO_CHANGE,
  type ChangeSet,
  type WriteContext,
} from "../book/writer.js";
import type { ErrorCode, WarningCode } from "../codes.js";
import { sha256 } from "../model/hash.js";
import { byCodeUnit } from "../model/order.js";
import {
  PARSE_WORK_MAX,
  parseBook,
  parseWork,
  stringifyBook,
} from "../model/yaml.js";
import { cutKey, readStoredPolicy } from "../policy/schema.js";
import {
  fail,
  succeed,
  type CliResult,
  type Errors,
  type Problem,
} from "../result.js";
import { builtBytes, dryRun } from "../run/proposals.js";
import {
  INSTRUMENTS_FILE,
  instrumentEntry,
  readMaster,
  shares as storedSharesSchema,
  storedShares,
  type InstrumentEntry,
} from "./master.js";

const COMMAND = "instruments set";
const KEYS = [
  "id",
  "name",
  "type",
  "currency",
  "sleeve",
  "isin",
  "symbol",
  "exchange",
  "exposures",
];
const MAPS = ["sector", "country", "currency"] as const;
const TYPES = ["etf", "fund", "stock", "bond", "cash"];
const ID = /^[A-Z0-9][A-Z0-9._-]*$/;
const CURRENCY = /^[A-Z]{3}$/;
const HINT_MISSING = "add the value";
const HINT_INVALID = "correct the value";
// The policy check's YAML hint (check.ts), for the same parse.
const HINT_YAML =
  "write one YAML 1.2 document with unique keys and no tags, merge keys or aliases";
// parseBook's reason when no more specific one applies (model/yaml.ts).
const YAML_GENERIC_REASON = "the file is not valid YAML";

type Shares = Record<string, number>;
type Bad = (
  code: "VALUE_MISSING" | "VALUE_INVALID",
  field: string,
  message: string,
) => void;

/** An input entry that passed its own checks, with its index in the file. */
export interface Indexed {
  index: number;
  entry: InstrumentEntry;
}

export type InputCheck =
  { ok: true; entries: Indexed[] } | { ok: false; errors: Errors };

function isMap(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

const own = (m: Record<string, unknown>, key: string): unknown =>
  Object.hasOwn(m, key) ? m[key] : undefined;

const isShare = (v: unknown) =>
  typeof v === "number" && Number.isFinite(v) && v >= 0 && v <= 1;

/** Unknown keys, sorted by code unit, each with its key cut to 64 code points (C3). */
function unknownKeys(
  m: Record<string, unknown>,
  allowed: readonly string[],
  at: string,
  bad: Bad,
): boolean {
  const extra = Object.keys(m)
    .filter((k) => !allowed.includes(k))
    .sort(byCodeUnit);
  for (const key of extra) {
    const shown = cutKey(key);
    bad(
      "VALUE_INVALID",
      `${at}.${shown.text}`,
      `unknown key${shown.cut ? " (key cut to 64 code points)" : ""}; allowed keys: ${allowed.join(", ")}`,
    );
  }
  return extra.length === 0;
}

/** One entry's own faults in ADR-0006 key order, or the entry with null optionals left out. */
function checkEntry(
  v: unknown,
  at: string,
  bad: Bad,
): InstrumentEntry | undefined {
  if (!isMap(v)) {
    bad("VALUE_INVALID", at, "the value must be a map");
    return undefined;
  }
  let ok = true;
  const refuse = (
    code: "VALUE_MISSING" | "VALUE_INVALID",
    key: string,
    message: string,
  ): undefined => {
    bad(code, `${at}.${key}`, message);
    ok = false;
    return undefined;
  };
  // C1: a required string that is absent, null or "" is missing.
  const required = (
    key: string,
    test: (s: string) => boolean,
    must: string,
  ) => {
    const g = own(v, key);
    if (g === undefined || g === null || g === "") {
      return refuse(
        "VALUE_MISSING",
        key,
        "a required value is missing or empty",
      );
    }
    if (typeof g !== "string") {
      return refuse("VALUE_INVALID", key, "the value must be a string");
    }
    return test(g)
      ? g
      : refuse("VALUE_INVALID", key, `the value must be ${must}`);
  };
  // C1: an optional key that is null is omitted.
  const optional = (key: string) => {
    const g = own(v, key);
    if (g === undefined || g === null) return undefined;
    if (typeof g === "string" && g !== "") return g;
    return refuse(
      "VALUE_INVALID",
      key,
      "the value must be a non-empty string or null",
    );
  };
  const id = required(
    "id",
    (s) => ID.test(s),
    "an instrument id: a capital or a digit, then capitals, digits, '.', '_' or '-'",
  );
  const name = required("name", () => true, "a string");
  const type = required(
    "type",
    (s) => TYPES.includes(s),
    "one of etf, fund, stock, bond, cash",
  );
  const currency = required(
    "currency",
    (s) => CURRENCY.test(s),
    "an ISO 4217 code, three capitals",
  );
  const sleeve = optional("sleeve");
  const isin = optional("isin");
  const symbol = optional("symbol");
  const exchange = optional("exchange");
  let exposures: InstrumentEntry["exposures"];
  const x = own(v, "exposures");
  if (x !== undefined && x !== null) {
    if (!isMap(x)) {
      refuse("VALUE_INVALID", "exposures", "the value must be a map");
    } else {
      exposures = {};
      for (const m of MAPS) {
        const g = own(x, m);
        if (g === undefined || g === null) continue;
        if (!isMap(g) || !Object.values(g).every(isShare)) {
          refuse(
            "VALUE_INVALID",
            `exposures.${m}`,
            "the value must be a map of names to shares from 0 to 1",
          );
          continue;
        }
        exposures[m] = { ...(g as Shares) };
      }
      if (!unknownKeys(x, MAPS, `${at}.exposures`, bad)) ok = false;
    }
  }
  if (!unknownKeys(v, KEYS, at, bad)) ok = false;
  if (
    !ok ||
    id === undefined ||
    name === undefined ||
    type === undefined ||
    currency === undefined
  ) {
    return undefined;
  }
  return {
    id,
    name,
    type: type as InstrumentEntry["type"],
    currency,
    ...(sleeve === undefined ? {} : { sleeve }),
    ...(isin === undefined ? {} : { isin }),
    ...(symbol === undefined ? {} : { symbol }),
    ...(exchange === undefined ? {} : { exchange }),
    ...(exposures === undefined ? {} : { exposures }),
  };
}

/**
 * The check of an instruments file's bytes against the book's master (ADR-0009
 * validation on the merged master): decode and parse (one YAML_MALFORMED), the
 * shape (one VALUE_INVALID), each entry, then the cross-entry rules. `sleeves`
 * is the policy head's sleeve ids, or null when SLEEVE_UNKNOWN is not checked.
 * Every error found, uncapped, each with `file: given`.
 */
export function checkInstrumentsInput(
  bytes: Uint8Array,
  given: string,
  book: readonly InstrumentEntry[],
  sleeves: ReadonlySet<string> | null,
): InputCheck {
  const malformed = (message: string, line?: number): InputCheck => ({
    ok: false,
    errors: [
      {
        code: "YAML_MALFORMED",
        message,
        file: given,
        ...(line === undefined ? {} : { line }),
        hint: HINT_YAML,
      },
    ],
  });
  const text = decodeUtf8(bytes);
  if (text === null)
    return malformed("the instruments file is not valid UTF-8");
  const parsed = parseBook(text);
  if (!parsed.ok) {
    // parseBook's generic reason already says "not valid YAML": not twice.
    return malformed(
      parsed.reason === YAML_GENERIC_REASON
        ? "the instruments file is not valid YAML"
        : `the instruments file is not valid YAML: ${parsed.reason}`,
      parsed.line,
    );
  }
  if (!Array.isArray(parsed.value)) {
    return {
      ok: false,
      errors: [
        {
          code: "VALUE_INVALID",
          message: "the instruments file is not a YAML list of entries",
          file: given,
          hint: HINT_INVALID,
        },
      ],
    };
  }
  const errors: Problem<ErrorCode>[] = [];
  const bad: Bad = (code, field, message) =>
    errors.push({
      code,
      message,
      file: given,
      field,
      hint: code === "VALUE_MISSING" ? HINT_MISSING : HINT_INVALID,
    });
  const passed: Indexed[] = [];
  (parsed.value as unknown[]).forEach((v, index) => {
    const entry = checkEntry(v, `[${index}]`, bad);
    if (entry !== undefined) passed.push({ index, entry });
  });
  // Cross-entry rules, over the entries that passed, each in file order.
  const firstAt = new Map<string, number>();
  const unique: Indexed[] = [];
  for (const x of passed) {
    const at = firstAt.get(x.entry.id);
    if (at === undefined) {
      firstAt.set(x.entry.id, x.index);
      unique.push(x);
    } else {
      bad(
        "VALUE_INVALID",
        `[${x.index}].id`,
        `the instrument id repeats [${at}].id`,
      );
    }
  }
  const isinOf = new Map<string, string>();
  for (const e of book) {
    if (!firstAt.has(e.id) && e.isin !== undefined && !isinOf.has(e.isin)) {
      isinOf.set(e.isin, e.id);
    }
  }
  for (const { index, entry } of unique) {
    if (entry.isin === undefined) continue;
    const owner = isinOf.get(entry.isin);
    if (owner === undefined) isinOf.set(entry.isin, entry.id);
    else if (owner !== entry.id) {
      bad(
        "VALUE_INVALID",
        `[${index}].isin`,
        "the isin is already the isin of another instrument in the master",
      );
    }
  }
  // Security F1: each map as the master reader will see it, through the reader's
  // own schema, so the self-parse in plan() never meets an input fault. The
  // shares are already numbers from 0 to 1, so the schema refuses only a
  // __proto__ key (a record cannot hold it) or the sum in the stored order.
  for (const { index, entry } of unique) {
    for (const m of MAPS) {
      const given = entry.exposures?.[m];
      if (given === undefined) continue;
      const stored = storedShares(given);
      if (storedSharesSchema.safeParse(stored).success) continue;
      bad(
        "VALUE_INVALID",
        `[${index}].exposures.${m}`,
        Object.hasOwn(stored, "__proto__")
          ? "the key __proto__ is not allowed in an exposure map"
          : "the shares of this map do not sum to 1 within 1e-9",
      );
    }
  }
  if (sleeves !== null) {
    for (const { index, entry } of unique) {
      if (entry.sleeve === undefined || entry.sleeve === null) continue;
      if (sleeves.has(entry.sleeve)) continue;
      errors.push({
        code: "SLEEVE_UNKNOWN",
        message: "the sleeve is not a sleeve of the policy head",
        file: given,
        field: `[${index}].sleeve`,
        hint: "give a sleeve of the policy head, or add the sleeve to the policy with capdesk policy set first",
      });
    }
  }
  const [first, ...rest] = errors;
  if (first !== undefined) return { ok: false, errors: [first, ...rest] };
  return { ok: true, entries: unique };
}

/** A master entry and where it comes from: its index in instruments.yaml or in the input. */
export interface Merged {
  entry: InstrumentEntry;
  from: "book" | "input";
  index: number;
}

/** ADR-0009 upsert: input entries replace book entries of the same id; sorted by id. */
export function mergeMaster(
  book: readonly InstrumentEntry[],
  input: readonly Indexed[],
): Merged[] {
  const ids = new Set(input.map((x) => x.entry.id));
  const merged: Merged[] = [];
  book.forEach((entry, index) => {
    if (!ids.has(entry.id)) merged.push({ entry, from: "book", index });
  });
  for (const { index, entry } of input) {
    merged.push({ entry, from: "input", index });
  }
  return merged.sort((a, b) => byCodeUnit(a.entry.id, b.entry.id));
}

/** The stored form: ADR-0006 key order, no null, exposure maps sorted by code unit (rule 3). */
function storedEntry(e: InstrumentEntry): Record<string, unknown> {
  const out: Record<string, unknown> = {
    id: e.id,
    name: e.name,
    type: e.type,
    currency: e.currency,
  };
  if (e.sleeve !== undefined && e.sleeve !== null) out.sleeve = e.sleeve;
  if (e.isin !== undefined) out.isin = e.isin;
  if (e.symbol !== undefined) out.symbol = e.symbol;
  if (e.exchange !== undefined) out.exchange = e.exchange;
  if (e.exposures !== undefined) {
    const x: Record<string, unknown> = {};
    for (const m of MAPS) {
      const shares = e.exposures[m];
      if (shares === undefined) continue;
      // A Map keeps the sorted order; a plain object puts integer-like keys first.
      x[m] = new Map(
        Object.entries(shares).sort(([a], [b]) => byCodeUnit(a, b)),
      );
    }
    out.exposures = x;
  }
  return out;
}

const LIST_CHUNK = 1024;

/**
 * stringifyBook(items.map(map)), built LIST_CHUNK items at a time so no YAML
 * document of the whole list is held (NFR-15), and given up as soon as its UTF-8
 * length passes `maxBytes`. Each item of a top-level block list is written on its
 * own, so the chunks join to the same text; the tests compare the two.
 */
function stringifyWithin<T>(
  items: readonly T[],
  maxBytes: number,
  map: (item: T) => unknown,
): string | undefined {
  if (items.length === 0) return stringifyBook([]);
  const parts: string[] = [];
  let size = 0;
  for (let i = 0; i < items.length; i += LIST_CHUNK) {
    const part = stringifyBook(items.slice(i, i + LIST_CHUNK).map(map));
    size += Buffer.byteLength(part);
    if (size > maxBytes) return undefined;
    parts.push(part);
  }
  return parts.join("");
}

/** Each field's value as comparable text, in ADR-0006 order. */
function fieldValues(e: InstrumentEntry): [string, string][] {
  const out: [string, string][] = KEYS.slice(0, 8).map((k) => [
    k,
    JSON.stringify((e as Record<string, unknown>)[k] ?? null),
  ]);
  for (const m of MAPS) {
    const shares = e.exposures?.[m];
    out.push([
      `exposures.${m}`,
      JSON.stringify(
        shares === undefined
          ? null
          : Object.entries(shares).sort(([a], [b]) => byCodeUnit(a, b)),
      ),
    ]);
  }
  return out;
}

export interface Diff {
  /** New ids, sorted. */
  added: string[];
  /** Replaced ids whose entry changed, sorted, with the changed fields. */
  changed: { id: string; fields: string[] }[];
  unknownsAdded: Unknown[];
  unknownsCleared: string[];
}

function diffOf(
  book: readonly InstrumentEntry[],
  input: readonly Indexed[],
  added: Unknown[],
  cleared: string[],
): Diff {
  const old = new Map(book.map((e) => [e.id, e]));
  const diff: Diff = {
    added: [],
    changed: [],
    unknownsAdded: added,
    unknownsCleared: cleared,
  };
  for (const { entry } of input) {
    const was = old.get(entry.id);
    if (was === undefined) {
      diff.added.push(entry.id);
      continue;
    }
    const before = new Map(fieldValues(was));
    const fields = fieldValues(entry)
      .filter(([k, v]) => before.get(k) !== v)
      .map(([k]) => k);
    if (fields.length > 0) diff.changed.push({ id: entry.id, fields });
  }
  diff.added.sort(byCodeUnit);
  diff.changed.sort((a, b) => byCodeUnit(a.id, b.id));
  return diff;
}

export interface Limits {
  /** The byte bound of checks 1 and 3: VERSION_FILE_MAX_BYTES, smaller in tests. */
  maxBytes: number;
  /** The parse-work budget of check 2: PARSE_WORK_MAX, smaller in tests. */
  parseWorkBudget: number;
}

type Refused = {
  kind: "refused";
  errors: Errors;
  data: Record<string, unknown>;
};

/** VERSION_TOO_LARGE: one error, no file, line, field or data (ADR-0026 gf-arch76). */
function tooLarge(message: string, hint: string): Refused {
  return {
    kind: "refused",
    errors: [{ code: "VERSION_TOO_LARGE", message, hint }],
    data: {},
  };
}

const MASTER_HINT = `the instrument master holds every instrument; the limit is ${VERSION_FILE_MAX_BYTES} bytes (16 MiB)`;
const UNKNOWNS_HINT = `each instrument with no sleeve or no exposure map adds unknowns; give those fields, or set fewer such instruments; the limit is ${VERSION_FILE_MAX_BYTES} bytes (16 MiB)`;

/** The policy head's sleeve ids, null with no head; a head read fault refuses. */
function headSleeves(
  root: string,
): { ok: true; sleeves: Set<string> | null } | Refused {
  const heads = readHeads(root);
  if (!heads.ok) return { kind: "refused", errors: heads.errors, data: {} };
  if (heads.policy === null) return { ok: true, sleeves: null };
  const read = readVersion(root, "policy", heads.policy, "policy");
  if (!read.ok) {
    return { kind: "refused", errors: read.errors, data: read.data ?? {} };
  }
  const stored = readStoredPolicy(read.bytes, read.file);
  if (!stored.ok) return { kind: "refused", errors: [stored.error], data: {} };
  return { ok: true, sleeves: new Set(stored.policy.sleeves.map((s) => s.id)) };
}

/** The ledger seq the apply's entry gets: the last plus 1 (ADR-0009 "Seq source"). */
function nextSeq(root: string): number {
  return (readLedger(root).at(-1)?.seq ?? 0) + 1;
}

interface Built {
  kind: "built";
  master: string;
  unknowns: string;
  masterSha: string;
  unknownsSha: string;
  diff: Diff;
  checked: boolean;
}

/** Steps 1 to 4. Returns only text and the diff, so the parsed values are released. */
function build(
  root: string,
  given: string,
  absPath: string,
  limits: Limits,
): Built | Refused {
  const master = readMaster(root);
  if (!master.ok) return { kind: "refused", errors: master.errors, data: {} };
  const unknowns = readUnknowns(root);
  if (!unknowns.ok) {
    return { kind: "refused", errors: unknowns.errors, data: {} };
  }
  const head = headSleeves(root);
  if (!("ok" in head)) return head;
  const read = readInputFile(absPath, given);
  if (!read.ok) {
    return { kind: "refused", errors: [read.error], data: { errors_total: 1 } };
  }
  const checked = checkInstrumentsInput(
    read.bytes,
    given,
    master.entries,
    head.sleeves,
  );
  if (!checked.ok) {
    const [first, ...rest] = checked.errors.slice(0, CHECK_ERRORS_MAX);
    return {
      kind: "refused",
      errors: [first ?? checked.errors[0], ...rest],
      data: { errors_total: checked.errors.length },
    };
  }
  const merged = mergeMaster(master.entries, checked.entries);
  const text = stringifyWithin(merged, limits.maxBytes, (m) =>
    storedEntry(m.entry),
  );
  if (text === undefined) {
    return tooLarge(
      `the new instrument master would be larger than ${VERSION_FILE_MAX_BYTES} bytes`,
      MASTER_HINT,
    );
  }
  if (parseWork(text, limits.parseWorkBudget) > limits.parseWorkBudget) {
    return tooLarge(
      "the new instrument master would need more parse work than the read limit allows",
      MASTER_HINT,
    );
  }
  const sync = syncUnknowns(
    unknowns.unknowns,
    merged.map((m) => m.entry),
    nextSeq(root),
  );
  const list = stringifyWithin(sync.unknowns, limits.maxBytes, storedUnknown);
  if (list === undefined) {
    return tooLarge(
      `the new unknowns list would be larger than ${VERSION_FILE_MAX_BYTES} bytes`,
      UNKNOWNS_HINT,
    );
  }
  return {
    kind: "built",
    master: text,
    unknowns: list,
    masterSha: master.sha256,
    unknownsSha: unknowns.sha256,
    diff: diffOf(master.entries, checked.entries, sync.added, sync.cleared),
    checked: head.sleeves !== null,
  };
}

type Plan =
  | Refused
  | { kind: "unchanged"; diff: Diff }
  | {
      kind: "write";
      diff: Diff;
      changes: ChangeSet;
      warnings: Problem<WarningCode>[];
    };

const SLEEVES_UNCHECKED: Problem<WarningCode> = {
  code: "SLEEVES_UNCHECKED",
  message: "the book has no policy head, so no sleeve was checked",
  hint: "capdesk policy set checks every instrument sleeve against the policy",
};

/** Group 5 of `instruments set`, shared by the apply (under the lock) and the dry run. */
function plan(
  root: string,
  given: string,
  absPath: string,
  limits: Limits,
): Plan {
  const built = build(root, given, absPath, limits);
  if (built.kind === "refused") return built;
  // The core never writes what its own read refuses (setPolicy precedent).
  const parsed = parseBook(built.master);
  if (!parsed.ok || !z.array(instrumentEntry).safeParse(parsed.value).success) {
    throw new TypeError(
      "setInstruments: the built master does not read back as the instruments schema",
    );
  }
  const bytes = new TextEncoder().encode(built.master);
  if (sha256(bytes) === built.masterSha) {
    return { kind: "unchanged", diff: built.diff };
  }
  const changes: ChangeSet = new Map([[INSTRUMENTS_FILE, bytes]]);
  const list = new TextEncoder().encode(built.unknowns);
  // unknowns.yaml is in the change set only when its bytes change (ADR-0009).
  if (sha256(list) !== built.unknownsSha) changes.set(UNKNOWNS_FILE, list);
  return {
    kind: "write",
    diff: built.diff,
    changes,
    warnings: built.checked ? [] : [{ ...SLEEVES_UNCHECKED }],
  };
}

/** The diff as `data`; the dry run lists the unknowns to add without `first_seen`. */
function diffData(diff: Diff, dryRun: boolean): Record<string, unknown> {
  return {
    added: diff.added,
    changed: diff.changed,
    unknowns_added: diff.unknownsAdded.map((u) =>
      dryRun
        ? {
            id: u.id,
            subject: u.subject,
            field: u.field,
            reason: u.reason,
            raised_in: u.raised_in,
          }
        : storedUnknown(u),
    ),
    unknowns_cleared: diff.unknownsCleared,
  };
}

/**
 * `instruments set <file>`. The dry run builds and checks with no lock and no
 * writer; with `run` it records its proposal in that run, a write (CAP-050). The
 * apply passes the approval to the writer on every call, also when none was given,
 * so the writer refuses with APPROVAL_REQUIRED (Security/NFR R-a).
 */
export function setInstruments(
  root: string,
  asOf: string,
  ctx: Omit<WriteContext, "approval">,
  approval: ApprovalInput | undefined,
  given: string,
  absPath: string,
  /**
   * `maxBytes` and `parseWorkBudget` are for tests only (Limits). `run` is the dry
   * run's `--run <id>` as given.
   */
  opts: { dryRun: boolean; run?: string } & Partial<Limits>,
): CliResult {
  const limits: Limits = {
    maxBytes: opts.maxBytes ?? VERSION_FILE_MAX_BYTES,
    parseWorkBudget: opts.parseWorkBudget ?? PARSE_WORK_MAX,
  };
  if (opts.dryRun) {
    const r = dryRun(
      root,
      ctx,
      opts.run,
      () => plan(root, given, absPath, limits),
      // The master only: unknowns.yaml follows it and is not an approved item.
      (p) =>
        p.kind === "write"
          ? [
              {
                kind: "instruments",
                bytes: builtBytes(p.changes, INSTRUMENTS_FILE),
              },
            ]
          : [],
    );
    if (!r.ok) {
      return { ...fail(COMMAND, asOf, r.errors, r.data), warnings: r.warnings };
    }
    const p = r.plan;
    return succeed(COMMAND, asOf, { ...diffData(p.diff, true), ...r.data }, [
      ...r.warnings,
      ...(p.kind === "unchanged" ? [{ ...NO_CHANGE }] : p.warnings),
    ]);
  }
  let last: Plan | undefined;
  const result = applyChangesOrUnchanged(
    root,
    {
      ...ctx,
      approval: {
        input: approval,
        // One item, from the change set the writer stores (ADR-0012).
        items: (changes) => [
          {
            kind: "instruments",
            id: `sha256:${bareSha256(changes.get(INSTRUMENTS_FILE) ?? new Uint8Array())}`,
          },
        ],
      },
    },
    () => {
      last = plan(root, given, absPath, limits);
      if (last.kind === "refused") return { errors: last.errors };
      // A fresh object per result: the exported NO_CHANGE stays untouched.
      if (last.kind === "unchanged") return { unchanged: { ...NO_CHANGE } };
      return last.changes;
    },
  );
  if (!result.ok) {
    // The plan's own data, or the writer's: the run and items of a run check.
    const data = last?.kind === "refused" ? last.data : result.data;
    return {
      ...fail(COMMAND, asOf, result.errors, data),
      warnings: result.warnings,
    };
  }
  if (last === undefined || last.kind === "refused") {
    throw new TypeError("setInstruments: the writer succeeded without a plan");
  }
  return succeed(
    COMMAND,
    asOf,
    { seq: result.entry?.seq ?? null, ...diffData(last.diff, false) },
    last.kind === "write"
      ? [...result.warnings, ...last.warnings]
      : result.warnings,
  );
}
