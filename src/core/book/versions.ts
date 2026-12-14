// The stored-version read for book references (ADR-0006 gf-arch22 item 4 with the
// gf-arch24 and gf-arch25 bullets; ADR-0026 gf-arch22 items 1 to 3 and gf-arch25;
// CAP-015 T2). One function reads every stored version of every kind, through the
// book read. No figure from a file that is not intact is ever returned.
// CAP-062 adds `resolveRef` (caller references) here; CAP-010 reads `policy/`.
import type { ErrorCode } from "../codes.js";
import { byCodeUnit } from "../model/order.js";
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
export const HINT_MISSING =
  "restore it from git; capdesk doctor names the path";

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

/** A store folder that exists but cannot be listed: refused, never "empty" (CAP-082). */
export interface Unlisted {
  ok: false;
  errors: VersionProblems;
}

/**
 * The entries of `<kind>/` named `<NNNN>-<id16>.yaml`, in name order, with their
 * lstat kind. An entry whose lstat failed is kept, with its errno. A missing or
 * linked directory holds no candidates; one that exists but cannot be listed is
 * `Unlisted`: FILE_MODIFIED naming the folder, so no caller counts it as empty.
 */
export function candidates(
  root: string,
  kind: VersionKind,
): DirEntry[] | Unlisted {
  const listed = listDir(root, kind);
  if (!listed.ok) {
    return listed.reason === "unreadable"
      ? {
          ok: false,
          errors: [
            fileModified(
              kind,
              `the directory cannot be listed (${listed.errno ?? "UNKNOWN"})`,
            ),
          ],
        }
      : [];
  }
  return listed.entries.filter((e) => VERSION_NAME.test(e.name));
}

/**
 * The widest version number a store writes or accepts (CAP-060 N3): D + 22
 * bytes of name stays far under the 255-byte limit.
 */
export const VERSION_DIGITS_MAX = 32;

/**
 * The next `<NNNN>` of `<kind>/`: highest stored plus 1, at least 4 digits. A
 * folder that cannot be listed gives no number, only the refusal. A candidate
 * wider than VERSION_DIGITS_MAX digits, or a next number that would be, is
 * refused the same way: FILE_MODIFIED naming that (or the highest) file.
 */
export function nextNumber(root: string, kind: VersionKind): string | Unlisted {
  const listed = candidates(root, kind);
  if (!Array.isArray(listed)) return listed;
  const D = String(VERSION_DIGITS_MAX);
  let max = 0n;
  let highest = "";
  for (const e of listed) {
    const digits = (VERSION_NAME.exec(e.name) as RegExpExecArray)[1] ?? "0";
    const file = `${kind}/${e.name}`;
    if (digits.length > VERSION_DIGITS_MAX) {
      return {
        ok: false,
        errors: [
          fileModified(file, `the version number has more than ${D} digits`),
        ],
      };
    }
    const n = BigInt(digits);
    if (n > max) {
      max = n;
      highest = file;
    }
  }
  const next = (max + 1n).toString().padStart(4, "0");
  if (next.length > VERSION_DIGITS_MAX) {
    return {
      ok: false,
      errors: [
        fileModified(
          highest,
          `the next version number would have more than ${D} digits`,
        ),
      ],
    };
  }
  return next;
}

const COUNT_PREFIX = "the directory holds ";

/**
 * True for the count problem of a stopped read (readCandidates): FILE_MODIFIED
 * naming the folder (a kind, no "/"), with the count message. The listing problem
 * (`the directory cannot be listed`) is not one.
 */
export function isCountProblem(p: {
  code: string;
  message: string;
  file?: string;
}): boolean {
  return (
    p.code === "FILE_MODIFIED" &&
    p.file !== undefined &&
    !p.file.includes("/") &&
    p.message.startsWith(COUNT_PREFIX)
  );
}

/** One intact candidate: its bytes hash to a full id that starts with its id16. */
type OnIntact = (hash: string, file: string, bytes: Uint8Array) => void;

/**
 * The one candidate loop of every stored-version read (readVersion, resolveRef).
 * ADR-0006 gf-arch41: one listing, read in listing order, stop at the 200th
 * problem; a later candidate with this id16 adds one count problem. Each file is
 * read with readListedFile on a name from that same listing. Returns the
 * FILE_MODIFIED problems; each intact candidate goes to `onIntact`.
 */
function readCandidates(
  root: string,
  kind: VersionKind,
  id16: string,
  opts: { sha256?: (bytes: Uint8Array) => string },
  onIntact: OnIntact,
): VersionProblem[] {
  const listed = candidates(root, kind);
  if (!Array.isArray(listed)) return listed.errors;
  const errors: VersionProblem[] = [];
  const named = listed.filter((e) => e.name.slice(-21, -5) === id16);
  for (const entry of named) {
    if (errors.length === CHECK_ERRORS_MAX) {
      errors.push(
        fileModified(
          kind,
          `${COUNT_PREFIX}${named.length} stored versions named with this id; reading stopped after the first ${CHECK_ERRORS_MAX} faults`,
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
    onIntact(hash, file, read.bytes);
  }
  return errors;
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
  let match: { file: string; bytes: Uint8Array } | undefined;
  const errors = readCandidates(
    root,
    kind,
    id.slice(7, 23),
    opts,
    (hash, file, bytes) => {
      if (hash === id && match === undefined) match = { file, bytes };
    },
  );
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

// Caller references (CAP-062 T2; ADR-0026 gf-arch22 items 2 and 3, gf-arch25 R3).
// A reference is a full id or its first 16 hex, lower case only. It never becomes
// a path: it only filters the names one listing holds. No REF_* problem holds the
// argument, a file or a line; the caller puts the argument in `data`.

export type RefCode = Extract<
  ErrorCode,
  "REF_MALFORMED" | "REF_NOT_FOUND" | "REF_AMBIGUOUS"
>;
export type RefProblem = Problem<RefCode>;

export type CheckRefResult =
  { ok: true } | { ok: false; error: RefProblem | VersionProblem };

export type ResolveRefResult =
  | { ok: true; id: string; file: string; bytes: Uint8Array }
  | {
      ok: false;
      errors: [VersionProblem | RefProblem, ...(VersionProblem | RefProblem)[]];
      /** On REF_AMBIGUOUS: the distinct full ids, sorted with byCodeUnit. */
      candidates?: string[];
    };

const REF_FORM = /^(sha256:[0-9a-f]{64}|[0-9a-f]{16})$/;
const HINT_REF_MALFORMED =
  "pass sha256:<64 hex> or its first 16 hex, in lower case";
const HINT_REF_AMBIGUOUS = "give the full id";
const HINT_REF_NOT_FOUND = "pass a version id the book printed";

function refNotFound(kind: VersionKind, field: string): RefProblem {
  return {
    code: "REF_NOT_FOUND",
    message: `no stored ${kind} version matches the reference`,
    field,
    hint: HINT_REF_NOT_FOUND,
  };
}

/** The id16 a well-formed reference names. */
function id16Of(arg: string): string {
  return arg.length === 16 ? arg : arg.slice(7, 23);
}

/**
 * The reference check: REF_MALFORMED unless `arg` is a full id or an id16 in lower
 * case, else REF_NOT_FOUND when no listed `<NNNN>-<id16>.yaml` carries its id16.
 * It opens no file; whether a candidate is intact is resolveRef's question. A
 * folder that cannot be listed gives its one FILE_MODIFIED instead of a REF_*.
 */
export function checkRef(
  root: string,
  kind: VersionKind,
  arg: string,
  field: string,
): CheckRefResult {
  if (!REF_FORM.test(arg)) {
    return {
      ok: false,
      error: {
        code: "REF_MALFORMED",
        message:
          "the reference is not a full version id or its first 16 hex digits in lower case",
        field,
        hint: HINT_REF_MALFORMED,
      },
    };
  }
  const id16 = id16Of(arg);
  const listed = candidates(root, kind);
  if (!Array.isArray(listed)) return { ok: false, error: listed.errors[0] };
  return listed.some((e) => e.name.slice(-21, -5) === id16)
    ? { ok: true }
    : { ok: false, error: refNotFound(kind, field) };
}

/**
 * The read check of a reference that passed checkRef, through readVersion's loop:
 * FILE_MODIFIED for each candidate that is not intact (capped); then, only when
 * every candidate is intact, REF_NOT_FOUND when no intact candidate has the full
 * id (or none is left), or REF_AMBIGUOUS when an id16 matches two or more distinct
 * full ids. The same bytes under two names are one version. It keeps the bytes of
 * the first intact candidate per full id only, and none once two ids are seen.
 * `opts.sha256` replaces the hash, for tests only.
 */
export function resolveRef(
  root: string,
  kind: VersionKind,
  arg: string,
  field: string,
  opts: { sha256?: (bytes: Uint8Array) => string } = {},
): ResolveRefResult {
  if (!REF_FORM.test(arg)) {
    throw new TypeError("resolveRef: the reference did not pass checkRef");
  }
  const full = arg.length === 16 ? null : arg;
  const ids = new Set<string>();
  let match: { id: string; file: string; bytes: Uint8Array } | undefined;
  const errors = readCandidates(
    root,
    kind,
    id16Of(arg),
    opts,
    (hash, file, bytes) => {
      if (full !== null) {
        if (hash === full && match === undefined) {
          match = { id: hash, file, bytes };
        }
        return;
      }
      if (ids.has(hash)) return;
      ids.add(hash);
      match = ids.size === 1 ? { id: hash, file, bytes } : undefined;
    },
  );
  const [first, ...rest] = errors;
  if (first !== undefined) return { ok: false, errors: [first, ...rest] };
  if (ids.size > 1) {
    return {
      ok: false,
      errors: [
        {
          code: "REF_AMBIGUOUS",
          message: "the short id matches more than one stored version",
          field,
          hint: HINT_REF_AMBIGUOUS,
        },
      ],
      candidates: [...ids].sort(byCodeUnit),
    };
  }
  if (match === undefined) {
    return { ok: false, errors: [refNotFound(kind, field)] };
  }
  return { ok: true, ...match };
}
