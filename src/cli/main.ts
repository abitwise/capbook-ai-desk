// The CLI core (ADR-0007): parse argv, resolve the clock and cwd once, inject them
// into the command and print its result. Usage checks run before any handler, and so
// before any book check (ADR-0026 refusal order, step 1). Stages, each run only when
// the one before passed, each reporting only its own errors (docs/commands.md):
// 1 --json scan, 2 command, 3 strict parse + arity + required flags, 4 globals,
// 5 handler, 6 render.
import path from "node:path";
import { parseArgs, type ParseArgsOptionsConfig } from "node:util";
import { CODES, type ErrorCode, type WarningCode } from "../core/codes.js";
import type { ApprovalInput } from "../core/book/approval.js";
import { loadConfig } from "../core/book/config.js";
import { outOfBandScan } from "../core/book/doctor.js";
import { notABook, notABookEntry } from "../core/book/open.js";
import type { Finding } from "../core/book/scan.js";
import { profileDenied } from "../core/book/writer.js";
import { canonicalJson } from "../core/model/canonical.js";
import { isIsoDate } from "../core/model/date.js";
import { escapeDocument, escapeValue } from "../core/model/escape.js";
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
  host: string;
  pid: number;
}

const GLOBAL_OPTIONS = {
  book: { type: "string" },
  json: { type: "boolean" },
  "as-of": { type: "string" },
  profile: { type: "string" },
  approval: { type: "string" },
  "approval-file": { type: "string" },
} as const satisfies ParseArgsOptionsConfig;

// Ordered from least to most restrictive; a repeated --profile resolves to the
// latest in this list. M2 inserts `monitor` where its ADR places it.
const PROFILES: readonly Profile[] = ["interactive", "readonly"];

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

/**
 * A separate value parseArgs refuses as a flag's value: longer than one character
 * and starting with "-", the same test as Node parseArgs' isOptionLikeValue. A
 * lone "-" is a value.
 */
function optionLike(value: string): boolean {
  return value.length > 1 && value.startsWith("-");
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
          (!token.inlineValue && optionLike(token.value));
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

/**
 * The book checks every command passes before its handler, in the ADR-0026
 * refusal order, driven by the spec so no command can skip or reorder them.
 */
function bookGate(
  spec: CommandSpec,
  book: string,
  profile: Profile,
  flags: Record<string, string | boolean | undefined>,
): { errors?: Errors; warnings: Problem<WarningCode>[] } {
  // doctor: the existence form only; it reports every other fault itself (ADR-0026 gf-arch26).
  if (spec.diagnoses) return { errors: notABookEntry(book), warnings: [] };
  const mutates =
    typeof spec.mutates === "function" ? spec.mutates(flags) : spec.mutates;
  if (spec.opensBook) {
    const notBook = notABook(book);
    if (notBook) return { errors: notBook, warnings: [] };
  }
  if (mutates) {
    // The writer runs the same check again under the lock (step 1).
    const denied = profileDenied(profile);
    if (denied) return { errors: denied, warnings: [] };
  }
  if (spec.opensBook && !mutates) {
    // The read-side out-of-band scan (ADR-0011 "Read commands", gf-arch52 Q1),
    // before the config: each blocking finding is one warning, in scan order,
    // no cap. A config refusal keeps them (ADR-0026 gf-arch10).
    const warnings = outOfBandScan(book)
      .findings.filter((f) => f.blocking)
      .map(readWarning);
    const loaded = loadConfig(book);
    if (!loaded.ok) return { errors: loaded.errors, warnings };
    return { warnings };
  }
  return { warnings: [] };
}

/** A blocking finding as a read's OUT_OF_BAND_PENDING warning (ADR-0011 gf-arch52 Q1). */
function readWarning(finding: Finding): Problem<WarningCode> {
  return {
    code: "OUT_OF_BAND_PENDING",
    message: `${finding.code}: ${finding.message}`,
    ...(finding.file === undefined ? {} : { file: finding.file }),
    ...(finding.line === undefined ? {} : { line: finding.line }),
    ...(finding.hint === undefined ? {} : { hint: finding.hint }),
  };
}

interface Outcome {
  result: CliResult;
  spec?: CommandSpec;
  /** A thrown error's stack, written to stderr as `  stack: ` lines. */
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
  // as given (`--as-of=<v>` always, `--as-of <v>` unless v is optionLike), even
  // when stage 4 refuses it, so a refusal depends on argv alone (NFR-01). Else
  // today's local date.
  const givenAsOf = loose.tokens.findLast(
    (t) => t.kind === "option" && t.name === "as-of",
  );
  let asOf =
    givenAsOf?.kind === "option" &&
    givenAsOf.value !== undefined &&
    (givenAsOf.inlineValue || !optionLike(givenAsOf.value))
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
  const { min, max, counts } = spec.positionals;
  if (
    counts !== undefined &&
    positionals.length >= min &&
    positionals.length <= max &&
    !counts.includes(positionals.length)
  ) {
    // ADR-0007 gf-arch22: the registry name and numbers only, never an argument.
    usage.push({
      code: "ARGUMENT_MISSING",
      message: `${name} takes ${counts.join(" or ")} arguments, got ${positionals.length}`,
    });
  } else if (positionals.length < min) {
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
  // The command's own check of the given flag values (CAP-021), after the required flags.
  usage.push(...(spec.checkFlags?.(values) ?? []));
  const usageErrors = nonEmpty(usage);
  if (usageErrors) return { spec, result: fail(name, asOf, usageErrors) };

  // The command's own flags (globals removed): stage 4's gated predicate reads them.
  const flags = Object.fromEntries(
    Object.entries(values).filter(
      ([key]) => !Object.hasOwn(GLOBAL_OPTIONS, key),
    ),
  );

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
  // Every given --profile is checked; the most restrictive valid one applies, so
  // a later --profile never loosens an earlier readonly (ADR-0007's rule between
  // the flag and a run's pinned profile, applied to repeats).
  let profile: Profile = "interactive";
  const invalid = new Set<string>();
  for (const token of parsed.tokens) {
    if (token.kind !== "option" || token.name !== "profile") continue;
    const value = token.value ?? "";
    const rank = PROFILES.indexOf(value as Profile);
    if (rank === -1) invalid.add(value);
    else if (rank > PROFILES.indexOf(profile)) profile = value as Profile;
  }
  for (const value of invalid) {
    globals.push({
      code: "PROFILE_INVALID",
      message: `--profile must be interactive or readonly: ${value}`,
      field: "profile",
    });
  }
  // The approval (ADR-0026 gf-arch20, ADR-0007 gf-arch20): from the tokens, since
  // parseArgs keeps only the last value of a repeated flag. Exactly one error
  // however many tokens; the file is never opened here.
  const approvals = parsed.tokens.filter(
    (t) =>
      t.kind === "option" &&
      (t.name === "approval" || t.name === "approval-file"),
  );
  const [firstApproval, secondApproval] = approvals;
  let approval: ApprovalInput | undefined;
  if (firstApproval?.kind === "option") {
    if (spec.gated?.(flags) !== true) {
      globals.push({
        code: "APPROVAL_NOT_APPLICABLE",
        message: "this command takes no approval here",
        field: firstApproval.name,
        hint: "run it without the approval; on a dry run, pass the approval on the apply",
      });
    } else if (secondApproval?.kind === "option") {
      globals.push({
        code: "FLAG_NOT_APPLICABLE",
        message: "only one approval can be given",
        field: secondApproval.name,
        hint: "pass the approval once",
      });
    } else {
      const value = firstApproval.value ?? "";
      approval =
        firstApproval.name === "approval"
          ? { text: value }
          : { file: value, path: path.resolve(io.cwd, value) };
    }
  }
  const globalErrors = nonEmpty(globals);
  if (globalErrors) return { spec, result: fail(name, asOf, globalErrors) };

  const book = path.resolve(
    io.cwd,
    typeof values.book === "string" ? values.book : ".",
  );

  // Stage 5: the handler, behind the book gate. A throw is INTERNAL_ERROR, exit 1.
  try {
    const gate = bookGate(spec, book, profile, flags);
    if (gate.errors) {
      return {
        spec,
        result: { ...fail(name, asOf, gate.errors), warnings: gate.warnings },
      };
    }
    const raw: unknown = await spec.run({
      book,
      cwd: io.cwd,
      asOf,
      profile,
      now: io.now.toISOString(),
      positionals,
      flags,
      host: io.host,
      pid: io.pid,
      ...(approval === undefined ? {} : { approval }),
    });
    const result = checkResult(raw, name, asOf);
    // The scan warnings come before the command's own (ADR-0011 gf-arch52).
    if (gate.warnings.length > 0) {
      result.warnings = [...gate.warnings, ...result.warnings];
    }
    return { spec, result };
  } catch (err) {
    return { spec, ...internal(name, asOf, err) };
  }
}

const RESULT_KEYS = new Set([
  "ok",
  "command",
  "as_of",
  "data",
  "errors",
  "warnings",
]);
const PROBLEM_KEYS = new Set([
  "code",
  "message",
  "file",
  "line",
  "field",
  "hint",
]);

function isPlainObject(v: unknown): v is Record<string, unknown> {
  if (typeof v !== "object" || v === null || Array.isArray(v)) return false;
  const proto: unknown = Object.getPrototypeOf(v);
  return proto === Object.prototype || proto === null;
}

/** A key outside `allowed`, symbols included; never reads a value. */
function extraKey(v: object, allowed: Set<string>): boolean {
  return Reflect.ownKeys(v).some(
    (k) => typeof k !== "string" || !allowed.has(k),
  );
}

class InvalidResult extends Error {
  constructor(rule: string) {
    // Names the rule and the path, never the handler's value (no new echo path).
    super(`handler returned an invalid result: ${rule}`);
  }
}

/** Copies one error or warning entry, reading each field once. */
function copyProblem(
  raw: unknown,
  kind: "error" | "warning",
  at: string,
): Problem<string> {
  if (!isPlainObject(raw))
    throw new InvalidResult(`${at} is not a plain object`);
  if (extraKey(raw, PROBLEM_KEYS))
    throw new InvalidResult(`${at} has a key outside the error shape`);
  const { code, message, file, line, field, hint } = raw;
  if (typeof code !== "string" || !Object.hasOwn(CODES, code)) {
    throw new InvalidResult(`${at}.code is not a registered code`);
  }
  if (CODES[code as keyof typeof CODES].kind !== kind) {
    throw new InvalidResult(`${at}.code is not a registered ${kind}`);
  }
  if (typeof message !== "string")
    throw new InvalidResult(`${at}.message is not a string`);
  const out: Problem<string> = { code, message };
  for (const [key, value] of [
    ["file", file],
    ["field", field],
    ["hint", hint],
  ] as const) {
    if (!Object.hasOwn(raw, key)) continue;
    if (typeof value !== "string")
      throw new InvalidResult(`${at}.${key} is not a string`);
    out[key] = value;
  }
  if (Object.hasOwn(raw, "line")) {
    if (!Number.isSafeInteger(line))
      throw new InvalidResult(`${at}.line is not a safe integer`);
    out.line = line as number;
  }
  return out;
}

function copyProblems(
  raw: unknown,
  kind: "error" | "warning",
  at: string,
): Problem<string>[] {
  if (!Array.isArray(raw)) throw new InvalidResult(`${at} is not an array`);
  const n = raw.length;
  const out: Problem<string>[] = [];
  for (let i = 0; i < n; i++)
    out.push(copyProblem(raw[i], kind, `${at}[${i}]`));
  return out;
}

/**
 * The handler/CLI trust boundary (Security/NFR S1): snapshot each field once,
 * validate the snapshot, and rebuild the result from it. Throws InvalidResult.
 */
function checkResult(raw: unknown, command: string, asOf: string): CliResult {
  if (typeof raw !== "object" || raw === null)
    throw new InvalidResult("result is not an object");
  if (extraKey(raw, RESULT_KEYS))
    throw new InvalidResult("result has a key outside the envelope");
  const r = raw as Record<string, unknown>;
  const ok = r.ok;
  const gotCommand = r.command;
  const gotAsOf = r.as_of;
  const data = r.data;
  const errorsRaw = r.errors;
  const warningsRaw = r.warnings;
  if (typeof ok !== "boolean") throw new InvalidResult("ok is not a boolean");
  if (gotCommand !== command)
    throw new InvalidResult("command is not the command's name");
  if (gotAsOf !== asOf)
    throw new InvalidResult("as_of is not the as-of date the CLI resolved");
  if (!isPlainObject(data))
    throw new InvalidResult("data is not a plain object");
  const errors = copyProblems(errorsRaw, "error", "errors");
  const warnings = copyProblems(warningsRaw, "warning", "warnings");
  if (ok !== (errors.length === 0))
    throw new InvalidResult("ok does not match errors");
  return {
    ok,
    command,
    as_of: asOf,
    data,
    errors: errors as Problem<ErrorCode>[],
    warnings: warnings as Problem<WarningCode>[],
  };
}

const UNREADABLE = "a thrown value could not be read";

/**
 * A thrown value's message and stack. Every read is guarded: a getter or toString
 * that throws gives a fixed message that echoes nothing, and a stack that cannot
 * be read gives the message, so a pathological throw never escapes run().
 */
function readThrown(err: unknown): { message: string; stack: string } {
  let message = UNREADABLE;
  try {
    message = err instanceof Error ? String(err.message) : String(err);
  } catch {
    // keep the fixed message
  }
  let stack = message;
  try {
    if (err instanceof Error && err.stack) stack = String(err.stack);
  } catch {
    // keep the message
  }
  return { message, stack };
}

function internal(command: string, asOf: string, err: unknown): Outcome {
  const { message, stack } = readThrown(err);
  return {
    result: fail(command, asOf, [{ code: "INTERNAL_ERROR", message }]),
    stack,
  };
}

// One `capdesk:` line plus at most one hint line per problem. Every value goes
// through the value escape, so the line breaks are only the ones written here
// (ADR-0007 Output, gf-arch15). `code` is a registry literal; `line` a number.
function problemLine(p: Problem<string>): string {
  const where = [
    p.file === undefined ? "" : `file: ${escapeValue(p.file)}`,
    p.line === undefined ? "" : `line: ${p.line}`,
    p.field === undefined ? "" : `field: ${escapeValue(p.field)}`,
  ].filter((s) => s !== "");
  const details = where.length === 0 ? "" : ` (${where.join(", ")})`;
  const hint = p.hint === undefined ? "" : `  hint: ${escapeValue(p.hint)}\n`;
  return `capdesk: ${p.code}: ${escapeValue(p.message)}${details}\n${hint}`;
}

// One `  stack: ` line per LF-separated part of a stack, empty parts included, so a
// thrown message or frame can never start a line of its own (ADR-0007 gf-arch33).
// A part of printable ASCII only holds nothing to escape: the value escape would
// return it unchanged, so it is skipped for speed (a stack has many such parts).
const PRINTABLE_ASCII = /^[\x20-\x7e]*$/;
function stackLines(stack: string): string {
  return stack
    .split("\n")
    .map(
      (part) =>
        `  stack: ${PRINTABLE_ASCII.test(part) ? part : escapeValue(part)}\n`,
    )
    .join("");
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
  let refusal = "";
  if (!json && outcome.spec) {
    const { spec } = outcome;
    try {
      const rendered: unknown = outcome.result.ok
        ? spec.text(outcome.result)
        : (spec.refusalText?.(outcome.result) ?? "");
      if (typeof rendered !== "string") {
        throw new InvalidResult("text() did not return a string");
      }
      if (outcome.result.ok) text = rendered;
      else refusal = rendered;
    } catch (err) {
      outcome = internal(outcome.result.command, outcome.result.as_of, err);
    }
  }
  let { result } = outcome;
  const stack = outcome.stack === undefined ? "" : stackLines(outcome.stack);
  if (json) {
    let stderr = stack;
    let stdout: string;
    try {
      stdout = `${canonicalJson(result)}\n`;
    } catch (err) {
      // Never half a document: a fixed envelope with empty data. The JSON copy
      // is escaped by canonicalJson; the stderr line gets the value escape.
      const thrown = readThrown(err).message;
      result = fail(result.command, result.as_of, [
        {
          code: "INTERNAL_ERROR",
          message: `result could not be serialised: ${thrown}`,
        },
      ]);
      stdout = `${canonicalJson(result)}\n`;
      stderr += `  error: result could not be serialised: ${escapeValue(thrown)}\n`;
    }
    return {
      code: exitCodeFor(result),
      stdout,
      stderr: escapeDocument(stderr),
    };
  }
  // Problem lines, refusal-data lines, then the stack last.
  const stderr =
    [...result.errors, ...result.warnings].map(problemLine).join("") +
    refusal +
    stack;
  return {
    code: exitCodeFor(result),
    // The document pass: a backstop over the whole text, keeping LF and tab.
    stdout: escapeDocument(text),
    stderr: escapeDocument(stderr),
  };
}
