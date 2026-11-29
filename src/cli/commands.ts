// The command registry (ADR-0007). A later command keeps its logic in src/core and
// registers a thin spec here; src/cli only parses, injects and prints.
import { readFileSync } from "node:fs";
import type { ParseArgsOptionsConfig } from "node:util";
import { fail, succeed, type CliResult } from "../core/result.js";
import { byCodeUnit } from "../core/model/order.js";
import { escapeValue } from "../core/model/escape.js";
import { initBook } from "../core/book/init.js";
import type { Profile } from "../core/book/writer.js";

export type { Profile };

export interface CommandArgs {
  /** Absolute book root: --book resolved against the working directory. */
  book: string;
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
  /** The command writes the book; `--profile readonly` refuses it (NFR-04). */
  mutates: boolean;
  /** The command's own flags; the globals are added by the CLI. */
  options: ParseArgsOptionsConfig;
  positionals: { min: number; max: number };
  /** Unconditionally required flags, names without dashes (ADR-0007 gf-arch10). */
  requiredFlags?: readonly string[];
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

/** Commands reached by positionals. Later tickets add theirs here. */
export const DEFAULT_COMMANDS: Registry = [initCommand];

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
