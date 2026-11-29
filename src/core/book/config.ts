// Book config schema 1 (ADR-0020 decision 1): exactly 4 keys, every one stored.
// Messages are fixed text: no value read from the file is echoed (ADR-0007).
import {
  closeSync,
  constants,
  fstatSync,
  lstatSync,
  openSync,
  readSync,
} from "node:fs";
import path from "node:path";
import { z } from "zod";
import type { ErrorCode } from "../codes.js";
import { byCodeUnit } from "../model/order.js";
import { parseBook, stringifyBook } from "../model/yaml.js";
import type { Errors, Problem } from "../result.js";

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

/** Loads and validates `<root>/.capdesk/config.yaml` (ADR-0020 rule 1). */
export function loadConfig(root: string): ConfigResult {
  const file = path.join(root, CONFIG_FILE);
  let bytes: Uint8Array;
  try {
    // lstat first: a symlinked config is refused, never followed out of the
    // book (NFR-14), so no outside text reaches `field`.
    if (!lstatSync(file).isFile()) {
      return fileFault("the config file is not a regular file");
    }
    // Read at most one byte past the bound, so an oversized file is refused
    // before any decode or parse and never held whole (ADR-0020 rule 1).
    const limit = BOOK_FILE_MAX_BYTES + 1;
    const buf = Buffer.allocUnsafe(limit);
    let total = 0;
    // A swap after the lstat (R-066-2, NFR-14): O_NOFOLLOW refuses a link
    // (ELOOP), O_NONBLOCK keeps a FIFO from blocking the open, and fstat on the
    // descriptor refuses anything that is not a regular file.
    let fd: number;
    try {
      fd = openSync(
        file,
        constants.O_RDONLY | constants.O_NONBLOCK | constants.O_NOFOLLOW,
      );
    } catch (err) {
      if ((err as { code?: unknown }).code === "ELOOP") {
        return fileFault("the config file is not a regular file");
      }
      throw err;
    }
    try {
      if (!fstatSync(fd).isFile()) {
        return fileFault("the config file is not a regular file");
      }
      while (total < limit) {
        const n = readSync(fd, buf, total, limit - total, null);
        if (n === 0) break;
        total += n;
      }
    } finally {
      closeSync(fd);
    }
    if (total > BOOK_FILE_MAX_BYTES) {
      return fileFault(
        `the config file is larger than ${BOOK_FILE_MAX_BYTES} bytes`,
      );
    }
    bytes = buf.subarray(0, total);
  } catch (err) {
    if ((err as { code?: unknown }).code === "ENOENT") {
      return fileFault("the config file is missing");
    }
    throw err;
  }
  let text: string;
  try {
    text = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch {
    return fileFault("the config file is not valid UTF-8");
  }
  const parsed = parseBook(text);
  if (!parsed.ok) {
    return fileFault(
      `the config file is not valid YAML: ${parsed.reason}`,
      parsed.line,
    );
  }
  return checkConfig(parsed.value);
}
