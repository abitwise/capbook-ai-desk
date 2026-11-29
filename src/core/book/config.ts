// Book config schema 1 (ADR-0020 decision 1): exactly 4 keys, every one stored.
// Messages are fixed text: no value read from the file is echoed (ADR-0007).
import { lstatSync, readFileSync } from "node:fs";
import path from "node:path";
import { z } from "zod";
import type { ErrorCode } from "../codes.js";
import { byCodeUnit } from "../model/order.js";
import { parseBook, stringifyBook } from "../model/yaml.js";
import type { Errors, Problem } from "../result.js";

export const CONFIG_FILE = ".capdesk/config.yaml";

export const DISPATCH_VALUES = ["auto", "role-load"] as const;
export type Dispatch = (typeof DISPATCH_VALUES)[number];
export const DISPATCH_HINT = `allowed: ${DISPATCH_VALUES.join(", ")}`;

// Keys in schema order. approval_mode accepts only `chat`; until CAP-012 adds
// APPROVAL_MODE_UNSUPPORTED any other value is CONFIG_INVALID (plan Q7).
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
        problems.push({
          code: "CONFIG_INVALID",
          message: "unknown key",
          file: CONFIG_FILE,
          field: [...issue.path, key].join("."),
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
    problems.push({
      code: "CONFIG_INVALID",
      message: present ? "wrong value or type" : "missing key",
      file: CONFIG_FILE,
      field,
    });
  }
  problems.sort((a, b) => byCodeUnit(a.field ?? "", b.field ?? ""));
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
    bytes = readFileSync(file);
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
