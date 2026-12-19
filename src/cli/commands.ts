// The command registry (ADR-0007). A later command keeps its logic in src/core and
// registers a thin spec here; src/cli only parses, injects and prints.
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import type { ParseArgsOptionsConfig } from "node:util";
import type { ErrorCode } from "../core/codes.js";
import { fail, succeed, type CliResult, type Problem } from "../core/result.js";
import { byCodeUnit } from "../core/model/order.js";
import { escapeValue, quoteValue } from "../core/model/escape.js";
import { adapterGenerate, readKit } from "../core/adapters/command.js";
import type { ApprovalInput } from "../core/book/approval.js";
import { CHECK_ERRORS_MAX } from "../core/book/config.js";
import { doctor } from "../core/book/doctor.js";
import { context } from "../core/packs/command.js";
import { packBuilders, type BookBuilder } from "../core/packs/registry.js";
import { show } from "../core/packs/show.js";
import { initBook } from "../core/book/init.js";
import { COMPUTE_COMMAND, compute } from "../core/compute/command.js";
import type { ComputeData } from "../core/compute/figures.js";
import { BLOCK_KINDS } from "../core/render/blocks.js";
import { render, renderCommandName } from "../core/render/command.js";
import { DIFF_COMMAND, diffPositions } from "../core/positions/commands.js";
import { importPositions } from "../core/positions/import.js";
import { FULL_ID } from "../core/book/versions.js";
import { adoptPaths, type Profile } from "../core/book/writer.js";
import { setInstruments } from "../core/instruments/set.js";
import { isIsoDate } from "../core/model/date.js";
import { setPrice } from "../core/prices/set.js";
import {
  abandonRun,
  finishRun,
  runStatus,
  startRun,
  type DispatchMode,
  type RunOptions,
} from "../core/run/commands.js";
import { RUN_ID, WORKFLOWS, type Workflow } from "../core/run/manifest.js";
import {
  setPolicy,
  showPolicy,
  validatePolicy,
} from "../core/policy/commands.js";

export type { Profile };

/** Parsed flag values by name; a repeatable flag (`multiple`) holds its values in argv order. */
export type FlagValues = Record<
  string,
  string | boolean | string[] | undefined
>;

export interface CommandArgs {
  /** Absolute book root: --book resolved against the working directory. */
  book: string;
  /** The working directory, to resolve a caller's input file path. */
  cwd: string;
  /** YYYY-MM-DD, a real calendar date. */
  asOf: string;
  profile: Profile;
  /** ISO-8601 UTC, for audit timestamps only (ADR-0002 rule 1). */
  now: string;
  /** The positionals after the command name. */
  positionals: string[];
  /** The command's own parsed flags (globals removed). */
  flags: FlagValues;
  /** Host name and process id, for the book lock (ADR-0004 step 2). */
  host: string;
  pid: number;
  /**
   * The one approval from argv (ADR-0012), set only when `gated` is true. Pass it
   * to the writer as WriteContext.approval.input, even when undefined, so the
   * writer refuses a missing approval with APPROVAL_REQUIRED.
   */
  approval?: ApprovalInput;
}

export interface CommandSpec {
  /** One or more words, e.g. "run start". */
  name: string;
  summary: string;
  takesAsOf: boolean;
  /**
   * The command acts on an existing book. The CLI then checks, before the
   * handler: NOT_A_BOOK, then PROFILE_DENIED for a `mutates` command, then the
   * config for a read (ADR-0026 refusal order).
   */
  opensBook: boolean;
  /**
   * The command writes the book; `--profile readonly` refuses it (NFR-04). A
   * predicate on the command's own parsed flags when only some forms write
   * (`policy set` without `--dry-run`).
   */
  mutates: boolean | ((flags: FlagValues) => boolean);
  /** The command's own flags; the globals are added by the CLI. */
  options: ParseArgsOptionsConfig;
  /**
   * The positional count: `min..max`, and when `counts` is given, only those
   * counts (ADR-0007 gf-arch22). A count inside `min..max` that is not in
   * `counts` is ARGUMENT_MISSING, checked in usage stage 3 from argv alone.
   */
  positionals: { min: number; max: number; counts?: readonly number[] };
  /** Unconditionally required flags, names without dashes (ADR-0007 gf-arch10). */
  requiredFlags?: readonly string[];
  /**
   * The values of the command's own flags, from argv in usage stage 2, after the
   * required flags (CAP-021, ADR-0026 gf-arch81 step 1). Checks only flags that
   * are present and non-empty; messages hold no argv text (ADR-0007 gf-arch22).
   */
  checkFlags?(flags: FlagValues): Problem<ErrorCode>[];
  /**
   * The command diagnoses the book (doctor, ADR-0026 gf-arch26): the book gate
   * runs only the existence form of the book check, so no profile, scan or config
   * check stops it; the command reports those faults itself.
   */
  diagnoses?: boolean;
  /**
   * The gf-arch20 predicate on the command's own parsed flags: true when this run
   * is a gated apply that needs the owner's approval (ADR-0012). Absent means not
   * gated, so --approval and --approval-file give APPROVAL_NOT_APPLICABLE in
   * step 1. Contract (Security/NFR R-a): when this returns true, the handler
   * passes WriteContext.approval to the writer, or the approval is dropped.
   */
  gated?(flags: FlagValues): boolean;
  run(args: CommandArgs): CliResult | Promise<CliResult>;
  text(result: CliResult): string;
  /**
   * Text mode only: lines from a refusal's `data`, written to stderr after the
   * problem lines (plan Q6). Untrusted names belong here, never in a message.
   * Each line starts with two spaces, a lowercase label and `: ` (ADR-0007 gf-arch31).
   */
  refusalText?(result: CliResult): string;
}

export type Registry = readonly CommandSpec[];

/** `capdesk init [--dispatch auto|role-load]` (CAP-007). */
export const initCommand: CommandSpec = {
  name: "init",
  summary: "Create a book in an empty directory",
  takesAsOf: false,
  opensBook: false,
  mutates: true,
  options: { dispatch: { type: "string" } },
  positionals: { min: 0, max: 0 },
  run: (args) => {
    const { dispatch } = args.flags;
    const result = initBook({
      book: args.book,
      dispatch: typeof dispatch === "string" ? dispatch : undefined,
      profile: args.profile,
      now: args.now,
      pid: args.pid,
      host: args.host,
    });
    return result.ok
      ? succeed("init", args.asOf, result.data, result.warnings)
      : {
          ...fail("init", args.asOf, result.errors, result.data),
          warnings: result.warnings,
        };
  },
  text: (result) =>
    `initialised a book in ${escapeValue(String(result.data.book))}\n`,
  refusalText: (result) => {
    const { entries } = result.data;
    return Array.isArray(entries)
      ? entries
          .map((name) => `  entry: ${escapeValue(String(name))}\n`)
          .join("")
      : "";
  },
};

type Row = Record<string, string>;
type Lists = { added: Row[]; removed: Row[]; changed: Row[] };

/**
 * One text line per field: `<name>: <value>`, or `<name>: <from> -> <to>` on a
 * changed entry when the field changed. Every value goes through the value escape.
 */
function fieldsText(fields: readonly string[], row: Row, to?: Row): string {
  return fields
    .map((f) => {
      const from = escapeValue(String(row[f]));
      return to === undefined || to[f] === row[f]
        ? `${f}: ${from}`
        : `${f}: ${from} -> ${escapeValue(String(to[f]))}`;
    })
    .join(", ");
}

const DIFF_LISTS: readonly [string, readonly string[]][] = [
  [
    "positions",
    ["account", "instrument", "quantity", "cost_basis", "currency"],
  ],
  ["cash", ["account", "currency", "amount"]],
  ["accounts", ["account", "as_of"]],
];

/**
 * One line per change in data order (positions, cash, accounts; added, removed,
 * changed), each starting with fixed literal text. An empty diff is one line.
 */
function diffText(diffData: Record<string, unknown>): string {
  const lines: string[] = [];
  for (const [list, fields] of DIFF_LISTS) {
    const diff = diffData[list] as Lists;
    for (const row of diff.added) {
      lines.push(`${list} added: ${fieldsText(fields, row)}\n`);
    }
    for (const row of diff.removed) {
      lines.push(`${list} removed: ${fieldsText(fields, row)}\n`);
    }
    for (const entry of diff.changed) {
      const { from, to } = entry as unknown as { from: Row; to: Row };
      lines.push(`${list} changed: ${fieldsText(fields, from, to)}\n`);
    }
  }
  return lines.length === 0 ? "no changes\n" : lines.join("");
}

/**
 * `capdesk positions diff [<a> <b>]` (CAP-062): what changed between two position
 * versions; with no argument, the head against its parent (ADR-0007 gf-arch22,
 * ADR-0026 gf-arch22). A read: no lock, no --as-of, not gated.
 */
export const positionsDiffCommand: CommandSpec = {
  name: DIFF_COMMAND,
  summary: "Show what changed between two position versions",
  takesAsOf: false,
  opensBook: true,
  mutates: false,
  options: {},
  positionals: { min: 0, max: 2, counts: [0, 2] },
  run: (args) => diffPositions(args.book, args.asOf, args.positionals),
  text: (result) => diffText(result.data),
};

/** `capdesk doctor` (CAP-008): every change made around the core, with its code. */
export const doctorCommand: CommandSpec = {
  name: "doctor",
  summary: "Report changes made to the book outside the core",
  takesAsOf: false,
  opensBook: true,
  mutates: false,
  diagnoses: true,
  options: {},
  positionals: { min: 0, max: 0 },
  run: (args) => {
    const { errors, data } = doctor(args.book);
    const [first, ...rest] = errors;
    return first === undefined
      ? succeed("doctor", args.asOf, { ...data })
      : fail("doctor", args.asOf, [first, ...rest], { ...data });
  },
  text: (result) =>
    `no findings (${String(result.data.entries)} ledger entries, ${String(result.data.paths)} ledgered paths)\n`,
};

/**
 * `capdesk ledger adopt <path>...` (CAP-009, ADR-0011 gf-arch52 Q3): records
 * allowed edits made outside capdesk. Always gated (ADR-0012); exempt from step
 * 2a but refused on CHAIN_BROKEN; takes no --run, so its entry has run: null
 * (ADR-0024). The paths are book-relative and never opened by the CLI.
 */
export const ledgerAdoptCommand: CommandSpec = {
  name: "ledger adopt",
  summary: "Record allowed edits made outside capdesk",
  takesAsOf: false,
  opensBook: true,
  mutates: true,
  options: {},
  positionals: { min: 1, max: Number.MAX_SAFE_INTEGER },
  gated: () => true,
  run: (args) => {
    const result = adoptPaths(
      args.book,
      {
        command: "ledger adopt",
        profile: args.profile,
        run: null,
        now: args.now,
        pid: args.pid,
        host: args.host,
        approval: { input: args.approval, items: () => [] },
      },
      args.positionals,
    );
    if (!result.ok) {
      return {
        ...fail("ledger adopt", args.asOf, result.errors),
        warnings: result.warnings,
      };
    }
    return succeed(
      "ledger adopt",
      args.asOf,
      {
        seq: result.entry.seq,
        adopted: result.entry.files.map((f) => f.path),
      },
      result.warnings,
    );
  },
  text: (result) => {
    const adopted = Array.isArray(result.data.adopted)
      ? result.data.adopted.map(String)
      : [];
    return `adopted ${String(adopted.length)} ${adopted.length === 1 ? "path" : "paths"} in ledger entry ${String(result.data.seq)}\n${adopted.map((p) => `  path: ${escapeValue(p)}\n`).join("")}`;
  },
};

/**
 * Refusal data of the capped policy check (ADR-0007 gf-arch42): the cut line
 * directly after the last error line, then each kept SLEEVE_IN_USE pair, both
 * values in the quoted form (gf-arch51).
 */
function policyRefusalText(result: CliResult): string {
  const { errors_total: total, sleeves_in_use: pairs } = result.data;
  const cut =
    typeof total === "number" && total > CHECK_ERRORS_MAX
      ? `  shown: ${CHECK_ERRORS_MAX} of ${total} errors; fix these and run the command again to see the rest.\n`
      : "";
  const lines = Array.isArray(pairs)
    ? pairs
        .map(
          (p: { instrument?: unknown; sleeve?: unknown }) =>
            `  instrument: ${quoteValue(String(p.instrument))}, sleeve: ${quoteValue(String(p.sleeve))}\n`,
        )
        .join("")
    : "";
  return cut + lines;
}

/** The `<file>` positional, as given and resolved against the working directory. */
function inputFile(args: CommandArgs): { given: string; absPath: string } {
  const given = args.positionals[0] ?? "";
  return { given, absPath: path.resolve(args.cwd, given) };
}

const headLines = (data: Record<string, unknown>, id: unknown) =>
  `head: ${escapeValue(String(id))}\nfile: ${escapeValue(String(data.file))}\n`;

/** `--instruments <draft>`, as given and resolved against the working directory (CAP-011). */
function instrumentsFlag(
  args: CommandArgs,
): { given: string; absPath: string } | undefined {
  const given = args.flags.instruments;
  return typeof given === "string"
    ? { given, absPath: path.resolve(args.cwd, given) }
    : undefined;
}

/** `capdesk policy validate [<file>] [--instruments <draft>]` (CAP-010, CAP-011). */
export const policyValidateCommand: CommandSpec = {
  name: "policy validate",
  summary: "Check a policy file, or the book's policy head",
  takesAsOf: false,
  opensBook: true,
  mutates: false,
  options: { instruments: { type: "string" } },
  positionals: { min: 0, max: 1 },
  run: (args) =>
    validatePolicy(
      args.book,
      args.asOf,
      args.positionals.length === 0 ? undefined : inputFile(args),
      instrumentsFlag(args),
    ),
  text: (result) => {
    const applied = result.data.defaults_applied;
    return `the policy is valid\n${
      Array.isArray(applied)
        ? applied
            .map((p) => `  default applied: ${escapeValue(String(p))}\n`)
            .join("")
        : ""
    }`;
  },
  refusalText: policyRefusalText,
};

/** `capdesk policy show` (CAP-010). */
export const policyShowCommand: CommandSpec = {
  name: "policy show",
  summary: "Print the book's policy head",
  takesAsOf: false,
  opensBook: true,
  mutates: false,
  options: {},
  positionals: { min: 0, max: 0 },
  run: (args) => showPolicy(args.book, args.asOf),
  text: (result) =>
    `${headLines(result.data, result.data.head)}\n${String(result.data.policy)}`,
};

const applies = (flags: FlagValues) => flags["dry-run"] !== true;

// `--run <id>` on a gated command (ADR-0021): the dry run records its proposal in
// the run (decision 2), the apply needs its PASS verdict there (decision 5).

/** The apply writes the book, and so does a dry run that records its proposal. */
const writes = (flags: FlagValues) => applies(flags) || flags.run !== undefined;

const runFlag = ({ flags }: CommandArgs) =>
  given(flags.run) ? flags.run : undefined;

/** The apply's run, for the writer's context; a dry run takes its own as an option. */
const applyRun = (args: CommandArgs) =>
  applies(args.flags) ? (runFlag(args) ?? null) : null;

/** One line on a dry run with `--run`: the proposal's path, or none for null. */
function proposalLine({ proposal }: Record<string, unknown>): string {
  if (proposal === undefined) return "";
  const file = (proposal as { path: string } | null)?.path ?? "none";
  return `proposal: ${escapeValue(file)}\n`;
}

/**
 * The run, and for VERDICT_REQUIRED each item with its latest verdict, of a gated
 * apply that a run check refused (CAP-051); nothing for any other refusal.
 */
function runCheckText({ data, errors }: CliResult): string {
  const code = errors[0]?.code;
  if (code !== "RUN_FLAG_REQUIRED" && code !== "VERDICT_REQUIRED") return "";
  const items = (data.items ?? []) as Record<
    "kind" | "id" | "verdict",
    string
  >[];
  return [
    `  run: ${escapeValue(String(data.run))}\n`,
    ...items.map(
      (i) =>
        `  item: ${escapeValue(i.kind)} ${escapeValue(i.id)}, verdict: ${escapeValue(i.verdict)}\n`,
    ),
  ].join("");
}

/**
 * `capdesk policy set <file> [--run <id>] [--dry-run [--instruments <draft>]]`;
 * gated when applying (CAP-010, ADR-0012; `--instruments` CAP-011, ADR-0021).
 */
export const policySetCommand: CommandSpec = {
  name: "policy set",
  summary: "Store a policy file as the book's new policy version",
  takesAsOf: false,
  opensBook: true,
  mutates: writes,
  gated: applies,
  options: {
    "dry-run": { type: "boolean" },
    instruments: { type: "string" },
    run: { type: "string" },
  },
  positionals: { min: 1, max: 1 },
  run: (args) => {
    const { given, absPath } = inputFile(args);
    return setPolicy(
      args.book,
      args.asOf,
      {
        command: "policy set",
        profile: args.profile,
        run: applyRun(args),
        now: args.now,
        pid: args.pid,
        host: args.host,
      },
      // R-a: the approval goes to the writer on every apply, even when undefined.
      args.approval,
      given,
      absPath,
      {
        dryRun: !applies(args.flags),
        instruments: instrumentsFlag(args),
        run: runFlag(args),
      },
    );
  },
  text: (result) =>
    typeof result.data.version === "string"
      ? `${headLines(result.data, result.data.id)}${proposalLine(result.data)}\n${result.data.version}`
      : headLines(result.data, result.data.id),
  refusalText: (result) =>
    `${policyRefusalText(result)}${runCheckText(result)}`,
};

/**
 * The `instruments set` lines in data order, each starting with fixed text: the
 * ledger entry on an apply, then added and changed ids, then the unknowns added
 * and cleared. Ids, subjects and fields match fixed patterns; values still go
 * through the value escape. Nothing to list is the one line `no changes`.
 */
function instrumentsText(result: CliResult): string {
  const d = result.data;
  const list = (v: unknown) => (Array.isArray(v) ? (v as unknown[]) : []);
  const lines: string[] = [];
  if (typeof d.seq === "number") lines.push(`ledger entry: ${d.seq}\n`);
  for (const id of list(d.added)) {
    lines.push(`instrument added: ${escapeValue(String(id))}\n`);
  }
  for (const c of list(d.changed) as { id: unknown; fields: unknown }[]) {
    lines.push(
      `instrument changed: ${escapeValue(String(c.id))}; fields: ${list(c.fields).map(String).join(", ")}\n`,
    );
  }
  for (const u of list(d.unknowns_added) as {
    subject: unknown;
    field: unknown;
  }[]) {
    lines.push(
      `unknown added: ${escapeValue(String(u.subject))} ${escapeValue(String(u.field))}\n`,
    );
  }
  for (const id of list(d.unknowns_cleared)) {
    lines.push(`unknown cleared: ${escapeValue(String(id))}\n`);
  }
  return lines.length === 0 ? "no changes\n" : lines.join("");
}

/**
 * `capdesk instruments set <file> [--run <id>] [--dry-run]` (CAP-011, ADR-0009): a
 * partial upsert of the instrument master; gated when applying (ADR-0012).
 */
export const instrumentsSetCommand: CommandSpec = {
  name: "instruments set",
  summary: "Add or replace entries in the book's instrument master",
  takesAsOf: false,
  opensBook: true,
  mutates: writes,
  gated: applies,
  options: { "dry-run": { type: "boolean" }, run: { type: "string" } },
  positionals: { min: 1, max: 1 },
  run: (args) => {
    const { given, absPath } = inputFile(args);
    return setInstruments(
      args.book,
      args.asOf,
      {
        command: "instruments set",
        profile: args.profile,
        run: applyRun(args),
        now: args.now,
        pid: args.pid,
        host: args.host,
      },
      // R-a: the approval goes to the writer on every apply, even when undefined.
      args.approval,
      given,
      absPath,
      { dryRun: !applies(args.flags), run: runFlag(args) },
    );
  },
  text: (result) => `${proposalLine(result.data)}${instrumentsText(result)}`,
  // Of policyRefusalText the cut line only: this check has no SLEEVE_IN_USE pairs.
  refusalText: (result) =>
    `${policyRefusalText(result)}${runCheckText(result)}`,
};

const CURRENCY = /^[A-Z]{3}$/;

/** A non-empty string flag value; an empty one is FLAG_VALUE_INVALID already. */
const given = (v: FlagValues[string]): v is string =>
  typeof v === "string" && v !== "";

/**
 * `capdesk prices set <instrument|pair> <value> --date <d> --currency <c>`
 * (CAP-021, ADR-0026 gf-arch81): adds one manual close or FX rate. Not gated.
 */
export const pricesSetCommand: CommandSpec = {
  name: "prices set",
  summary: "Record a manual close or FX rate for a date",
  takesAsOf: false,
  opensBook: true,
  mutates: true,
  options: { date: { type: "string" }, currency: { type: "string" } },
  positionals: { min: 2, max: 2 },
  requiredFlags: ["date", "currency"],
  checkFlags: ({ date, currency }) => {
    const faults: Problem<ErrorCode>[] = [];
    if (given(date) && !isIsoDate(date)) {
      faults.push({
        code: "FLAG_VALUE_INVALID",
        message: "--date must be a real calendar date YYYY-MM-DD",
        field: "date",
      });
    }
    if (given(currency) && !CURRENCY.test(currency)) {
      faults.push({
        code: "FLAG_VALUE_INVALID",
        message: "--currency must be three capital letters",
        field: "currency",
      });
    }
    return faults;
  },
  run: (args) =>
    setPrice(
      args.book,
      args.asOf,
      {
        command: "prices set",
        profile: args.profile,
        run: null,
        now: args.now,
        pid: args.pid,
        host: args.host,
      },
      {
        subject: args.positionals[0] ?? "",
        value: args.positionals[1] ?? "",
        date: String(args.flags.date),
        currency: String(args.flags.currency),
      },
    ),
  text: (result) =>
    `${typeof result.data.seq === "number" ? `ledger entry: ${result.data.seq}` : "no changes"}\nfile: ${escapeValue(String(result.data.file))}\n`,
};

const SOURCE = /^[a-z0-9][a-z0-9-]{0,63}$/;

/**
 * Refusal data of a refused import (ADR-0007 "Refused import", Tech Lead plan):
 * the cut line, then per kept unmapped row its line and reason, the identifiers
 * it carried (quoted form), the add command, the map command (none when null)
 * and the draft, then the retry command. Values go through the value escape.
 * Nothing when `data` has no `unmapped` (a usage, head or book refusal).
 */
function importRefusalText(result: CliResult): string {
  const { errors_total: total, unmapped, retry_command: retry } = result.data;
  if (!Array.isArray(unmapped)) return "";
  const cut =
    typeof total === "number" && total > CHECK_ERRORS_MAX
      ? `  shown: ${CHECK_ERRORS_MAX} of ${total} errors; fix these and run the command again to see the rest.\n`
      : "";
  const entries = (unmapped as Record<string, unknown>[]).map((u) => {
    const ids = (u.identifiers ?? {}) as Record<string, unknown>;
    return [
      `  unmapped: line ${String(u.line)}, reason ${String(u.reason)}\n`,
      ...(["instrument", "isin", "symbol"] as const)
        .filter((key) => typeof ids[key] === "string")
        .map((key) => `  ${key}: ${quoteValue(String(ids[key]))}\n`),
      `  add: ${escapeValue(String(u.add_command))}\n`,
      typeof u.map_command === "string"
        ? `  map: ${escapeValue(u.map_command)}\n`
        : "",
      `  draft: ${escapeValue(String(u.instrument_draft))}\n`,
    ].join("");
  });
  return `${cut}${entries.join("")}  retry: ${escapeValue(String(retry))}\n`;
}

/**
 * `capdesk positions import <file> --account <id> [--source <name>]
 * [--run <id>] [--dry-run] [--expect-head <id|none>]` (CAP-017; ADR-0007,
 * ADR-0014, ADR-0026): replaces one account's rows from a broker CSV export;
 * gated when applying (ADR-0012).
 */
export const positionsImportCommand: CommandSpec = {
  name: "positions import",
  summary: "Replace one account's positions from a broker CSV export",
  takesAsOf: true,
  opensBook: true,
  mutates: writes,
  gated: applies,
  options: {
    account: { type: "string" },
    source: { type: "string" },
    "dry-run": { type: "boolean" },
    "expect-head": { type: "string" },
    run: { type: "string" },
  },
  positionals: { min: 1, max: 1 },
  requiredFlags: ["account"],
  // From argv, after the required flags: --expect-head, then --source. An empty
  // value is FLAG_VALUE_INVALID already, so it is skipped here (SA E3).
  checkFlags: (flags) => {
    const faults: Problem<ErrorCode>[] = [];
    const head = flags["expect-head"];
    if (applies(flags) && head === undefined) {
      faults.push({
        code: "FLAG_MISSING",
        message: "positions import requires --expect-head without --dry-run",
        field: "expect-head",
        hint: "pass --expect-head with the dry run's data.head",
      });
    } else if (given(head) && !applies(flags)) {
      faults.push({
        code: "FLAG_NOT_APPLICABLE",
        message:
          "--expect-head applies only to positions import without --dry-run",
        field: "expect-head",
        hint: "run the dry run without --expect-head and pass its data.head on the apply",
      });
    } else if (given(head) && head !== "none" && !FULL_ID.test(head)) {
      faults.push({
        code: "FLAG_VALUE_INVALID",
        message:
          "--expect-head must be none or sha256: followed by 64 lowercase hex digits",
        field: "expect-head",
        hint: "pass the dry run's data.head as it is",
      });
    }
    const { source } = flags;
    if (given(source) && !SOURCE.test(source)) {
      faults.push({
        code: "FLAG_VALUE_INVALID",
        message:
          "--source must be 1 to 64 of a-z, 0-9 and -, starting with a letter or digit",
        field: "source",
      });
    }
    return faults;
  },
  run: (args) => {
    const { given: file, absPath } = inputFile(args);
    const { source } = args.flags;
    const head = args.flags["expect-head"];
    return importPositions(
      args.book,
      {
        command: "positions import",
        profile: args.profile,
        run: applyRun(args),
        now: args.now,
        pid: args.pid,
        host: args.host,
      },
      // R-a: the approval goes to the writer on every apply, even when undefined.
      args.approval,
      {
        given: file,
        absPath,
        account: String(args.flags.account),
        source: typeof source === "string" ? source : undefined,
        asOf: args.asOf,
      },
      applies(args.flags)
        ? { dryRun: false, expectHead: String(head) }
        : { dryRun: true, run: runFlag(args) },
    );
  },
  // The dry run: the head, the built id (none on NO_CHANGE), the proposal (with
  // --run only) and the diff lines; the apply: the stored id and file, or `no
  // changes` on NO_CHANGE.
  text: (result) => {
    const d = result.data;
    if (!("head" in d)) {
      return typeof d.id === "string"
        ? `id: ${escapeValue(d.id)}\nfile: ${escapeValue(String(d.file))}\n`
        : "no changes\n";
    }
    const id = typeof d.id === "string" ? d.id : "none";
    const diff =
      d.diff === null
        ? "no changes\n"
        : diffText(d.diff as Record<string, unknown>);
    return `head: ${escapeValue(String(d.head))}\nid: ${escapeValue(id)}\n${proposalLine(d)}${diff}`;
  },
  refusalText: (result) =>
    `${importRefusalText(result)}${runCheckText(result)}`,
};

/** A text-mode line of `compute` lists one `<label> <value>` per limit; null is not checked. */
const limitText = (label: string, v: string | null, unit: string) =>
  v === null ? `${label} not checked` : `${label} ${v}${unit}`;

/**
 * The `compute` lines in data order, each starting with fixed text (CAP-022 plan).
 * Sleeve and account ids and sector, country and currency names (CAP-023) are
 * owner text in the quoted form (ADR-0007 gf-arch51);
 * every other book value goes through the value escape. Stored figures print as
 * stored.
 */
function computeText(result: CliResult): string {
  const d = result.data as ComputeData;
  const e = (s: string) => escapeValue(s);
  const lines = [
    `policy: ${e(d.inputs.policy)}`,
    `positions: ${e(d.inputs.positions)}`,
    `prices: ${e(d.inputs.prices)}`,
    `base currency: ${e(d.base_currency)}`,
    ...d.prices.closes.map(
      (c) =>
        `close: ${e(c.instrument)}, date: ${e(c.date)}, close: ${e(c.close)}, currency: ${e(c.currency)}, age: ${c.age}, stale: ${c.stale ? "yes" : "no"}`,
    ),
    ...d.prices.fx.map(
      (r) =>
        `rate: ${e(r.base)}/${e(r.quote)}, date: ${e(r.date)}, rate: ${e(r.rate)}, age: ${r.age}, stale: ${r.stale ? "yes" : "no"}`,
    ),
    ...d.accounts.map(
      (a) =>
        `account: ${quoteValue(a.account)}, as of: ${e(a.as_of)}, age: ${a.age}, stale: ${a.stale ? "yes" : "no"}`,
    ),
    `value: ${d.value} ${e(d.base_currency)}`,
    d.coverage.share_pct === null
      ? `coverage: valued ${d.coverage.valued} of ${d.coverage.holdings} holdings`
      : `coverage: valued ${d.coverage.valued} of ${d.coverage.holdings} holdings (${d.coverage.share_pct}%)`,
    ...d.unvalued.positions.map(
      (p) =>
        `unvalued position: account: ${quoteValue(p.account)}, instrument: ${e(p.instrument)}, quantity: ${e(p.quantity)}, cost basis: ${e(p.cost_basis)}, currency: ${e(p.currency)}, reason: ${p.reason}`,
    ),
    ...d.unvalued.cash.map(
      (c) =>
        `unvalued cash: account: ${quoteValue(c.account)}, currency: ${e(c.currency)}, amount: ${e(c.amount)}, reason: ${c.reason}`,
    ),
    ...d.no_sleeve.map((i) => `no sleeve: ${e(i)}`),
    `limits: ${[
      limitText("drift abs", d.limits.drift_abs_pp, " pp"),
      limitText("drift rel", d.limits.drift_rel_pct, "%"),
      limitText(
        "position max at market",
        d.limits.position_max_at_market_pct,
        "%",
      ),
    ].join(", ")}`,
    `concentration limits: ${[
      limitText("sector max", d.limits.sector_max_pct, "%"),
      limitText("country max", d.limits.country_max_pct, "%"),
      limitText(
        "non-base currency max",
        d.limits.non_base_currency_max_pct,
        "%",
      ),
    ].join(", ")}`,
  ];
  if (d.weights === null) {
    lines.push("weights: not computed (see warnings)");
  } else {
    for (const p of d.weights.positions) {
      lines.push(
        `position: ${e(p.instrument)}, value: ${p.value}, weight: ${p.weight_pct}%`,
      );
    }
    for (const s of d.weights.sleeves) {
      const rel =
        s.drift_rel_pct === null
          ? "drift rel: none (target 0)"
          : `drift rel: ${s.drift_rel_pct}%`;
      lines.push(
        `sleeve: ${quoteValue(s.sleeve)}, target: ${s.target_pct}%, value: ${s.value}, weight: ${s.weight_pct}%, drift: ${s.drift_pp} pp, ${rel}`,
      );
    }
    const c = d.weights.cash_no_sleeve;
    if (c !== null) {
      lines.push(
        `Cash (no sleeve): value: ${c.value}, weight: ${c.weight_pct}%`,
      );
    }
  }
  const b = d.cash_buckets;
  lines.push(
    b === null
      ? "cash buckets: not computed (see warnings)"
      : `cash buckets: cash ${b.cash}, permanent ${b.permanent}, excess ${b.excess}, shortfall ${b.shortfall}`,
  );
  // CAP-023 (ADR-0017 decision 15): names are owner text in the quoted form.
  const conc = d.concentration;
  const gaps = d.exposure_gaps;
  const nameLines = (
    label: string,
    names: { name: string; value: string; share_pct: string }[],
  ) =>
    names.map(
      (n) =>
        `${label}: ${quoteValue(n.name)}, value: ${n.value}, share: ${n.share_pct}%`,
    );
  if (conc === null) {
    lines.push("concentration: not computed (see warnings)");
  } else {
    for (const [dim, c] of [
      ["sector", conc.sector],
      ["country", conc.country],
    ] as const) {
      lines.push(
        ...nameLines(dim, c.names),
        `Cash (no ${dim}): value: ${c.cash.value}, share: ${c.cash.share_pct}%`,
        `${dim} coverage: ${c.coverage_pct}%, gaps: ${gaps[dim].length}`,
      );
    }
    lines.push(
      ...nameLines("currency", conc.currency.names),
      `currency coverage: ${conc.currency.coverage_pct}%, gaps: ${gaps.currency.length}`,
      `non-base currency: ${conc.non_base_pct}%`,
    );
  }
  for (const dim of ["sector", "country", "currency"] as const) {
    lines.push(
      `${dim} gaps: ${gaps[dim].length}`,
      ...gaps[dim].map((i) => `${dim} gap: ${e(i)}`),
    );
  }
  if (d.weights !== null) {
    if (d.breaches.length === 0) lines.push("breaches: none");
    for (const x of d.breaches) {
      lines.push(
        `breach: ${x.type}${x.sleeve === null ? "" : `, sleeve: ${quoteValue(x.sleeve)}`}${x.instrument === null ? "" : `, instrument: ${e(x.instrument)}`}${x.sector === null ? "" : `, sector: ${quoteValue(x.sector)}`}${x.country === null ? "" : `, country: ${quoteValue(x.country)}`}`,
      );
    }
  }
  return lines.map((l) => `${l}\n`).join("");
}

/**
 * `capdesk compute [--as-of <d>]` (CAP-022): weights, drift, cash buckets and the
 * cap at market at the as-of (ADR-0017). A read: no lock, not gated.
 */
export const computeCommand: CommandSpec = {
  name: COMPUTE_COMMAND,
  summary: "Show weights, drift, cash buckets and the cap at market",
  takesAsOf: true,
  opensBook: true,
  mutates: false,
  options: {},
  positionals: { min: 0, max: 0 },
  run: (args) => compute(args.book, args.asOf),
  text: computeText,
};

/**
 * `capdesk render <kind> [--as-of <d>]` (CAP-030): one spec per M0 block kind
 * (ADR-0034 decision 2). Text mode prints the block alone, `data.block`; an
 * unknown kind is COMMAND_UNKNOWN from resolve. A read: no lock, not gated.
 * Only `render changes` takes `--since <id>|none` (CAP-046, ADR-0010).
 */
export const renderCommands: readonly CommandSpec[] = BLOCK_KINDS.map(
  (kind): CommandSpec => ({
    name: renderCommandName(kind),
    summary: `Render the ${kind} block`,
    takesAsOf: true,
    opensBook: true,
    mutates: false,
    options: kind === "changes" ? { since: { type: "string" } } : {},
    positionals: { min: 0, max: 0 },
    run: (args) =>
      render(
        args.book,
        args.asOf,
        kind,
        args.flags.since as string | undefined,
      ),
    text: (result) => String(result.data.block),
  }),
);

const DISPATCH_MODES: readonly string[] = ["spawn", "role-load"];

const writeCtx = (args: CommandArgs, command: string) => ({
  command,
  profile: args.profile,
  now: args.now,
  pid: args.pid,
  host: args.host,
});

/**
 * `capdesk run start --workflow <w> [--dispatch spawn|role-load] [--harness <h>]`
 * (CAP-024, ADR-0030): opens a run. `--profile` is the global flag, never an
 * option here (criterion 10).
 */
export const runStartCommand: CommandSpec = {
  name: "run start",
  summary: "Open a run and write its manifest",
  takesAsOf: true,
  opensBook: true,
  mutates: true,
  options: {
    workflow: { type: "string" },
    dispatch: { type: "string" },
    harness: { type: "string" },
  },
  positionals: { min: 0, max: 0 },
  requiredFlags: ["workflow"],
  checkFlags: ({ workflow, dispatch, harness }) => {
    const faults: Problem<ErrorCode>[] = [];
    if (
      given(workflow) &&
      !(WORKFLOWS as readonly string[]).includes(workflow)
    ) {
      faults.push({
        code: "FLAG_VALUE_INVALID",
        message: "--workflow must be setup, update or status",
        field: "workflow",
      });
    }
    if (given(dispatch) && !DISPATCH_MODES.includes(dispatch)) {
      faults.push({
        code: "FLAG_VALUE_INVALID",
        message: "--dispatch must be spawn or role-load",
        field: "dispatch",
      });
    }
    // S24-1 (note fc850568): a harness the manifest reader would refuse.
    if (given(harness) && !harness.isWellFormed()) {
      faults.push({
        code: "FLAG_VALUE_INVALID",
        message: "--harness must be well-formed Unicode text",
        field: "harness",
      });
    }
    return faults;
  },
  run: (args) => {
    const { workflow, dispatch, harness } = args.flags;
    return startRun(args.book, writeCtx(args, "run start"), {
      asOf: args.asOf,
      workflow: workflow as Workflow,
      dispatch: given(dispatch) ? (dispatch as DispatchMode) : undefined,
      harness: given(harness) ? harness : null,
      coreVersion: readVersion(),
    });
  },
  text: (result) =>
    `run: ${String(result.data.run)}\ndispatch mode: ${String(result.data.dispatch_mode)}\n`,
};

/** The text of `run finish` and `run abandon`. */
const closedText = (result: CliResult) =>
  `run: ${String(result.data.run)}\nstatus: ${String(result.data.status)}\n`;

/** `capdesk run finish <id>` (CAP-024, CAP-025): finished, or failed by its verdicts. */
export const runFinishCommand: CommandSpec = {
  name: "run finish",
  summary: "Close a run as finished, or as failed by its verdicts",
  takesAsOf: false,
  opensBook: true,
  mutates: true,
  options: {},
  positionals: { min: 1, max: 1 },
  run: (args) =>
    finishRun(
      args.book,
      args.asOf,
      writeCtx(args, "run finish"),
      args.positionals[0] ?? "",
    ),
  text: closedText,
};

const REASON_MAX_BYTES = 4096;

/** `capdesk run abandon <id> [--reason <r>]` (CAP-025, ADR-0030 decisions 13 and 14). */
export const runAbandonCommand: CommandSpec = {
  name: "run abandon",
  summary: "Close an open run as abandoned",
  takesAsOf: false,
  opensBook: true,
  mutates: true,
  options: { reason: { type: "string" } },
  positionals: { min: 1, max: 1 },
  checkFlags: ({ reason }) => {
    if (!given(reason)) return [];
    const message = !reason.isWellFormed()
      ? "the reason holds an unpaired surrogate"
      : Buffer.byteLength(reason) > REASON_MAX_BYTES
        ? `the reason is longer than ${REASON_MAX_BYTES} bytes`
        : undefined;
    if (message === undefined) return [];
    return [
      {
        code: "FLAG_VALUE_INVALID",
        message,
        field: "reason",
        hint: `give a reason of 1 to ${REASON_MAX_BYTES} bytes of text, or leave out --reason`,
      },
    ];
  },
  run: (args) => {
    const { reason } = args.flags;
    return abandonRun(
      args.book,
      args.asOf,
      writeCtx(args, "run abandon"),
      args.positionals[0] ?? "",
      given(reason) ? reason : null,
    );
  },
  text: closedText,
};

/** `capdesk run status [<id>]` (CAP-024): one run's state, or the run ids. A read. */
export const runStatusCommand: CommandSpec = {
  name: "run status",
  summary: "Show a run's status, or list the runs",
  takesAsOf: false,
  opensBook: true,
  mutates: false,
  options: {},
  positionals: { min: 0, max: 1 },
  run: (args) =>
    runStatus(args.book, args.asOf, "run status", args.positionals[0]),
  text: (result) => {
    const { runs } = result.data;
    if (Array.isArray(runs)) {
      return runs.length === 0
        ? "no runs\n"
        : runs.map((r) => `${String(r)}\n`).join("");
    }
    return `run: ${String(result.data.run)}\nstatus: ${String(result.data.status)}\nverified artifact: ${result.data.verified_artifact === true ? "yes" : "no"}\n`;
  },
};

/** The values of a repeatable flag; none when it is absent. */
const listOf = (v: FlagValues[string]): string[] => (Array.isArray(v) ? v : []);

/**
 * `capdesk context <role> --workflow <w> [--subject <id>]... [--run <id>]`
 * (CAP-026, ADR-0008, ADR-0032): a read that prints the pack; with `--run` a
 * write that stores it and prints its path. Tests inject builders and limits.
 */
export const contextCommand = (
  builders: readonly BookBuilder[],
  opts: RunOptions = {},
): CommandSpec => ({
  name: "context",
  summary: "Build a role's context pack, and store it in a run with --run",
  takesAsOf: true,
  opensBook: true,
  mutates: (flags) => flags.run !== undefined,
  options: {
    workflow: { type: "string" },
    subject: { type: "string", multiple: true },
    run: { type: "string" },
  },
  positionals: { min: 1, max: 1 },
  requiredFlags: ["workflow"],
  checkFlags: ({ subject, workflow, run }) => {
    const faults: Problem<ErrorCode>[] = [];
    if (!listOf(subject).every((s) => s.isWellFormed())) {
      faults.push({
        code: "FLAG_VALUE_INVALID",
        message: "--subject must be well-formed Unicode text",
        field: "subject",
      });
    }
    // ADR-0032 decision 7 (CAP-166), argv only: a malformed id goes on to RUN_NOT_FOUND.
    const ofRun = given(run) ? RUN_ID.exec(run)?.[1] : undefined;
    if (ofRun !== undefined && given(workflow) && workflow !== ofRun) {
      faults.push({
        code: "FLAG_VALUE_INVALID",
        message: "--workflow must be the workflow of the run that --run names",
        field: "workflow",
      });
    }
    return faults;
  },
  run: (args) => {
    const { workflow, subject, run } = args.flags;
    return context(
      args.book,
      writeCtx(args, "context"),
      {
        asOf: args.asOf,
        role: args.positionals[0] ?? "",
        workflow: String(workflow),
        subject: listOf(subject),
        coreVersion: readVersion(),
      },
      given(run) ? run : undefined,
      builders,
      opts,
    );
  },
  text: ({ data }) =>
    typeof data.path === "string" ? `${data.path}\n` : String(data.pack),
});

/** `capdesk show <record>` (CAP-026, ADR-0032 decision 1): one omitted section. A read. */
export const showCommand = (builders: readonly BookBuilder[]): CommandSpec => ({
  name: "show",
  summary: "Print a section a context pack left out",
  takesAsOf: true,
  opensBook: true,
  mutates: false,
  options: {},
  positionals: { min: 1, max: 1 },
  run: (args) =>
    show(args.book, args.asOf, args.positionals[0] ?? "", builders),
  text: (result) => String(result.data.section),
});

/** The kit shipped in the package: the same relative path from src/cli and dist/cli. */
const KIT_DIR = fileURLToPath(new URL("../../kit/", import.meta.url));

/** The shipped pack builders, for `context` and `show`. */
const BUILDERS = packBuilders(() => readKit(KIT_DIR));

/**
 * `capdesk adapter generate --harness claude-code|antigravity` (CAP-041, ADR-0005,
 * ADR-0036): writes the harness files into the book. Not gated; exempt from the
 * out-of-band scan (ADR-0011). CAP-040 removes the antigravity refusal.
 */
export const adapterGenerateCommand: CommandSpec = {
  name: "adapter generate",
  summary: "Write the agent harness files into the book",
  takesAsOf: false,
  opensBook: true,
  mutates: true,
  options: { harness: { type: "string" } },
  positionals: { min: 0, max: 0 },
  requiredFlags: ["harness"],
  checkFlags: ({ harness }) => {
    if (!given(harness) || harness === "claude-code") return [];
    return harness === "antigravity"
      ? [
          {
            code: "HARNESS_UNAVAILABLE",
            message: "this harness is not available in this version of capdesk",
            field: "harness",
            hint: "use --harness claude-code",
          },
        ]
      : [
          {
            code: "FLAG_VALUE_INVALID",
            message: "--harness must be claude-code or antigravity",
            field: "harness",
          },
        ];
  },
  run: (args) =>
    adapterGenerate(args.book, args.asOf, writeCtx(args, "adapter generate"), {
      harness: String(args.flags.harness),
      coreVersion: readVersion(),
      kit: () => readKit(KIT_DIR),
    }),
  text: ({ data }) =>
    `adapter generated: ${String((data.written as string[]).length)} files written, ${String((data.removed as string[]).length)} removed\n`,
};

/** Commands reached by positionals. Later tickets add theirs here. */
export const DEFAULT_COMMANDS: Registry = [
  initCommand,
  doctorCommand,
  positionsDiffCommand,
  ledgerAdoptCommand,
  policyValidateCommand,
  policyShowCommand,
  policySetCommand,
  instrumentsSetCommand,
  pricesSetCommand,
  positionsImportCommand,
  computeCommand,
  ...renderCommands,
  runStartCommand,
  runFinishCommand,
  runAbandonCommand,
  runStatusCommand,
  contextCommand(BUILDERS),
  showCommand(BUILDERS),
  adapterGenerateCommand,
];

function readVersion(): string {
  // Same relative path from src/cli and dist/cli.
  const pkg = JSON.parse(
    readFileSync(new URL("../../package.json", import.meta.url), "utf8"),
  ) as { version: string };
  return pkg.version;
}

// Both built-ins accept both flags, so `--version --help` prints the version.
const builtinOptions: ParseArgsOptionsConfig = {
  version: { type: "boolean" },
  help: { type: "boolean" },
};

/** `capdesk --version`. */
export const versionCommand: CommandSpec = {
  name: "version",
  summary: "Print the capdesk version",
  takesAsOf: false,
  opensBook: false,
  mutates: false,
  options: builtinOptions,
  positionals: { min: 0, max: 0 },
  run: ({ asOf }) => succeed("version", asOf, { version: readVersion() }),
  text: (result) => `${String(result.data.version)}\n`,
};

const GLOBAL_FLAGS = `Global flags:
  --book <dir>         Book directory (default: the working directory)
  --json               Print one JSON document on stdout
  --as-of <YYYY-MM-DD> As-of date for commands that take it (default: today, local)
  --profile <p>        interactive (default) or readonly
  --approval <text>    The owner's approval, on a gated apply
  --approval-file <f>  The owner's approval from a UTF-8 file, on a gated apply
  --version            Print the capdesk version
  --help               Print this help
`;

/** `capdesk --help`, and capdesk with no arguments: lists the registry's commands. */
export function helpCommand(registry: Registry): CommandSpec {
  const commands = registry
    .map(({ name, summary }) => ({ name, summary }))
    .sort((a, b) => byCodeUnit(a.name, b.name));
  return {
    name: "help",
    summary: "Print this help",
    takesAsOf: false,
    opensBook: false,
    mutates: false,
    options: builtinOptions,
    positionals: { min: 0, max: 0 },
    run: ({ asOf }) => succeed("help", asOf, { commands }),
    text: () => {
      const width = Math.max(0, ...commands.map((c) => c.name.length));
      const list =
        commands.length === 0
          ? "No commands yet.\n"
          : `Commands:\n${commands
              .map((c) => `  ${c.name.padEnd(width)}  ${c.summary}\n`)
              .join("")}`;
      return `Usage: capdesk <command> [flags]\n\n${GLOBAL_FLAGS}\n${list}`;
    },
  };
}
