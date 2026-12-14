// `positions diff [<a> <b>]` in the core (CAP-062 T4; ADR-0007 gf-arch22, ADR-0026
// gf-arch22 items 1 to 3 and gf-arch25, ADR-0006 gf-arch22 item 3). A read: no
// lock, no write. `data` on success is the one diff function's result unchanged.
// Memory (NFR-15): one version is parsed completely and only its PositionVersion
// kept before the next parse starts, so two parse peaks are never held at once.
import type { ErrorCode } from "../codes.js";
import {
  checkRef,
  isCountProblem,
  readHeads,
  readVersion,
  resolveRef,
  type RefField,
} from "../book/versions.js";
import { fail, succeed, type CliResult, type Problem } from "../result.js";
import { diffVersions } from "./diff.js";
import { parseVersion, type PositionVersion } from "./version.js";

export const DIFF_COMMAND = "positions diff";

export interface DiffOptions {
  /** Replaces the hash, for tests only; the CLI never passes it. */
  sha256?: (bytes: Uint8Array) => string;
}

type Errors = [Problem<ErrorCode>, ...Problem<ErrorCode>[]];

function nonEmpty(errors: Problem<ErrorCode>[]): Errors | undefined {
  const [first, ...rest] = errors;
  return first === undefined ? undefined : [first, ...rest];
}

type Loaded =
  | { ok: true; version: PositionVersion }
  | {
      ok: false;
      errors: Errors;
      data?: { missing: Partial<Record<RefField, string>> };
    };

/** Reads and parses the version a book key names; the bytes are dropped on return. */
function loadKeyed(
  root: string,
  id: string,
  field: RefField,
  opts: DiffOptions,
): Loaded {
  const read = readVersion(root, "positions", id, field, opts);
  if (!read.ok) {
    return read.data === undefined
      ? { ok: false, errors: read.errors }
      : { ok: false, errors: read.errors, data: read.data };
  }
  const parsed = parseVersion(read.bytes, read.file);
  return parsed.ok
    ? { ok: true, version: parsed.version }
    : { ok: false, errors: [parsed.error] };
}

/** The no-argument form: the head against its parent, or an empty base. */
function diffHead(root: string, asOf: string, opts: DiffOptions): CliResult {
  const heads = readHeads(root);
  if (!heads.ok) return fail(DIFF_COMMAND, asOf, heads.errors);
  const headId = heads.positions;
  if (headId === null) {
    return fail(DIFF_COMMAND, asOf, [
      {
        code: "POSITIONS_HEAD_NONE",
        message: "the book holds no position version yet",
        hint: "load positions with capdesk positions import",
      },
    ]);
  }
  const head = loadKeyed(root, headId, "positions", opts);
  if (!head.ok) return fail(DIFF_COMMAND, asOf, head.errors, head.data);
  const parentId = head.version.parent;
  if (parentId === null) {
    // SA-Q65 option (a): a diff from an empty base.
    return succeed(DIFF_COMMAND, asOf, {
      ...diffVersions(null, head.version, { base: null, other: headId }),
    });
  }
  const parent = loadKeyed(root, parentId, "parent", opts);
  if (!parent.ok) return fail(DIFF_COMMAND, asOf, parent.errors, parent.data);
  return succeed(DIFF_COMMAND, asOf, {
    ...diffVersions(parent.version, head.version, {
      base: parentId,
      other: headId,
    }),
  });
}

/** The two-argument form: `a` is the base (`data.from`), `b` the other version. */
function diffRefs(
  root: string,
  asOf: string,
  a: string,
  b: string,
  opts: DiffOptions,
): CliResult {
  const refs = { a, b };
  const pairs = [
    ["a", a],
    ["b", b],
  ] as const;
  // The reference check for a then b; nothing is read while one fails. A file is
  // reported once, at its first reference, in both loops; a count problem is
  // not a file and is kept for each reference.
  const reported = new Set<string>();
  const checked: Problem<ErrorCode>[] = [];
  for (const [field, arg] of pairs) {
    const c = checkRef(root, "positions", arg, field);
    if (c.ok) continue;
    if (c.error.code === "FILE_MODIFIED" && c.error.file !== undefined) {
      if (reported.has(c.error.file)) continue;
      reported.add(c.error.file);
    }
    checked.push(c.error);
  }
  const checkErrors = nonEmpty(checked);
  if (checkErrors) return fail(DIFF_COMMAND, asOf, checkErrors, { refs });

  // The read check for a then b.
  const read: Problem<ErrorCode>[] = [];
  const candidates: Partial<Record<"a" | "b", string[]>> = {};
  const found: { id: string; file: string; bytes: Uint8Array }[] = [];
  for (const [field, arg] of pairs) {
    const r = resolveRef(root, "positions", arg, field, opts);
    if (r.ok) {
      found.push(r);
      continue;
    }
    for (const e of r.errors) {
      // The count problem of a stopped read is kept for each reference (NFR-10):
      // it never checks or enters `reported`, so it cannot hide a later listing
      // problem on `positions`.
      if (isCountProblem(e)) {
        read.push(e);
        continue;
      }
      if (e.code === "FILE_MODIFIED" && e.file !== undefined) {
        if (reported.has(e.file)) continue;
        reported.add(e.file);
      }
      read.push(e);
    }
    if (r.candidates !== undefined) candidates[field] = r.candidates;
  }
  const readErrors = nonEmpty(read);
  if (readErrors) {
    return fail(
      DIFF_COMMAND,
      asOf,
      readErrors,
      Object.keys(candidates).length === 0 ? { refs } : { refs, candidates },
    );
  }
  const [ra, rb] = found as [
    { id: string; file: string; bytes: Uint8Array },
    { id: string; file: string; bytes: Uint8Array },
  ];
  // Parse a completely, then b; the same file is parsed once.
  const pa = parseVersion(ra.bytes, ra.file);
  const pb = rb.file === ra.file ? pa : parseVersion(rb.bytes, rb.file);
  if (!pa.ok || !pb.ok) {
    const errors: Problem<ErrorCode>[] = [];
    if (!pa.ok) errors.push(pa.error);
    if (!pb.ok && pb !== pa) errors.push(pb.error);
    return fail(DIFF_COMMAND, asOf, errors as Errors, { refs });
  }
  return succeed(DIFF_COMMAND, asOf, {
    ...diffVersions(pa.version, pb.version, { base: ra.id, other: rb.id }),
  });
}

/**
 * `positions diff` with 0 or 2 positionals (the CLI's count check has run).
 * Returns the command's CliResult; it never writes and takes no lock.
 */
export function diffPositions(
  root: string,
  asOf: string,
  positionals: readonly string[],
  opts: DiffOptions = {},
): CliResult {
  if (positionals.length === 0) return diffHead(root, asOf, opts);
  const [a, b] = positionals;
  if (positionals.length !== 2 || a === undefined || b === undefined) {
    throw new TypeError("diffPositions: takes 0 or 2 references");
  }
  return diffRefs(root, asOf, a, b, opts);
}
