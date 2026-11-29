// The stored-version read for book references (ADR-0006 gf-arch22 item 4 with the
// gf-arch24 and gf-arch25 bullets; ADR-0026 gf-arch22 items 1 to 3 and gf-arch25;
// CAP-015 T2). One function reads every stored version of every kind, through the
// book read. No figure from a file that is not intact is ever returned.
// CAP-062 adds `resolveRef` (caller references) here; CAP-010 reads `policy/`.
import type { ErrorCode } from "../codes.js";
import { parseBook, stringifyBook } from "../model/yaml.js";
import type { Problem } from "../result.js";
import { BOOK_FILE_MAX_BYTES, CHECK_ERRORS_MAX } from "./config.js";
import {
  listDir,
  readBookFile,
  readListedFile,
  VERSION_FILE_MAX_BYTES,
  type DirEntry,
} from "./read.js";

export type VersionReadCode = Extract<
  ErrorCode,
  "FILE_MODIFIED" | "FILE_MISSING"
>;
export type VersionProblem = Problem<VersionReadCode>;
/** A refusal always names at least one fault. */
export type VersionProblems = [VersionProblem, ...VersionProblem[]];

export type VersionKind = "positions" | "policy";
/** The book key that holds a version id (ADR-0026 gf-arch22). */
export type RefField = "policy" | "positions" | "parent";

export interface Heads {
  policy: string | null;
  positions: string | null;
}

export type HeadsResult =
  ({ ok: true } & Heads) | { ok: false; errors: VersionProblems };

export type VersionResult =
  | { ok: true; id: string; file: string; bytes: Uint8Array }
  | {
      ok: false;
      errors: VersionProblems;
      /** Present on FILE_MISSING: the id the book key names (Tech Lead plan). */
      data?: { missing: Partial<Record<RefField, string>> };
    };

export const STATE_YAML = ".capdesk/state.yaml";
export const FULL_ID = /^sha256:[0-9a-f]{64}$/;
const VERSION_NAME = /^([0-9]{4,})-([0-9a-f]{16})\.yaml$/;
const HEAD_KEYS = ["policy", "positions"] as const;
const FIELD_CUT = 64;

// ADR-0026 gf-arch22 table hints.
const HINT_MODIFIED =
  "restore the file from git; positions/*, policy/* and state.yaml cannot be adopted";
const HINT_MISSING = "restore it from git; capdesk doctor names the path";

/** FILE_MODIFIED naming a book file (ADR-0026 gf-arch22). Fixed ASCII message. */
export function fileModified(
  file: string,
  message: string,
  field?: string,
): VersionProblem {
  return field === undefined
    ? { code: "FILE_MODIFIED", message, file, hint: HINT_MODIFIED }
    : { code: "FILE_MODIFIED", message, file, field, hint: HINT_MODIFIED };
}

const decoder = new TextDecoder("utf-8", { fatal: true });

/** Fatal UTF-8 decode; null when the bytes are not UTF-8. */
export function decodeUtf8(bytes: Uint8Array): string | null {
  try {
    return decoder.decode(bytes);
  } catch {
    return null;
  }
}

function isMap(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

/** `.capdesk/state.yaml`, the same bytes `init` writes for null heads. */
export function stateYaml(heads: Heads): string {
  return stringifyBook({ policy: heads.policy, positions: heads.positions });
}

/** Reads the heads from `.capdesk/state.yaml`, the only place a head lives. */
export function readHeads(root: string): HeadsResult {
  const fail = (message: string, field?: string): HeadsResult => ({
    ok: false,
    errors: [fileModified(STATE_YAML, message, field)],
  });
  const read = readBookFile(root, STATE_YAML, BOOK_FILE_MAX_BYTES);
  if (!read.ok) {
    if (read.reason === "missing") {
      return {
        ok: false,
        errors: [
          {
            code: "FILE_MISSING",
            message: "the heads file is missing",
            file: STATE_YAML,
            hint: HINT_MISSING,
          },
        ],
      };
    }
    if (read.reason === "not-regular") {
      return fail("the heads file is not a regular file");
    }
    if (read.reason === "too-large") {
      return fail(`the heads file is larger than ${BOOK_FILE_MAX_BYTES} bytes`);
    }
    return fail(`the heads file cannot be read (${read.errno ?? "UNKNOWN"})`);
  }
  const text = decodeUtf8(read.bytes);
  if (text === null) return fail("the heads file is not valid UTF-8");
  const parsed = parseBook(text);
  if (!parsed.ok) return fail("the heads file is not valid YAML");
  const value = parsed.value;
  if (!isMap(value)) {
    return fail("the heads file is not a map of policy and positions");
  }
  const errors: VersionProblem[] = [];
  const heads: Heads = { policy: null, positions: null };
  for (const key of HEAD_KEYS) {
    const v = Object.hasOwn(value, key) ? value[key] : undefined;
    if (v === null || (typeof v === "string" && FULL_ID.test(v))) {
      heads[key] = v;
    } else if (v === undefined) {
      errors.push(fileModified(STATE_YAML, "a head key is missing", key));
    } else {
      errors.push(
        fileModified(
          STATE_YAML,
          "a head is neither null nor a full version id",
          key,
        ),
      );
    }
  }
  for (const key of Object.keys(value)) {
    if ((HEAD_KEYS as readonly string[]).includes(key)) continue;
    // ADR-0007 gf-arch15: book text in `field` keeps at most 64 code points.
    const cps = [...key];
    errors.push(
      cps.length > FIELD_CUT
        ? fileModified(
            STATE_YAML,
            "the heads file holds a key other than policy and positions (key cut to 64 code points)",
            `${cps.slice(0, FIELD_CUT).join("")}...`,
          )
        : fileModified(
            STATE_YAML,
            "the heads file holds a key other than policy and positions",
            key,
          ),
    );
  }
  // ADR-0006 gf-arch32: at most CHECK_ERRORS_MAX problems, then one count problem.
  const total = errors.length;
  if (total > CHECK_ERRORS_MAX) {
    errors.length = CHECK_ERRORS_MAX;
    errors.push(
      fileModified(
        STATE_YAML,
        `the heads file has ${total} faults; only the first ${CHECK_ERRORS_MAX} are listed`,
      ),
    );
  }
  const [first, ...rest] = errors;
  return first === undefined
    ? { ok: true, ...heads }
    : { ok: false, errors: [first, ...rest] };
}

/**
 * The entries of `<kind>/` named `<NNNN>-<id16>.yaml`, in name order, with their
 * lstat kind. An entry whose lstat failed is kept, with its errno. A missing,
 * unlistable or linked directory holds no candidates.
 */
export function candidates(root: string, kind: VersionKind): DirEntry[] {
  const listed = listDir(root, kind);
  if (!listed.ok) return [];
  return listed.entries.filter((e) => VERSION_NAME.test(e.name));
}

/** The next `<NNNN>` of `<kind>/`: highest stored plus 1, at least 4 digits. */
export function nextNumber(root: string, kind: VersionKind): string {
  let max = 0n;
  for (const e of candidates(root, kind)) {
    const n = BigInt((VERSION_NAME.exec(e.name) as RegExpExecArray)[1] ?? "0");
    if (n > max) max = n;
  }
  return (max + 1n).toString().padStart(4, "0");
}

/**
 * Reads the stored version a book key names (a head or a `parent`). Per reference
 * (ADR-0026 gf-arch25 R2): FILE_MODIFIED for each candidate that is not intact, then
 * FILE_MISSING only when there was none and no intact candidate has the full id.
 * `opts.sha256` replaces the hash, for tests only (a real 64-bit collision is not
 * affordable as a fixture; Tech Lead plan T2).
 */
export function readVersion(
  root: string,
  kind: VersionKind,
  id: string,
  field: RefField,
  opts: { sha256?: (bytes: Uint8Array) => string } = {},
): VersionResult {
  if (!FULL_ID.test(id)) {
    throw new TypeError("readVersion: the id is not a full version id");
  }
  const id16 = id.slice(7, 23);
  const errors: VersionProblem[] = [];
  let match: { file: string; bytes: Uint8Array } | undefined;
  // ADR-0006 gf-arch41: one listing, read in listing order, stop at the 200th
  // problem; a later candidate with this id16 adds one count problem.
  const named = candidates(root, kind).filter(
    (e) => e.name.slice(-21, -5) === id16,
  );
  for (const entry of named) {
    if (errors.length === CHECK_ERRORS_MAX) {
      errors.push(
        fileModified(
          kind,
          `the directory holds ${named.length} stored versions named with this id; reading stopped after the first ${CHECK_ERRORS_MAX} faults`,
        ),
      );
      break;
    }
    const file = `${kind}/${entry.name}`;
    // Listed, but its lstat failed: named, never opened (its kind is "other").
    if (entry.errno !== undefined) {
      errors.push(
        fileModified(
          file,
          `the stored version cannot be read (${entry.errno})`,
        ),
      );
      continue;
    }
    if (entry.kind !== "file") {
      errors.push(
        fileModified(file, "the stored version is not a regular file"),
      );
      continue;
    }
    const read = readListedFile(root, kind, entry.name, VERSION_FILE_MAX_BYTES);
    if (!read.ok) {
      // Listed, then gone: a concurrent delete, so not a candidate.
      if (read.reason === "missing") continue;
      let message: string;
      if (read.reason === "not-regular") {
        message = "the stored version is not a regular file";
      } else if (read.reason === "too-large") {
        message = `the stored version is larger than ${VERSION_FILE_MAX_BYTES} bytes`;
      } else {
        message = `the stored version cannot be read (${read.errno ?? "UNKNOWN"})`;
      }
      errors.push(fileModified(file, message));
      continue;
    }
    const hash = opts.sha256 ? opts.sha256(read.bytes) : read.sha256;
    if (hash.slice(7, 23) !== id16) {
      errors.push(
        fileModified(
          file,
          "the stored version does not match the id in its name",
        ),
      );
      continue;
    }
    if (hash === id && match === undefined) match = { file, bytes: read.bytes };
  }
  const [first, ...rest] = errors;
  if (first !== undefined) return { ok: false, errors: [first, ...rest] };
  if (match === undefined) {
    return {
      ok: false,
      errors: [
        {
          code: "FILE_MISSING",
          message: "no intact stored version holds the id this key names",
          field,
          hint: HINT_MISSING,
        },
      ],
      data: { missing: { [field]: id } },
    };
  }
  return { ok: true, id, file: match.file, bytes: match.bytes };
}
