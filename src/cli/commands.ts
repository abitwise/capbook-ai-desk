// The command registry (ADR-0007). A later command keeps its logic in src/core and
// registers a thin spec here; src/cli only parses, injects and prints.
import { readFileSync } from "node:fs";
import path from "node:path";
import type { ParseArgsOptionsConfig } from "node:util";
import { fail, succeed, type CliResult } from "../core/result.js";
import { byCodeUnit } from "../core/model/order.js";
import { escapeValue } from "../core/model/escape.js";
import type { ApprovalInput } from "../core/book/approval.js";
import { CHECK_ERRORS_MAX } from "../core/book/config.js";
import { initBook } from "../core/book/init.js";
import type { Profile } from "../core/book/writer.js";
import {
  setPolicy,
  showPolicy,
  validatePolicy,
} from "../core/policy/commands.js";

export type { Profile };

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
  flags: Record<string, string | boolean | undefined>;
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
  mutates:
    | boolean
    | ((flags: Record<string, string | boolean | undefined>) => boolean);
  /** The command's own flags; the globals are added by the CLI. */
  options: ParseArgsOptionsConfig;
  positionals: { min: number; max: number };
  /** Unconditionally required flags, names without dashes (ADR-0007 gf-arch10). */
  requiredFlags?: readonly string[];
  /**
   * The gf-arch20 predicate on the command's own parsed flags: true when this run
   * is a gated apply that needs the owner's approval (ADR-0012). Absent means not
   * gated, so --approval and --approval-file give APPROVAL_NOT_APPLICABLE in
   * step 1. Contract (Security/NFR R-a): when this returns true, the handler
   * passes WriteContext.approval to the writer, or the approval is dropped.
   */
  gated?(flags: Record<string, string | boolean | undefined>): boolean;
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

/**
 * Refusal data of the capped policy check (ADR-0007 gf-arch42): the cut line
 * directly after the last error line, then each kept SLEEVE_IN_USE pair.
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
            `  instrument: ${escapeValue(String(p.instrument))}, sleeve: ${escapeValue(String(p.sleeve))}\n`,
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

/** `capdesk policy validate [<file>]` (CAP-010). */
export const policyValidateCommand: CommandSpec = {
  name: "policy validate",
  summary: "Check a policy file, or the book's policy head",
  takesAsOf: false,
  opensBook: true,
  mutates: false,
  options: {},
  positionals: { min: 0, max: 1 },
  run: (args) =>
    validatePolicy(
      args.book,
      args.asOf,
      args.positionals.length === 0 ? undefined : inputFile(args),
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

const applies = (flags: Record<string, string | boolean | undefined>) =>
  flags["dry-run"] !== true;

/** `capdesk policy set <file> [--dry-run]`; gated when applying (CAP-010, ADR-0012). */
export const policySetCommand: CommandSpec = {
  name: "policy set",
  summary: "Store a policy file as the book's new policy version",
  takesAsOf: false,
  opensBook: true,
  mutates: applies,
  gated: applies,
  options: { "dry-run": { type: "boolean" } },
  positionals: { min: 1, max: 1 },
  run: (args) => {
    const { given, absPath } = inputFile(args);
    return setPolicy(
      args.book,
      args.asOf,
      {
        command: "policy set",
        profile: args.profile,
        run: null,
        now: args.now,
        pid: args.pid,
        host: args.host,
      },
      // R-a: the approval goes to the writer on every apply, even when undefined.
      args.approval,
      given,
      absPath,
      { dryRun: !applies(args.flags) },
    );
  },
  text: (result) =>
    typeof result.data.version === "string"
      ? `${headLines(result.data, result.data.id)}\n${result.data.version}`
      : headLines(result.data, result.data.id),
  refusalText: policyRefusalText,
};

/** Commands reached by positionals. Later tickets add theirs here. */
export const DEFAULT_COMMANDS: Registry = [
  initCommand,
  policyValidateCommand,
  policyShowCommand,
  policySetCommand,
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
