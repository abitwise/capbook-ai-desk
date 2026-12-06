// Book config schema 1 (ADR-0020 decision 1): exactly 4 keys, every one stored.
// Messages are fixed text: no value read from the file is echoed (ADR-0007).
import { z } from "zod";
import type { ErrorCode } from "../codes.js";
import { byCodeUnit } from "../model/order.js";
import { parseBook, stringifyBook } from "../model/yaml.js";
import type { Errors, Problem } from "../result.js";
import { readBookFile, type ReadBookFileResult } from "./read.js";

export const CONFIG_FILE = ".capdesk/config.yaml";

/** Largest book file read, shared with the state.yaml read (ADR-0020 rule 1). */
export const BOOK_FILE_MAX_BYTES = 65536;
/** Most faults listed before the count problem (ADR-0004 gf-arch17, ADR-0020 rule 1). */
export const CHECK_ERRORS_MAX = 200;
/** Code points of an unknown key kept in a problem (ADR-0007 Output). */
const KEY_CUT = 64;

export const DISPATCH_VALUES = ["auto", "role-load"] as const;
export type Dispatch = (typeof DISPATCH_VALUES)[number];
export const DISPATCH_HINT = `allowed: ${DISPATCH_VALUES.join(", ")}`;

// Keys in schema order. approval_mode accepts only `chat` in M0 (ADR-0012).
const ConfigSchema = z.strictObject({
  schema: z.literal(1),
  approval_mode: z.literal("chat"),
  dispatch: z.enum(DISPATCH_VALUES),
  git: z.strictObject({ autocommit: z.boolean() }),
});

export type Config = z.infer<typeof ConfigSchema>;

export type ConfigResult =
  { ok: true; config: Config } | { ok: false; errors: Errors };

/** The config file init writes: every key explicit (ADR-0020). */
export function configYaml(dispatch: Dispatch): string {
  const config: Config = {
    schema: 1,
    approval_mode: "chat",
    dispatch,
    git: { autocommit: true },
  };
  return stringifyBook(config);
}

function fileFault(message: string, line?: number): ConfigResult {
  const problem: Problem<ErrorCode> = {
    code: "CONFIG_INVALID",
    message,
    file: CONFIG_FILE,
  };
  if (line !== undefined) problem.line = line;
  return { ok: false, errors: [problem] };
}

/** True when `value` holds a key at `keys` (a missing key reads as "missing", not "wrong"). */
function has(value: unknown, keys: readonly PropertyKey[]): boolean {
  let at = value;
  for (const key of keys) {
    if (typeof at !== "object" || at === null || !Object.hasOwn(at, key)) {
      return false;
    }
    at = (at as Record<PropertyKey, unknown>)[key];
  }
  return true;
}

/** `key` cut to its first KEY_CUT code points plus `...`; never splits a surrogate pair. */
function cutKey(key: string): { text: string; cut: boolean } {
  let count = 0;
  let end = 0;
  for (const ch of key) {
    if (count === KEY_CUT)
      return { text: `${key.slice(0, end)}...`, cut: true };
    count += 1;
    end += ch.length;
  }
  return { text: key, cut: false };
}

/** Checks a parsed config; lists every fault, sorted by field. */
function checkConfig(value: unknown): ConfigResult {
  const parsed = ConfigSchema.safeParse(value);
  if (parsed.success) return { ok: true, config: parsed.data };
  const problems: Problem<ErrorCode>[] = [];
  for (const issue of parsed.error.issues) {
    if (issue.path.length === 0 && issue.code !== "unrecognized_keys") {
      return fileFault("the config file is not a YAML map");
    }
    if (issue.code === "unrecognized_keys") {
      for (const key of issue.keys) {
        const shown = cutKey(key);
        problems.push({
          code: "CONFIG_INVALID",
          message: shown.cut
            ? `unknown key (key cut to ${KEY_CUT} code points)`
            : "unknown key",
          file: CONFIG_FILE,
          field: [...issue.path, shown.text].join("."),
        });
      }
      continue;
    }
    const field = issue.path.join(".");
    const present = has(value, issue.path);
    if (field === "dispatch" && present) {
      problems.push({
        code: "DISPATCH_SETTING_INVALID",
        message: "dispatch is not an allowed value",
        file: CONFIG_FILE,
        field,
        hint: DISPATCH_HINT,
      });
      continue;
    }
    if (field === "approval_mode" && present) {
      problems.push({
        code: "APPROVAL_MODE_UNSUPPORTED",
        message: "approval_mode is not a supported value",
        file: CONFIG_FILE,
        field,
        hint: "allowed: chat",
      });
      continue;
    }
    problems.push({
      code: "CONFIG_INVALID",
      message: present ? "wrong value or type" : "missing key",
      file: CONFIG_FILE,
      field,
    });
  }
  problems.sort((a, b) => byCodeUnit(a.field ?? "", b.field ?? ""));
  const total = problems.length;
  if (total > CHECK_ERRORS_MAX) {
    problems.length = CHECK_ERRORS_MAX;
    problems.push({
      code: "CONFIG_INVALID",
      message: `the config file has ${total} faults; only the first ${CHECK_ERRORS_MAX} are listed`,
      file: CONFIG_FILE,
    });
  }
  const [first, ...rest] = problems;
  // shortcut: zod reported only issues this mapping skips; treat as unreadable. Upgrade if one shows up.
  if (first === undefined) return fileFault("the config file is not valid");
  return { ok: false, errors: [first, ...rest] };
}

/** The fixed message for a config the book read could not return. */
function readFault(read: Exclude<ReadBookFileResult, { ok: true }>): string {
  if (read.reason === "missing") return "the config file is missing";
  if (read.reason === "too-large") {
    return `the config file is larger than ${BOOK_FILE_MAX_BYTES} bytes`;
  }
  // CAP-008 criterion 30: a socket swapped in after the lstat fails the open
  // with ENXIO (Linux) or EOPNOTSUPP (macOS); a swapped entry is not regular.
  if (
    read.reason === "not-regular" ||
    read.errno === "ENXIO" ||
    read.errno === "EOPNOTSUPP"
  ) {
    return "the config file is not a regular file";
  }
  return `the config file cannot be read (${read.errno ?? "UNKNOWN"})`;
}

/**
 * Reads and validates `<root>/.capdesk/config.yaml` (ADR-0020 rule 1) through
 * the book read (ADR-0004 gf-arch24 item 2): each component listed and lstat-ed,
 * opened without following a link or blocking, bounded. Also gives the
 * `git.autocommit` doctor uses: the parsed boolean, otherwise true (item 4).
 * A valid config also gives the bytes read, so `ledger adopt` records the
 * bytes this check validated with no second read (ADR-0011 gf-arch52 rule 7).
 */
export function readConfig(root: string): {
  result: ConfigResult;
  autocommit: boolean;
  bytes?: Uint8Array;
} {
  const read = readBookFile(root, CONFIG_FILE, BOOK_FILE_MAX_BYTES);
  if (!read.ok) return { result: fileFault(readFault(read)), autocommit: true };
  let text: string;
  try {
    text = new TextDecoder("utf-8", { fatal: true }).decode(read.bytes);
  } catch {
    return {
      result: fileFault("the config file is not valid UTF-8"),
      autocommit: true,
    };
  }
  const parsed = parseBook(text);
  if (!parsed.ok) {
    return {
      result: fileFault(
        `the config file is not valid YAML: ${parsed.reason}`,
        parsed.line,
      ),
      autocommit: true,
    };
  }
  const value: unknown = parsed.value;
  const autocommit = has(value, ["git", "autocommit"])
    ? (value as { git: { autocommit: unknown } }).git.autocommit
    : undefined;
  const result = checkConfig(value);
  return {
    result,
    autocommit: typeof autocommit === "boolean" ? autocommit : true,
    ...(result.ok ? { bytes: read.bytes } : {}),
  };
}

/** Loads and validates `<root>/.capdesk/config.yaml` (ADR-0020 rule 1). */
export function loadConfig(root: string): ConfigResult {
  return readConfig(root).result;
}
