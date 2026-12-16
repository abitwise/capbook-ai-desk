// The book's instrument master, `instruments.yaml` (ADR-0006), read for a check
// (CAP-010 T2; CAP-011, CAP-017 and CAP-022 use the same read). Through the book
// read with the explicit 16 MiB bound (ADR-0006 gf-arch42), never through a link.
// Any fault is exactly one FILE_MISSING or FILE_MODIFIED naming the file, with no
// field or line (ADR-0026 gf-arch25 item 6): it cannot be adopted, so the only
// remedy is a restore. Messages are fixed text. CAP-011 extends this file: the
// entry schema and the full-entry read (readMaster) for `instruments set` and the
// `--instruments` merged-master check. CAP-128 (ADR-0006 cap-128-arch): ids are
// unique, so a master that repeats one is refused here for every reader.
import { z } from "zod";
import { readBookFile, VERSION_FILE_MAX_BYTES } from "../book/read.js";
import {
  decodeUtf8,
  fileModified,
  HINT_MISSING,
  type VersionProblem,
} from "../book/versions.js";
import { numberText } from "../model/canonical.js";
import { sha256Canonical } from "../model/hash.js";
import { byCodeUnit } from "../model/order.js";
import { PARSE_WORK_REASON, parseBook } from "../model/yaml.js";

export const INSTRUMENTS_FILE = "instruments.yaml";

/** ADR-0006: a map of name to share summing to 1 within 1e-9, list order. */
export const shares = z
  .record(z.string(), z.number().min(0).max(1))
  .refine(
    (m) => Math.abs(Object.values(m).reduce((a, b) => a + b, 0) - 1) <= 1e-9,
  );

/**
 * An exposure map as this reader will see it once written (Security F1): the
 * writer stores the keys sorted by code unit, and the parse gives a plain object,
 * so integer-like keys come first. `shares` must hold on this form, not on the
 * input's own order.
 */
export const storedShares = (
  m: Record<string, number>,
): Record<string, number> =>
  Object.fromEntries(Object.entries(m).sort(([a], [b]) => byCodeUnit(a, b)));

/** One master entry (ADR-0006); the read and the writer's self-parse use it. */
export const instrumentEntry = z.strictObject({
  id: z.string().regex(/^[A-Z0-9][A-Z0-9._-]*$/),
  name: z.string().min(1),
  type: z.enum(["etf", "fund", "stock", "bond", "cash"]),
  currency: z.string().regex(/^[A-Z]{3}$/),
  // A missing sleeve is an unknown, not an error (ADR-0006, ADR-0009).
  sleeve: z.string().min(1).nullish(),
  isin: z.string().min(1).optional(),
  symbol: z.string().min(1).optional(),
  exchange: z.string().min(1).optional(),
  exposures: z
    .strictObject({
      sector: shares.optional(),
      country: shares.optional(),
      currency: shares.optional(),
    })
    .optional(),
});

export type InstrumentEntry = z.infer<typeof instrumentEntry>;

export interface Instrument {
  id: string;
  /** Absent when the instrument has no sleeve. */
  sleeve?: string;
}

export type InstrumentsResult =
  | { ok: true; instruments: Instrument[] }
  | { ok: false; errors: [VersionProblem] };

export type MasterResult =
  | { ok: true; entries: InstrumentEntry[]; sha256: string }
  | { ok: false; errors: [VersionProblem] };

const modified = (message: string): MasterResult => ({
  ok: false,
  errors: [fileModified(INSTRUMENTS_FILE, message)],
});

/**
 * The master's entries in file order, as plain values, with the sha256 of its
 * bytes; or exactly one FILE_* problem. The parsed document is not kept.
 */
export function readMaster(root: string): MasterResult {
  const read = readBookFile(root, INSTRUMENTS_FILE, VERSION_FILE_MAX_BYTES);
  if (!read.ok) {
    switch (read.reason) {
      case "missing":
        return {
          ok: false,
          errors: [
            {
              code: "FILE_MISSING",
              message: "the instrument master is missing",
              file: INSTRUMENTS_FILE,
              hint: HINT_MISSING,
            },
          ],
        };
      case "not-regular":
        return modified("the instrument master is not a regular file");
      case "too-large":
        return modified(
          `the instrument master is larger than ${VERSION_FILE_MAX_BYTES} bytes`,
        );
      default:
        return modified(
          `the instrument master cannot be read (${read.errno ?? "UNKNOWN"})`,
        );
    }
  }
  const text = decodeUtf8(read.bytes);
  if (text === null)
    return modified("the instrument master is not valid UTF-8");
  const parsed = parseBook(text);
  if (!parsed.ok) {
    // P4 (ADR-0006, ADR-0026 gf-arch50): over the parse-work budget.
    return modified(
      parsed.reason === PARSE_WORK_REASON
        ? "the instrument master needs more parse work than the limit allows"
        : "the instrument master is not valid YAML",
    );
  }
  const checked = z.array(instrumentEntry).safeParse(parsed.value);
  if (!checked.success) {
    return modified(
      "the instrument master does not fit the instruments schema",
    );
  }
  // Byte-for-byte compare (the id pattern is ASCII); the id is not echoed (NFR-14).
  const ids = new Set<string>();
  for (const entry of checked.data) {
    if (ids.has(entry.id)) {
      return modified(
        "the instrument master holds an instrument id more than once",
      );
    }
    ids.add(entry.id);
  }
  return { ok: true, entries: checked.data, sha256: read.sha256 };
}

/** The master's ids and sleeves in file order, or exactly one FILE_* problem. */
export function readInstruments(root: string): InstrumentsResult {
  const master = readMaster(root);
  if (!master.ok) return master;
  // Keep only what the checks need (NFR-15: the parsed master is released).
  return {
    ok: true,
    instruments: master.entries.map((i) =>
      i.sleeve === undefined || i.sleeve === null
        ? { id: i.id }
        : { id: i.id, sleeve: i.sleeve },
    ),
  };
}

/** An exposure map as `[name, share]` pairs, sorted by name with byCodeUnit. */
export type ExposurePairs = [string, number][];

/** A held instrument with its sleeve and its owner-confirmed exposure maps. */
export interface HeldInstrument extends Instrument {
  sector?: ExposurePairs;
  country?: ExposurePairs;
  currency?: ExposurePairs;
}

export type HeldInstrumentsResult =
  | { ok: true; instruments: HeldInstrument[]; instrumentsRef?: string }
  | { ok: false; errors: [VersionProblem] };

const pairsOf = (m: Record<string, number>): ExposurePairs =>
  Object.entries(m).sort(([a], [b]) => byCodeUnit(a, b));

/** An entry with each exposure share as its numberText string (ADR-0034 decision 1). */
function refEntry(e: InstrumentEntry): Record<string, unknown> {
  if (e.exposures === undefined) return e;
  const exposures: Record<string, Record<string, string>> = {};
  for (const [dim, m] of Object.entries(e.exposures)) {
    exposures[dim] = Object.fromEntries(
      Object.entries(m).map(([name, x]) => [name, numberText(x)]),
    );
  }
  return { ...e, exposures };
}

/**
 * The master entries whose id is in `held`, in file order, with their sleeve and
 * exposure maps (CAP-023, `compute`); or readMaster's one FILE_* problem. NFR-15:
 * the maps of instruments not held are dropped at read time, and the parsed
 * master is released on return. With `refIds` (CAP-030, `render`), the same read
 * also gives the `instruments=` ref (ADR-0010, ADR-0034 decision 1): the
 * canonical JSON hash of the entries whose id is in `refIds`, sorted by id.
 */
export function readHeldInstruments(
  root: string,
  held: ReadonlySet<string>,
  refIds?: ReadonlySet<string>,
): HeldInstrumentsResult {
  const master = readMaster(root);
  if (!master.ok) return master;
  // readMaster refuses a repeated id (CAP-128), so the id order is total.
  const instrumentsRef =
    refIds === undefined
      ? undefined
      : sha256Canonical(
          master.entries
            .filter((e) => refIds.has(e.id))
            .sort((a, b) => byCodeUnit(a.id, b.id))
            .map(refEntry),
        );
  const instruments: HeldInstrument[] = [];
  for (const i of master.entries) {
    if (!held.has(i.id)) continue;
    const h: HeldInstrument = { id: i.id };
    if (i.sleeve !== undefined && i.sleeve !== null) h.sleeve = i.sleeve;
    const x = i.exposures;
    if (x?.sector !== undefined) h.sector = pairsOf(x.sector);
    if (x?.country !== undefined) h.country = pairsOf(x.country);
    if (x?.currency !== undefined) h.currency = pairsOf(x.currency);
    instruments.push(h);
  }
  return instrumentsRef === undefined
    ? { ok: true, instruments }
    : { ok: true, instruments, instrumentsRef };
}
