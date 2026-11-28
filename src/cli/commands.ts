// The command registry (ADR-0007). A later command keeps its logic in src/core and
// registers a thin spec here; src/cli only parses, injects and prints.
import { readFileSync } from "node:fs";
import type { ParseArgsOptionsConfig } from "node:util";
import { succeed, type CliResult } from "../core/result.js";
import { byCodeUnit } from "../core/model/order.js";

export type Profile = "interactive" | "readonly";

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
}

export interface CommandSpec {
  /** One or more words, e.g. "run start". */
  name: string;
  summary: string;
  takesAsOf: boolean;
  /** The command's own flags; the globals are added by the CLI. */
  options: ParseArgsOptionsConfig;
  positionals: { min: number; max: number };
  /** Unconditionally required flags, names without dashes (ADR-0007 gf-arch10). */
  requiredFlags?: readonly string[];
  run(args: CommandArgs): CliResult | Promise<CliResult>;
  text(result: CliResult): string;
}

export type Registry = readonly CommandSpec[];

/** Commands reached by positionals. Later tickets add theirs here. */
export const DEFAULT_COMMANDS: Registry = [];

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
