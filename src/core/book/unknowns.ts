// The book's unknowns list, `unknowns.yaml` (ADR-0006, ADR-0009 gf-arch76; CAP-011
// T3). The reader reads it as readMaster reads the master: through the book read
// with the 16 MiB bound (owner-approved U1), never through a link, then UTF-8,
// parseBook (P4 included) and the strict six-key schema. A fault is exactly one
// FILE_MISSING or FILE_MODIFIED naming the file, with no field or line, and the
// fixed message of the ADR-0009 reading table. The sync makes the `instrument:`
// entries exactly the gaps of a master (ADR-0009 "The unknown entries").
import { z } from "zod";
import { sha256 } from "../model/hash.js";
import { byCodeUnit } from "../model/order.js";
import { PARSE_WORK_REASON, parseBook } from "../model/yaml.js";
import { readBookFile, VERSION_FILE_MAX_BYTES } from "./read.js";
import {
  decodeUtf8,
  fileModified,
  HINT_MISSING,
  type VersionProblem,
} from "./versions.js";

export const UNKNOWNS_FILE = "unknowns.yaml";

/** ADR-0009 gf-arch76: one fixed text for every instrument gap. */
export const GAP_REASON = "not in the instrument entry";
/** ADR-0009 gf-arch76: the writer's ledger command, never the run id. */
export const GAP_RAISED_IN = "instruments set";

/** An entry in ADR-0006 key order. */
export interface Unknown {
  id: string;
  subject: string;
  field: string;
  reason: string;
  raised_in: string;
  first_seen: number;
}

const ID16 = /^[0-9a-f]{16}$/;
const entry = z.strictObject({
  id: z.string().regex(ID16),
  subject: z.string().min(1),
  field: z.string().min(1),
  reason: z.string().min(1),
  raised_in: z.string().min(1),
  first_seen: z.number().int().min(1).max(Number.MAX_SAFE_INTEGER),
});
const list = z
  .array(entry)
  .refine((l) =>
    l.every((u, i) => i === 0 || byCodeUnit(l[i - 1]?.id ?? "", u.id) < 0),
  );

/** ADR-0006: the first 16 hex of SHA-256 of `subject + "\n" + field`. */
export function unknownId(subject: string, field: string): string {
  return sha256(`${subject}\n${field}`).slice(7, 23);
}

export type UnknownsResult =
  | { ok: true; unknowns: Unknown[]; sha256: string }
  | { ok: false; errors: [VersionProblem] };

const modified = (message: string): UnknownsResult => ({
  ok: false,
  errors: [fileModified(UNKNOWNS_FILE, message)],
});

/** The list in file order with the sha256 of its bytes, or exactly one FILE_* problem. */
export function readUnknowns(root: string): UnknownsResult {
  const read = readBookFile(root, UNKNOWNS_FILE, VERSION_FILE_MAX_BYTES);
  if (!read.ok) {
    switch (read.reason) {
      case "missing":
        return {
          ok: false,
          errors: [
            {
              code: "FILE_MISSING",
              message: "the unknowns list is missing",
              file: UNKNOWNS_FILE,
              hint: HINT_MISSING,
            },
          ],
        };
      case "not-regular":
        return modified("the unknowns list is not a regular file");
      case "too-large":
        // Never decoded or parsed (U1).
        return modified(
          `the unknowns list is larger than ${VERSION_FILE_MAX_BYTES} bytes`,
        );
      default:
        return modified(
          `the unknowns list cannot be read (${read.errno ?? "UNKNOWN"})`,
        );
    }
  }
  const text = decodeUtf8(read.bytes);
  if (text === null) return modified("the unknowns list is not valid UTF-8");
  const parsed = parseBook(text);
  if (!parsed.ok) {
    return modified(
      parsed.reason === PARSE_WORK_REASON
        ? "the unknowns list needs more parse work than the limit allows"
        : "the unknowns list is not valid YAML",
    );
  }
  const checked = list.safeParse(parsed.value);
  if (!checked.success) {
    return modified("the unknowns list does not fit the unknowns schema");
  }
  return { ok: true, unknowns: checked.data, sha256: read.sha256 };
}

/** The ADR-0006 key order, for stringifyBook. */
export function storedUnknown(u: Unknown): Unknown {
  return {
    id: u.id,
    subject: u.subject,
    field: u.field,
    reason: u.reason,
    raised_in: u.raised_in,
    first_seen: u.first_seen,
  };
}

/** What a master entry needs for its gaps. */
export interface GapSource {
  id: string;
  sleeve?: string | null;
  exposures?: { sector?: unknown; country?: unknown; currency?: unknown };
}

const EXPOSURE_MAPS = ["sector", "country", "currency"] as const;

/** The entry's gaps in field order: `sleeve`, then each absent exposure map. */
export function gapFields(e: GapSource): string[] {
  const fields: string[] = [];
  if (e.sleeve === undefined || e.sleeve === null) fields.push("sleeve");
  for (const m of EXPOSURE_MAPS) {
    if (e.exposures?.[m] === undefined) fields.push(`exposures.${m}`);
  }
  return fields;
}

export interface UnknownsSync {
  /** The new list, sorted by id. */
  unknowns: Unknown[];
  /** The entries the sync adds, sorted by id; `first_seen` is `seq`. */
  added: Unknown[];
  /** The ids of the `instrument:` entries it removes, sorted. */
  cleared: string[];
}

/**
 * ADR-0009 gf-arch76: the `instrument:` entries become exactly the gaps of
 * `master`. An open entry is kept as read (byte-identical once written); a gap
 * with no entry gets one with `first_seen: seq`; an entry whose gap closed is
 * removed. Entries with any other subject are carried forward.
 */
export function syncUnknowns(
  existing: readonly Unknown[],
  master: readonly GapSource[],
  seq: number,
): UnknownsSync {
  const byId = new Map(existing.map((u) => [u.id, u]));
  const open = new Set<string>();
  const added: Unknown[] = [];
  const kept: Unknown[] = existing.filter(
    (u) => !u.subject.startsWith("instrument:"),
  );
  for (const e of master) {
    const subject = `instrument:${e.id}`;
    for (const field of gapFields(e)) {
      const id = unknownId(subject, field);
      open.add(id);
      const had = byId.get(id);
      if (had !== undefined) {
        kept.push(had);
        continue;
      }
      const u: Unknown = {
        id,
        subject,
        field,
        reason: GAP_REASON,
        raised_in: GAP_RAISED_IN,
        first_seen: seq,
      };
      added.push(u);
      kept.push(u);
    }
  }
  const cleared = existing
    .filter((u) => u.subject.startsWith("instrument:") && !open.has(u.id))
    .map((u) => u.id);
  const order = (a: Unknown, b: Unknown) => byCodeUnit(a.id, b.id);
  return {
    unknowns: kept.sort(order),
    added: added.sort(order),
    cleared: cleared.sort(byCodeUnit),
  };
}
