// The CLI core (ADR-0007): parse argv, resolve the clock and cwd once, inject them
// into the command and print its result. Usage checks run before any handler, and so
// before any book check (ADR-0026 refusal order, step 1). Stages, each run only when
// the one before passed, each reporting only its own errors (docs/commands.md):
// 1 --json scan, 2 command, 3 strict parse + arity + required flags, 4 globals,
// 5 handler, 6 render.
import path from "node:path";
import { parseArgs, type ParseArgsOptionsConfig } from "node:util";
import type { ErrorCode } from "../core/codes.js";
import { canonicalJson } from "../core/model/canonical.js";
import { isIsoDate } from "../core/model/date.js";
import {
  exitCodeFor,
  fail,
  type CliResult,
  type Problem,
} from "../core/result.js";
import {
  DEFAULT_COMMANDS,
  helpCommand,
  versionCommand,
  type CommandSpec,
  type Profile,
  type Registry,
} from "./commands.js";

export interface RunResult {
  code: number;
  stdout: string;
  stderr: string;
}

/** Process state, read once by index.ts (ADR-0002 rule 1). */
export interface Io {
  now: Date;
  env: Record<string, string | undefined>;
  cwd: string;
}

const GLOBAL_OPTIONS = {
  book: { type: "string" },
  json: { type: "boolean" },
  "as-of": { type: "string" },
  profile: { type: "string" },
} as const satisfies ParseArgsOptionsConfig;

const PROFILES: readonly string[] = ["interactive", "readonly"];

type Errors = [Problem<ErrorCode>, ...Problem<ErrorCode>[]];

/** The stage's errors as a non-empty tuple, or undefined when it passed. */
function nonEmpty(errors: Problem<ErrorCode>[]): Errors | undefined {
  const [first, ...rest] = errors;
  return first === undefined ? undefined : [first, ...rest];
}

const pad = (n: number, width: number) => String(n).padStart(width, "0");

/** The local calendar date of `now`; never Intl or Temporal (ADR-0007). */
function localDate(now: Date): string {
  return `${pad(now.getFullYear(), 4)}-${pad(now.getMonth() + 1, 2)}-${pad(now.getDate(), 2)}`;
}

/** Stage 1: --json is on when the exact token appears before any `--`. */
function jsonRequested(argv: readonly string[]): boolean {
  const end = argv.indexOf("--");
  return (end === -1 ? argv : argv.slice(0, end)).includes("--json");
}

/** The longest registered name matching the leading positionals word for word. */
function resolve(
  positionals: readonly string[],
  registry: Registry,
): CommandSpec | undefined {
  let best: CommandSpec | undefined;
  let bestLength = 0;
  for (const spec of registry) {
    const words = spec.name.split(" ");
    if (
      words.length > bestLength &&
      words.every((word, i) => positionals[i] === word)
    ) {
      best = spec;
      bestLength = words.length;
    }
  }
  return best;
}

/** Maps a parseArgs strict failure to a usage code, naming the flag from the tokens. */
function parseFailure(
  err: unknown,
  argv: string[],
  options: ParseArgsOptionsConfig,
): Problem<ErrorCode> {
  const code = (err as { code?: unknown } | null)?.code;
  const unknown = code === "ERR_PARSE_ARGS_UNKNOWN_OPTION";
  if (!unknown && code !== "ERR_PARSE_ARGS_INVALID_OPTION_VALUE") throw err;
  const { tokens } = parseArgs({
    args: argv,
    options,
    strict: false,
    allowPositionals: true,
    tokens: true,
  });
  for (const token of tokens) {
    if (token.kind !== "option") continue;
    const type = Object.hasOwn(options, token.name)
      ? options[token.name]?.type
      : undefined;
    if (unknown && type === undefined) {
      return {
        code: "FLAG_UNKNOWN",
        message: `unknown flag ${token.rawName}`,
        field: token.name,
        hint: "run capdesk --help for the flags",
      };
    }
    if (unknown || type === undefined) continue;
    const bad =
      type === "boolean"
        ? token.value !== undefined
        : token.value === undefined ||
          (!token.inlineValue && token.value.startsWith("-"));
    if (bad) {
      return {
        code: "FLAG_VALUE_INVALID",
        message:
          type === "boolean"
            ? `${token.rawName} takes no value`
            : `${token.rawName} needs a value`,
        field: token.name,
        ...(type === "string"
          ? { hint: `pass ${token.rawName} <value>, or ${token.rawName}=-x` }
          : {}),
      };
    }
  }
  // shortcut: parseArgs failed but no token explains it; report its own message. Upgrade if it ever shows up.
  return {
    code: unknown ? "FLAG_UNKNOWN" : "FLAG_VALUE_INVALID",
    message: err instanceof Error ? err.message : String(err),
  };
}

interface Outcome {
  result: CliResult;
  spec?: CommandSpec;
  /** A thrown error's stack, written to stderr. */
  stack?: string;
}

async function evaluate(
  argv: string[],
  io: Io,
  registry: Registry,
): Promise<Outcome> {
  // Stage 2: find the command. Only globals are known yet.
  const loose = parseArgs({
    args: argv,
    options: GLOBAL_OPTIONS,
    strict: false,
    allowPositionals: true,
    tokens: true,
  });
  // Echoed on every result: the last --as-of value the strict parse would accept
  // as given (`--as-of=<v>` always, `--as-of <v>` unless v starts with "-"), even
  // when stage 4 refuses it, so a refusal depends on argv alone (NFR-01). Else
  // today's local date.
  const givenAsOf = loose.tokens.findLast(
    (t) => t.kind === "option" && t.name === "as-of",
  );
  let asOf =
    givenAsOf?.kind === "option" &&
    givenAsOf.value !== undefined &&
    (givenAsOf.inlineValue || !givenAsOf.value.startsWith("-"))
      ? givenAsOf.value
      : localDate(io.now);
  let spec: CommandSpec | undefined;
  if (loose.positionals.length === 0) {
    spec =
      loose.values.version !== undefined
        ? versionCommand
        : helpCommand(registry);
  } else {
    spec = resolve(loose.positionals, registry);
  }
  if (spec === undefined) {
    const names = registry.map((s) => s.name);
    const first = loose.positionals[0] ?? "";
    return {
      result: fail(first, asOf, [
        {
          code: "COMMAND_UNKNOWN",
          message: `unknown command: ${loose.positionals.join(" ")}`,
          hint:
            names.length === 0
              ? "no commands yet; run capdesk --help"
              : `commands: ${names.join(", ")}`,
        },
      ]),
    };
  }
  const name = spec.name;
  const nameWords = loose.positionals.length === 0 ? [] : name.split(" ");

  // Stage 3: strict parse over global and command flags, arity, required flags.
  const options: ParseArgsOptionsConfig = {
    ...GLOBAL_OPTIONS,
    ...spec.options,
  };
  let parsed;
  try {
    parsed = parseArgs({
      args: argv,
      options,
      strict: true,
      allowPositionals: true,
      tokens: true,
    });
  } catch (err) {
    return {
      spec,
      result: fail(name, asOf, [parseFailure(err, argv, options)]),
    };
  }
  const values = parsed.values as Record<string, string | boolean | undefined>;
  const usage: Problem<ErrorCode>[] = [];
  const empty = new Set<string>();
  for (const token of parsed.tokens) {
    if (
      token.kind === "option" &&
      token.value === "" &&
      !empty.has(token.name)
    ) {
      empty.add(token.name);
      usage.push({
        code: "FLAG_VALUE_INVALID",
        message: `${token.rawName} needs a non-empty value`,
        field: token.name,
      });
    }
  }
  if (!nameWords.every((word, i) => parsed.positionals[i] === word)) {
    // A command flag's value was taken for a command word in stage 2.
    usage.push({
      code: "COMMAND_UNKNOWN",
      message: `unknown command: ${parsed.positionals.join(" ")}`,
      hint: "put the command words before its flags",
    });
  }
  const positionals = parsed.positionals.slice(nameWords.length);
  const { min, max } = spec.positionals;
  if (positionals.length < min) {
    usage.push({
      code: "ARGUMENT_MISSING",
      message: `${name} needs ${min === max ? min : `at least ${min}`} argument(s), got ${positionals.length}`,
    });
  } else if (positionals.length > max) {
    usage.push({
      code: "ARGUMENT_UNEXPECTED",
      message: `unexpected argument: ${String(positionals[max])}`,
      hint: `${name} takes at most ${max} argument(s)`,
    });
  }
  for (const flag of spec.requiredFlags ?? []) {
    if (values[flag] === undefined) {
      usage.push({
        code: "FLAG_MISSING",
        message: `${name} requires --${flag}`,
        field: flag,
        hint: `pass --${flag} <value>`,
      });
    }
  }
  const usageErrors = nonEmpty(usage);
  if (usageErrors) return { spec, result: fail(name, asOf, usageErrors) };

  // Stage 4: the globals.
  const globals: Problem<ErrorCode>[] = [];
  const asOfFlag = values["as-of"];
  if (typeof asOfFlag === "string") {
    if (!spec.takesAsOf) {
      globals.push({
        code: "FLAG_NOT_APPLICABLE",
        message: `${name} does not take --as-of`,
        field: "as-of",
      });
    } else if (!isIsoDate(asOfFlag)) {
      globals.push({
        code: "AS_OF_INVALID",
        message: `--as-of is not a real calendar date YYYY-MM-DD: ${asOfFlag}`,
        field: "as-of",
      });
    } else {
      asOf = asOfFlag;
    }
  }
  const profileFlag = values.profile;
  if (typeof profileFlag === "string" && !PROFILES.includes(profileFlag)) {
    globals.push({
      code: "PROFILE_INVALID",
      message: `--profile must be interactive or readonly: ${profileFlag}`,
      field: "profile",
    });
  }
  const globalErrors = nonEmpty(globals);
  if (globalErrors) return { spec, result: fail(name, asOf, globalErrors) };

  const book = typeof values.book === "string" ? values.book : ".";
  const flags = Object.fromEntries(
    Object.entries(values).filter(
      ([key]) => !Object.hasOwn(GLOBAL_OPTIONS, key),
    ),
  );

  // Stage 5: the handler. A throw is INTERNAL_ERROR, exit 1.
  const profile: Profile =
    profileFlag === "readonly" ? "readonly" : "interactive";
  try {
    const result = await spec.run({
      book: path.resolve(io.cwd, book),
      asOf,
      profile,
      now: io.now.toISOString(),
      positionals,
      flags,
    });
    return { spec, result };
  } catch (err) {
    return { spec, ...internal(name, asOf, err) };
  }
}

function internal(command: string, asOf: string, err: unknown): Outcome {
  const message = err instanceof Error ? err.message : String(err);
  return {
    result: fail(command, asOf, [{ code: "INTERNAL_ERROR", message }]),
    stack: err instanceof Error && err.stack ? err.stack : message,
  };
}

// Text output never carries a C0 or C1 control character other than tab and
// newline, so no ESC (no colour, no terminal escape from echoed input) is written.
function clean(s: string): string {
  let out = "";
  for (const c of s) {
    const n = c.charCodeAt(0);
    const control =
      (n < 0x20 && n !== 0x09 && n !== 0x0a) || (n >= 0x7f && n <= 0x9f);
    out += control ? `\\x${n.toString(16).padStart(2, "0")}` : c;
  }
  return out;
}

function problemLine(p: Problem<string>): string {
  const where = [
    p.file === undefined ? "" : `file: ${p.file}`,
    p.line === undefined ? "" : `line: ${p.line}`,
    p.field === undefined ? "" : `field: ${p.field}`,
  ].filter((s) => s !== "");
  const details = where.length === 0 ? "" : ` (${where.join(", ")})`;
  const hint = p.hint === undefined ? "" : `  hint: ${p.hint}\n`;
  return `capdesk: ${p.code}: ${p.message}${details}\n${hint}`;
}

export async function run(
  argv: string[],
  io: Io,
  registry: Registry = DEFAULT_COMMANDS,
): Promise<RunResult> {
  const json = jsonRequested(argv);
  let outcome: Outcome;
  try {
    outcome = await evaluate(argv, io, registry);
  } catch (err) {
    // A throw in the CLI core itself.
    outcome = internal("", localDate(io.now), err);
  }
  let text = "";
  if (!json && outcome.result.ok && outcome.spec) {
    try {
      text = outcome.spec.text(outcome.result);
    } catch (err) {
      outcome = internal(outcome.result.command, outcome.result.as_of, err);
    }
  }
  let { result } = outcome;
  let stderr = outcome.stack === undefined ? "" : `${outcome.stack}\n`;
  if (json) {
    let stdout: string;
    try {
      stdout = `${canonicalJson(result)}\n`;
    } catch (err) {
      // Never half a document: a fixed envelope with empty data.
      const message = `result could not be serialised: ${err instanceof Error ? err.message : String(err)}`;
      result = fail(result.command, result.as_of, [
        { code: "INTERNAL_ERROR", message },
      ]);
      stdout = `${canonicalJson(result)}\n`;
      stderr += `${message}\n`;
    }
    return { code: exitCodeFor(result), stdout, stderr: clean(stderr) };
  }
  stderr += [...result.errors, ...result.warnings].map(problemLine).join("");
  return {
    code: exitCodeFor(result),
    stdout: clean(text),
    stderr: clean(stderr),
  };
}
