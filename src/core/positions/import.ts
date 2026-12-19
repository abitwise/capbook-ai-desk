// `positions import <file> --account <id>` as a library function returning the CLI
// result (CAP-017; ADR-0006, ADR-0007 "Refused import", ADR-0014, ADR-0026
// gf-arch13). The dry run runs the row check and the build with no lock; the
// apply runs the same two inside the writer, after group 3 (HEAD_MOVED, the
// writer's headCheck) and group 4 (the approval). The row check, in this order:
// 1. the input read (one bounded read; the only bytes parsed, hashed and stored);
// 2. the CSV stage (CAP-016), stopping at its first fault;
// 3. the header stage, listing every COLUMN_* fault, then stopping;
// 4. the instrument master read; a fault is the only error (a book fault);
// 5. the rows stage: each row to its first failing step: the cells (CAP-016),
//    identifier resolution (ROW_UNMAPPED), then the holdings step among the rows
//    that resolved (CURRENCY_MISMATCH, then ROW_DUPLICATE);
// then the first CHECK_ERRORS_MAX errors in line order with data.errors_total.
// The master is dropped before planScoped reads the head (F-074-1). Messages are
// fixed text plus numbers, checked currency codes and the `--account` argv value
// (ADR-0007 Output, cap-017-arch); cells and identifiers go in `field` or `data`.
import type { ApprovalInput } from "../book/approval.js";
import { CHECK_ERRORS_MAX } from "../book/config.js";
import { readInputFile } from "../book/input-file.js";
import { bareSha256 } from "../book/ledger.js";
import { readHeads } from "../book/versions.js";
import {
  applyChangesOrUnchanged,
  NO_CHANGE,
  type ChangeSet,
  type WriteContext,
} from "../book/writer.js";
import type { ErrorCode, WarningCode } from "../codes.js";
import { readMaster, type InstrumentEntry } from "../instruments/master.js";
import { joinCommand } from "../model/shell.js";
import { stringifyBook } from "../model/yaml.js";
import { cutKey } from "../policy/schema.js";
import {
  fail,
  succeed,
  type CliResult,
  type Errors,
  type Problem,
} from "../result.js";
import { builtBytes, dryRun } from "../run/proposals.js";
import { readCsv, type CsvProblem } from "./csv.js";
import { diffVersions } from "./diff.js";
import { validateRows, type CsvRow } from "./rows.js";
import { planScoped } from "./store.js";
import {
  byCashKey,
  byPositionKey,
  type CashRow,
  type PositionRow,
  type PositionVersion,
} from "./version.js";

export const IMPORT_COMMAND = "positions import";

/** The command's own arguments, as the CLI resolved them. */
export interface ImportInput {
  /** The file argument as given, and resolved against the working directory. */
  given: string;
  absPath: string;
  /** `--account`, exact. */
  account: string;
  /** `--source` when given; `generic` is used when absent (ADR-0014). */
  source: string | undefined;
  /** The resolved `--as-of`. */
  asOf: string;
}

export type Reason =
  | "NOT_IN_MASTER"
  | "AMBIGUOUS_ISIN"
  | "AMBIGUOUS_SYMBOL"
  | "IDENTIFIERS_DISAGREE"
  | "AMBIGUOUS_ID";

export type Resolution =
  { ok: true; entry: InstrumentEntry } | { ok: false; reason: Reason };

const HINT_CELL =
  "add the instrument with the add command, or change the instrument cell to an id in the instrument master and run the retry command";
const HINT_DISAGREE =
  "the row's identifiers name different instruments in the instrument master; correct the row or the instrument master and run the retry command";
const HINT_NOT_IN_MASTER =
  "add the instrument with the add command, or bind the identifier to an instrument in the instrument master with the map command, then run the retry command";
const HINT_AMBIGUOUS =
  "the identifier matches more than one instrument in the instrument master; bind it to one with the map command, then run the retry command";

const HINT_AMBIGUOUS_ID =
  "the instrument master holds more than one entry with the id this row maps to; restore the instrument master from git and run the retry command";

const ADD_COMMAND = joinCommand([
  "capdesk",
  "instruments",
  "set",
  ".capdesk/scratch/instruments-add.yaml",
  "--dry-run",
]);

/** ADR-0026 sign rule: zero in any written form is not negative. */
const ZERO = /^-?0(\.0+)?$/;

/** The master indexed by id, isin and symbol; each lookup is exact (never folded). */
function indexMaster(entries: readonly InstrumentEntry[]) {
  const by = (key: "id" | "isin" | "symbol") => {
    const map = new Map<string, InstrumentEntry[]>();
    for (const e of entries) {
      const value = e[key];
      if (value === undefined) continue;
      const list = map.get(value);
      if (list === undefined) map.set(value, [e]);
      else list.push(e);
    }
    return (value: string) => map.get(value) ?? [];
  };
  return { id: by("id"), isin: by("isin"), symbol: by("symbol") };
}

/**
 * ADR-0014 "A row with more than one identifier" (cap-017-arch), steps 1 to 4:
 * the `instrument` cell decides alone; otherwise `isin` (0 candidates falls
 * through), then `symbol`; an ambiguous identifier stops. Every other identifier
 * the row carries must agree with the one that decided. One result per row, in
 * row order. Cash rows carry no identifier and are not passed here.
 */
export function resolveRows(
  rows: readonly CsvRow[],
  entries: readonly InstrumentEntry[],
): Resolution[] {
  const master = indexMaster(entries);
  return rows.map((row) => {
    const found = {
      instrument:
        row.instrument === undefined ? undefined : master.id(row.instrument),
      isin: row.isin === undefined ? undefined : master.isin(row.isin),
      symbol: row.symbol === undefined ? undefined : master.symbol(row.symbol),
    };
    let decided: InstrumentEntry;
    let by: keyof typeof found;
    if (found.instrument !== undefined) {
      // ADR-0014 step 2 (cap-017-arch2): a repeated id is never a silent pick.
      if (found.instrument.length > 1)
        return { ok: false, reason: "AMBIGUOUS_ID" };
      const [one] = found.instrument;
      if (one === undefined) return { ok: false, reason: "NOT_IN_MASTER" };
      [decided, by] = [one, "instrument"];
    } else if (found.isin !== undefined && found.isin.length > 1) {
      return { ok: false, reason: "AMBIGUOUS_ISIN" };
    } else if (found.isin?.length === 1) {
      [decided, by] = [found.isin[0] as InstrumentEntry, "isin"];
    } else if (found.symbol === undefined || found.symbol.length === 0) {
      return { ok: false, reason: "NOT_IN_MASTER" };
    } else if (found.symbol.length > 1) {
      return { ok: false, reason: "AMBIGUOUS_SYMBOL" };
    } else {
      [decided, by] = [found.symbol[0] as InstrumentEntry, "symbol"];
    }
    if (master.id(decided.id).length > 1) {
      return { ok: false, reason: "AMBIGUOUS_ID" };
    }
    for (const key of ["instrument", "isin", "symbol"] as const) {
      const candidates = found[key];
      if (key === by || candidates === undefined) continue;
      const elsewhere = candidates.length > 0 && !candidates.includes(decided);
      const otherIsin =
        key === "isin" &&
        decided.isin !== undefined &&
        decided.isin !== row.isin;
      if (elsewhere || otherIsin) {
        return { ok: false, reason: "IDENTIFIERS_DISAGREE" };
      }
    }
    return { ok: true, entry: decided };
  });
}

/** The `--map` kind of an unmapped row, or null when it has none (ADR-0007 cap-017-arch). */
function mapKind(row: CsvRow, reason: Reason): "isin" | "symbol" | null {
  if (
    row.instrument !== undefined ||
    reason === "IDENTIFIERS_DISAGREE" ||
    reason === "AMBIGUOUS_ID"
  ) {
    return null;
  }
  if (reason === "AMBIGUOUS_ISIN") return "isin";
  if (reason === "AMBIGUOUS_SYMBOL") return "symbol";
  return row.isin !== undefined ? "isin" : "symbol";
}

function hintFor(row: CsvRow, reason: Reason): string {
  if (reason === "AMBIGUOUS_ID") return HINT_AMBIGUOUS_ID;
  if (reason === "IDENTIFIERS_DISAGREE") return HINT_DISAGREE;
  if (row.instrument !== undefined) return HINT_CELL;
  return reason === "NOT_IN_MASTER" ? HINT_NOT_IN_MASTER : HINT_AMBIGUOUS;
}

/**
 * The exact import arguments, before `--dry-run` (ADR-0007 Output, cap-017-arch2):
 * each valued option is one `--<flag>=<value>` argument and a file that starts
 * with `-` gets `./`, so a dash-leading value is never parsed as an option and
 * flags a caller adds to the end still parse as flags. Quoted by joinCommand.
 */
function importArgs(input: ImportInput): string[] {
  return [
    "capdesk",
    "positions",
    "import",
    input.given.startsWith("-") ? `./${input.given}` : input.given,
    `--account=${input.account}`,
    ...(input.source === undefined ? [] : [`--source=${input.source}`]),
    `--as-of=${input.asOf}`,
  ];
}

const retryCommand = (input: ImportInput) =>
  joinCommand([...importArgs(input), "--dry-run"]);

/** One `data.unmapped[]` entry (ADR-0007 "Refused import"). */
function unmappedEntry(
  row: CsvRow,
  reason: Reason,
  input: ImportInput,
): Record<string, unknown> {
  const identifiers: Record<string, string> = {};
  for (const key of ["instrument", "isin", "symbol"] as const) {
    const value = row[key];
    if (value !== undefined) identifiers[key] = value;
  }
  const kind = mapKind(row, reason);
  const value = kind === null ? undefined : row[kind];
  // The `instruments set` file of one entry, in ADR-0006 key order; only the
  // owner gives id, name, type and sleeve, so they are null, never guessed.
  const draft = stringifyBook([
    {
      id: null,
      name: null,
      type: null,
      currency: row.currency,
      sleeve: null,
      ...(row.isin === undefined ? {} : { isin: row.isin }),
      ...(row.symbol === undefined ? {} : { symbol: row.symbol }),
    },
  ]);
  return {
    line: row.line,
    account: row.account,
    identifiers,
    currency: row.currency,
    reason,
    instrument_draft: draft,
    add_command: ADD_COMMAND,
    map_command:
      kind === null || value === undefined
        ? null
        : joinCommand([
            ...importArgs(input),
            `--map=${kind}:${value}=<instrument-id>`,
            "--dry-run",
          ]),
  };
}

/** A reader problem as a result error, `file` set to the argument as given. */
function readerError(p: CsvProblem, given: string): Problem<ErrorCode> {
  const out: Problem<ErrorCode> = {
    code: p.code,
    message: p.message,
    file: given,
    line: p.line,
  };
  if (p.field !== undefined) {
    // ADR-0007 Output (gf-arch15): an echoed header name is cut at 64 code points.
    const shown = p.code === "COLUMN_UNKNOWN" ? cutKey(p.field) : undefined;
    if (shown?.cut === true) {
      out.field = shown.text;
      out.message = `${p.message} (name cut to 64 code points)`;
    } else {
      out.field = p.field;
    }
  }
  if (p.hint !== undefined) out.hint = p.hint;
  return out;
}

type Found = {
  problem: Problem<ErrorCode>;
  unmapped?: Record<string, unknown>;
};

type RowCheck =
  | {
      ok: true;
      bytes: Uint8Array;
      positions: PositionRow[];
      cash: CashRow[];
      warnings: Problem<WarningCode>[];
    }
  | { ok: false; errors: Errors; data: Record<string, unknown> };

/** The row-check refusal: the first CHECK_ERRORS_MAX errors and the ADR-0007 data. */
function refuseRows(found: Found[], input: ImportInput): RowCheck {
  const kept = found.slice(0, CHECK_ERRORS_MAX);
  const [first, ...rest] = kept.map((f) => f.problem);
  if (first === undefined) {
    throw new TypeError("refuseRows: a refusal needs an error");
  }
  return {
    ok: false,
    errors: [first, ...rest],
    data: {
      errors_total: found.length,
      unmapped: kept.flatMap((f) => (f.unmapped ? [f.unmapped] : [])),
      retry_command: retryCommand(input),
    },
  };
}

/** Steps 1 to 5 of the row check; the master is local and dropped on return. */
function checkRows(root: string, input: ImportInput): RowCheck {
  const read = readInputFile(input.absPath, input.given);
  if (!read.ok) return refuseRows([{ problem: read.error }], input);
  const csv = readCsv(read.bytes);
  if (!csv.ok) {
    return refuseRows(
      csv.errors.map((p) => ({ problem: readerError(p, input.given) })),
      input,
    );
  }
  const checked = validateRows(csv.table, input.account);
  if (!checked.ok && checked.errors.some((p) => p.code.startsWith("COLUMN_"))) {
    // The header stage lists only COLUMN_* faults and stops there.
    return refuseRows(
      checked.errors.map((p) => ({ problem: readerError(p, input.given) })),
      input,
    );
  }
  const master = readMaster(root);
  if (!master.ok) return { ok: false, errors: master.errors, data: {} };

  const found: (Found & { line: number })[] = checked.ok
    ? []
    : checked.errors.map((p) => ({
        line: p.line,
        problem: readerError(p, input.given),
      }));
  const held = checked.rows.filter((r) => r.type === "position");
  const resolved = resolveRows(held, master.entries);
  const entryOf = new Map<CsvRow, InstrumentEntry>();
  held.forEach((row, i) => {
    const r = resolved[i] as Resolution;
    if (r.ok) {
      entryOf.set(row, r.entry);
      return;
    }
    found.push({
      line: row.line,
      problem: {
        code: "ROW_UNMAPPED",
        message:
          "the row maps to no single instrument in the instrument master",
        file: input.given,
        line: row.line,
        field: "instrument",
        hint: hintFor(row, r.reason),
      },
      unmapped: unmappedEntry(row, r.reason, input),
    });
  });
  // The holdings step, among the rows that resolved, in line order. The first
  // row of a key is the earliest such row, with or without a currency fault.
  const firstLine = new Map<string, number>();
  const positions: PositionRow[] = [];
  const cash: CashRow[] = [];
  for (const row of checked.rows) {
    const entry = entryOf.get(row);
    if (row.type === "position" && entry === undefined) continue;
    const add = (problem: Omit<Problem<ErrorCode>, "file" | "line">) =>
      found.push({
        line: row.line,
        problem: { ...problem, file: input.given, line: row.line },
      });
    if (entry !== undefined && row.currency !== entry.currency) {
      add({
        code: "CURRENCY_MISMATCH",
        message: `the row's currency ${row.currency} differs from the instrument's currency ${entry.currency} in the instrument master`,
        field: "currency",
        hint: "correct the row's currency, or the instrument's currency in the instrument master",
      });
    }
    const key = JSON.stringify(
      entry === undefined ? ["c", row.currency] : ["p", entry.id],
    );
    const first = firstLine.get(key);
    if (first === undefined) {
      firstLine.set(key, row.line);
    } else {
      add({
        code: "ROW_DUPLICATE",
        message: `same holding as line ${first}`,
        field: entry === undefined ? "currency" : "instrument",
        hint: "keep one row per holding; rows are never summed",
      });
    }
    if (entry === undefined) {
      cash.push({
        account: input.account,
        currency: row.currency,
        amount: row.amount ?? "",
      });
    } else {
      positions.push({
        account: input.account,
        instrument: entry.id,
        quantity: row.quantity ?? "",
        cost_basis: row.cost_basis ?? "",
        currency: row.currency,
      });
    }
  }
  if (found.length > 0) {
    // Stable: within one line the steps keep their order.
    return refuseRows(
      found.sort((a, b) => a.line - b.line),
      input,
    );
  }
  const warnings: Problem<WarningCode>[] = checked.rows
    .filter(
      (r) =>
        r.type === "cash" &&
        r.amount !== undefined &&
        r.amount.startsWith("-") &&
        !ZERO.test(r.amount),
    )
    .map((r) => ({
      code: "CASH_NEGATIVE",
      message: `the cash amount is negative for account ${input.account} in ${r.currency}`,
      file: input.given,
      line: r.line,
    }));
  return { ok: true, bytes: read.bytes, positions, cash, warnings };
}

type ImportPlan =
  | { kind: "refused"; errors: Errors; data: Record<string, unknown> }
  | {
      kind: "unchanged";
      headId: string | null;
      positions: PositionRow[];
      cash: CashRow[];
      warnings: Problem<WarningCode>[];
    }
  | {
      kind: "write";
      head: PositionVersion | null;
      headId: string | null;
      version: PositionVersion;
      id: string;
      file: string;
      changes: ChangeSet;
      positions: PositionRow[];
      cash: CashRow[];
      warnings: Problem<WarningCode>[];
    };

/** Group 5 of the import, shared by the dry run (no lock) and the apply (under it). */
export function planImport(root: string, input: ImportInput): ImportPlan {
  const rows = checkRows(root, input);
  if (!rows.ok)
    return { kind: "refused", errors: rows.errors, data: rows.data };
  const hex = bareSha256(rows.bytes);
  const positions = [...rows.positions].sort(byPositionKey);
  const cash = [...rows.cash].sort(byCashKey);
  const plan = planScoped(root, {
    account: input.account,
    asOf: input.asOf,
    positions,
    cash,
    origin: {
      kind: "import",
      account: input.account,
      file: `sha256:${hex}`,
      format: "csv",
      source: input.source ?? "generic",
    },
  });
  if (plan.kind === "refused") {
    return { kind: "refused", errors: plan.errors, data: plan.missing ?? {} };
  }
  const { warnings } = rows;
  if (plan.kind === "unchanged") {
    return {
      kind: "unchanged",
      headId: plan.headId,
      positions,
      cash,
      warnings,
    };
  }
  // The raw file, stored once, byte for byte (ADR-0006 content-addressed).
  plan.changes.set(`imports/${hex.slice(0, 16)}.csv`, rows.bytes);
  return { ...plan, positions, cash, warnings };
}

/** Group 3 (ADR-0014): the flag compared byte for byte with the positions head. */
export function expectHead(root: string, expected: string): Errors | undefined {
  const heads = readHeads(root);
  if (!heads.ok) return heads.errors;
  if ((heads.positions ?? "none") === expected) return undefined;
  return [
    {
      code: "HEAD_MOVED",
      message: "the positions head moved since the dry run",
      field: "expect-head",
      hint: "run the dry run again and pass its data.head",
    },
  ];
}

/**
 * `positions import`. The dry run builds with no lock and no writer; with `run`,
 * its `--run <id>` as given, it records its proposal in that run, a write
 * (CAP-050). The apply passes the approval to the writer on every call, also when
 * none was given, so the writer refuses with APPROVAL_REQUIRED (Security/NFR R-a);
 * `expectHead` is the apply's `--expect-head`, already checked for form by the CLI.
 */
export function importPositions(
  root: string,
  ctx: Omit<WriteContext, "approval" | "headCheck">,
  approval: ApprovalInput | undefined,
  input: ImportInput,
  opts: { dryRun: true; run?: string } | { dryRun: false; expectHead: string },
): CliResult {
  const command = IMPORT_COMMAND;
  const { asOf } = input;
  if (opts.dryRun) {
    const r = dryRun(
      root,
      ctx,
      opts.run,
      () => planImport(root, input),
      // The version, never the raw file (ADR-0012).
      (p) =>
        p.kind === "write"
          ? [{ kind: "positions", bytes: builtBytes(p.changes, p.file) }]
          : [],
    );
    if (!r.ok) {
      return { ...fail(command, asOf, r.errors, r.data), warnings: r.warnings };
    }
    const p = r.plan;
    const data = {
      head: p.headId ?? "none",
      id: p.kind === "write" ? p.id : null,
      positions: p.positions,
      cash: p.cash,
      diff:
        p.kind === "write"
          ? diffVersions(p.head, p.version, { base: p.headId, other: p.id })
          : null,
      ...r.data,
    };
    return succeed(command, asOf, data, [
      ...r.warnings,
      ...p.warnings,
      ...(p.kind === "unchanged" ? [{ ...NO_CHANGE }] : []),
    ]);
  }
  let last: ImportPlan | undefined;
  const result = applyChangesOrUnchanged(
    root,
    {
      ...ctx,
      headCheck: () => expectHead(root, opts.expectHead),
      approval: {
        input: approval,
        // One item, the version this write stores (ADR-0012); the raw file is not one.
        items: () =>
          last?.kind === "write" ? [{ kind: "positions", id: last.id }] : [],
      },
    },
    () => {
      last = planImport(root, input);
      if (last.kind === "refused") return { errors: last.errors };
      // A fresh object per result: the exported NO_CHANGE stays untouched.
      if (last.kind === "unchanged") return { unchanged: { ...NO_CHANGE } };
      return last.changes;
    },
  );
  if (!result.ok) {
    return {
      ...fail(
        command,
        asOf,
        result.errors,
        // The plan's own data, or the writer's: the run and items of a run check.
        last?.kind === "refused" ? last.data : result.data,
      ),
      warnings: result.warnings,
    };
  }
  if (last === undefined || last.kind === "refused") {
    throw new TypeError("importPositions: the writer succeeded without a plan");
  }
  if (result.entry === null) {
    // The lock's warnings, then CASH_NEGATIVE, then the trailing NO_CHANGE.
    const w = result.warnings;
    return succeed(command, asOf, { id: null, file: null }, [
      ...w.slice(0, -1),
      ...last.warnings,
      ...w.slice(-1),
    ]);
  }
  if (last.kind !== "write") {
    throw new TypeError("importPositions: a write without a built version");
  }
  return succeed(command, asOf, { id: last.id, file: last.file }, [
    ...result.warnings,
    ...last.warnings,
  ]);
}
