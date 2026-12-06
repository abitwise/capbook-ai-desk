// The prices file `prices/<date>.yaml` (CAP-021; ADR-0006 and ADR-0011 gf-arch81):
// its schema, its read and its sorted build. `prices set` writes it; CAP-022 and
// later readers reuse the read. The read goes through the book read with the
// bound as a parameter, never through a link, then fatal UTF-8, parseBook (P4),
// then the schema. A missing file is a new date, not a fault. Any other fault is
// exactly one FILE_MODIFIED naming the file, with no field or line, and one of
// the seven fixed messages of the ADR-0011 gf-arch81 reading table.
import { z } from "zod";
import {
  listDir,
  readBookFile,
  readListedFile,
  type ReadBookFileResult,
  VERSION_FILE_MAX_BYTES,
} from "../book/read.js";
import {
  decodeUtf8,
  fileModified,
  type VersionProblem,
} from "../book/versions.js";
import { isIsoDate } from "../model/date.js";
import { isDecimalString } from "../model/num.js";
import { byCodeUnit } from "../model/order.js";
import { PARSE_WORK_REASON, parseBook, stringifyBook } from "../model/yaml.js";
import type { SelectedClose, SelectedRate } from "./selection.js";

/** The master id pattern (ADR-0006): it holds no `/`, so a pair never reads as an id. */
export const INSTRUMENT_ID = /^[A-Z0-9][A-Z0-9._-]*$/;
export const CURRENCY = /^[A-Z]{3}$/;
const ZERO = /^-?0(\.0+)?$/;

/** A decimal string greater than 0, decided on the string (ADR-0026 gf-arch13). */
export const isPositiveDecimal = (s: string): boolean =>
  isDecimalString(s) && !s.startsWith("-") && !ZERO.test(s);

const currency = z.string().regex(CURRENCY);
const positive = z.string().refine(isPositiveDecimal);

const close = z.strictObject({
  instrument: z.string().regex(INSTRUMENT_ID),
  close: positive,
  currency,
  source: z.literal("manual"),
});

const rate = z
  .strictObject({
    base: currency,
    quote: currency,
    rate: positive,
    source: z.literal("manual"),
  })
  .refine((r) => r.base !== r.quote);

const unique = (keys: string[]) => new Set(keys).size === keys.length;

/** Order is not checked and the master is not read (ADR-0011 gf-arch81). */
const prices = z
  .strictObject({ closes: z.array(close), fx: z.array(rate) })
  .refine(
    (p) =>
      unique(p.closes.map((c) => c.instrument)) &&
      unique(p.fx.map((r) => `${r.base}/${r.quote}`)),
  );

export type Close = z.infer<typeof close>;
export type Rate = z.infer<typeof rate>;
export type Prices = z.infer<typeof prices>;

/** The book-relative path of one date's prices file. */
export const pricesFile = (date: string) => `prices/${date}.yaml`;

export type PricesResult =
  { ok: true; prices: Prices } | { ok: false; errors: [VersionProblem] };

/**
 * One date's closes and rates, or exactly one FILE_MODIFIED. `maxBytes` is the
 * read bound: VERSION_FILE_MAX_BYTES in production, smaller in tests. The parsed
 * document is not kept.
 */
export function readPricesFile(
  root: string,
  date: string,
  maxBytes: number,
): PricesResult {
  return pricesFrom(
    date,
    readBookFile(root, pricesFile(date), maxBytes),
    maxBytes,
  );
}

/** The reading table of ADR-0011 gf-arch81 on one read result. */
function pricesFrom(
  date: string,
  read: ReadBookFileResult,
  maxBytes: number,
): PricesResult {
  const file = pricesFile(date);
  const modified = (message: string): PricesResult => ({
    ok: false,
    errors: [fileModified(file, message)],
  });
  if (!read.ok) {
    switch (read.reason) {
      case "missing":
        return { ok: true, prices: { closes: [], fx: [] } };
      case "not-regular":
        return modified("the prices file is not a regular file");
      case "too-large":
        // Never decoded or parsed.
        return modified(`the prices file is larger than ${maxBytes} bytes`);
      default:
        return modified(
          `the prices file cannot be read (${read.errno ?? "UNKNOWN"})`,
        );
    }
  }
  const text = decodeUtf8(read.bytes);
  if (text === null) return modified("the prices file is not valid UTF-8");
  const parsed = parseBook(text);
  if (!parsed.ok) {
    return modified(
      parsed.reason === PARSE_WORK_REASON
        ? "the prices file needs more parse work than the limit allows"
        : "the prices file is not valid YAML",
    );
  }
  const checked = prices.safeParse(parsed.value);
  if (!checked.success) {
    return modified("the prices file does not fit the prices schema");
  }
  return { ok: true, prices: checked.data };
}

/**
 * The file text (ADR-0006 gf-arch81): `closes` then `fx`, both always present;
 * keys in schema order; `closes` by instrument, `fx` by base then quote, by code
 * unit. Values are kept as given.
 */
export function buildPricesFile(p: Prices): string {
  return stringifyBook({
    closes: p.closes
      .map((c) => ({
        instrument: c.instrument,
        close: c.close,
        currency: c.currency,
        source: c.source,
      }))
      .sort((a, b) => byCodeUnit(a.instrument, b.instrument)),
    fx: p.fx
      .map((r) => ({
        base: r.base,
        quote: r.quote,
        rate: r.rate,
        source: r.source,
      }))
      .sort(
        (a, b) => byCodeUnit(a.base, b.base) || byCodeUnit(a.quote, b.quote),
      ),
  });
}

// CAP-022 (ADR-0017 decision 14): the files compute reads, and the fold that keeps
// only what valuation can use, so memory does not grow with the number of dates.

const DATED = /^([0-9]{4}-[0-9]{2}-[0-9]{2})\.yaml$/;

export type PriceDatesResult =
  { ok: true; dates: string[] } | { ok: false; errors: [VersionProblem] };

/**
 * The dates of `prices/<real date>.yaml` entries on or before `asOf`, ascending,
 * from one listing; a link is never followed. A missing, linked or non-directory
 * `prices/` holds no prices. One that cannot be listed is one FILE_MODIFIED.
 * Other names are not read (the out-of-band scan reports them).
 */
export function listPriceDates(root: string, asOf: string): PriceDatesResult {
  const listed = listDir(root, "prices");
  if (!listed.ok) {
    return listed.reason === "unreadable"
      ? {
          ok: false,
          errors: [
            fileModified(
              "prices",
              `the directory cannot be listed (${listed.errno ?? "UNKNOWN"})`,
            ),
          ],
        }
      : { ok: true, dates: [] };
  }
  const dates = listed.entries.flatMap((e) => {
    const date = DATED.exec(e.name)?.[1];
    return date !== undefined && isIsoDate(date) && date <= asOf ? [date] : [];
  });
  return { ok: true, dates };
}

export type LatestPricesResult =
  | {
      ok: true;
      /** The latest close per held instrument. */
      closes: Map<string, SelectedClose>;
      /** The latest rate X/base per currency X. */
      rates: Map<string, SelectedRate>;
    }
  | { ok: false; errors: [VersionProblem] };

/**
 * Reads each date's file in the given (ascending) order; the first fault is the
 * only error. Each file is opened by its name from the one listing
 * (readListedFile, ADR-0006 gf-arch41) and read through the CAP-021 reading
 * table. Each parse is folded and dropped before the next read.
 */
export function readLatestPrices(
  root: string,
  dates: readonly string[],
  held: ReadonlySet<string>,
  base: string,
): LatestPricesResult {
  const closes = new Map<string, SelectedClose>();
  const rates = new Map<string, SelectedRate>();
  for (const date of dates) {
    const read = pricesFrom(
      date,
      readListedFile(root, "prices", `${date}.yaml`, VERSION_FILE_MAX_BYTES),
      VERSION_FILE_MAX_BYTES,
    );
    if (!read.ok) return read;
    for (const c of read.prices.closes) {
      if (held.has(c.instrument)) closes.set(c.instrument, { ...c, date });
    }
    for (const r of read.prices.fx) {
      if (r.quote === base) rates.set(r.base, { ...r, date });
    }
  }
  return { ok: true, closes, rates };
}
