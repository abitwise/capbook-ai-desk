// `ledger adopt`'s prices class (CAP-086; ADR-0011 gf-arch52 B1 and Q2,
// gf-arch53, gf-arch81, cap-086-arch2). A `prices/<YYYY-MM-DD>.yaml` path is
// adoptable when `prices set` could have written each of its entries and every
// recorded entry is kept byte for byte. The stages run in order and the first
// fault is the path's one error: 1 the filename date (adopt.ts, before any
// read); 2 one bounded book read; 3 fatal UTF-8 and parseBook; 4 the shape, in
// the S3 order; 5 the master, only for a file with a close; 6 the recorded
// entries (FILE_MODIFIED only): HEAD's blob with the ledgered hash, else fail
// closed; 7 additions only. Every message and hint is fixed ASCII; the only
// file text that can appear is a cut unknown key in `field` (NFR-14).
import type { ErrorCode } from "../codes.js";
import { INSTRUMENTS_FILE, readMaster } from "../instruments/master.js";
import { isIsoDate } from "../model/date.js";
import { PARSE_WORK_REASON, parseBook } from "../model/yaml.js";
import { cutKey } from "../policy/schema.js";
import { CURRENCY, INSTRUMENT_ID, isPositiveDecimal } from "../prices/file.js";
import type { Problem } from "../result.js";
import { headBlobWithin } from "./git.js";
import { bareSha256 } from "./ledger.js";
import { readBookFile } from "./read.js";
import { decodeUtf8 } from "./versions.js";
import type { Finding } from "./scan.js";

/** The prices class rows and texts (ADR-0011 gf-arch52 and gf-arch53 "Text"). */
export const PRICES_ROWS = {
  notRegular: {
    message: "this file is not a regular file that can be read",
    hint: "restore it from git, or move it out of the book, then run the command again",
  },
  /** Its text names the bound the check was given. */
  tooLarge: (n: number) => ({
    message: `this file is larger than ${String(n)} bytes`,
    hint: `the limit is ${String(n)} bytes; restore it from git, or move it out of the book`,
  }),
  notRecorded: {
    message:
      "the recorded version of this prices file is not in git HEAD, so the edit cannot be checked",
    hint: "undo the hand edit, then add new prices with capdesk prices set",
  },
  conflict: {
    message: "an existing price in this file was changed or removed",
    hint: "restore the file from git; add new prices with capdesk prices set",
  },
  /** The hint of every class fault at stages 3 to 5. */
  faultHint:
    "correct the file, or restore it from git and add prices with capdesk prices set; then run the command again",
} as const;

const PREFIX = "prices/";
const SUFFIX = ".yaml";

/** Stage 1: the date in a prices class path is a real calendar date (the `prices set --date` parser). */
export function isPricesDate(p: string): boolean {
  return isIsoDate(p.slice(PREFIX.length, -SUFFIX.length));
}

interface Close {
  instrument: string;
  close: string;
  currency: string;
  source: string;
}

interface Rate {
  base: string;
  quote: string;
  rate: string;
  source: string;
}

/** A class fault before `file` and the hint are added. */
interface Fault {
  code: ErrorCode;
  message: string;
  line?: number;
  field?: string;
}

type Parsed =
  { ok: true; closes: Close[]; fx: Rate[] } | { ok: false; fault: Fault };

const CLOSE_KEYS = ["instrument", "close", "currency", "source"] as const;
const RATE_KEYS = ["base", "quote", "rate", "source"] as const;
const ROOT_KEYS = ["closes", "fx"] as const;

const MSG = {
  utf8: "the prices file is not valid UTF-8",
  work: "the prices file needs more parse work than the limit allows",
  yaml: "the prices file is not valid YAML",
  root: "the prices file is not a YAML map",
  missing: "a required value is missing or empty",
  list: "the value must be a list",
  map: "the value must be a map",
  string: "the value must be a string",
  id: "the value must be an instrument id: a capital or a digit, then capitals, digits, '.', '_' or '-'",
  decimal: "the value must be a decimal string greater than 0, in quotes",
  currency: "the value must be an ISO 4217 code, three capitals",
  sameQuote: "the quote must differ from the base",
  manual: "the value must be manual",
  repeatClose: "the instrument already has a close earlier in this file",
  repeatRate: "the pair already has a rate earlier in this file",
  unknownInstrument: "the instrument is not in instruments.yaml",
  mismatch: "the currency is not the instrument's currency in the master",
} as const;

const invalid = (field: string | undefined, message: string): Fault =>
  field === undefined
    ? { code: "VALUE_INVALID", message }
    : { code: "VALUE_INVALID", message, field };

function isMap(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

const absent = (m: Record<string, unknown>, key: string) =>
  !Object.hasOwn(m, key) || m[key] === null || m[key] === "";

/** The first unknown key of `m` in input order, as a fault at `at`. */
function unknownKey(
  m: Record<string, unknown>,
  allowed: readonly string[],
  at: string,
): Fault | undefined {
  const key = Object.keys(m).find((k) => !allowed.includes(k));
  if (key === undefined) return undefined;
  const shown = cutKey(key);
  return invalid(
    at === "" ? shown.text : `${at}.${shown.text}`,
    `unknown key${shown.cut ? " (key cut to 64 code points)" : ""}; allowed keys: ${allowed.join(", ")}`,
  );
}

/** One string value checked by `ok`; a missing one is VALUE_MISSING. */
function value(
  m: Record<string, unknown>,
  key: string,
  at: string,
  ok: (s: string) => boolean,
  message: string,
): Fault | undefined {
  const field = `${at}.${key}`;
  if (absent(m, key)) {
    return { code: "VALUE_MISSING", message: MSG.missing, field };
  }
  const v = m[key];
  return typeof v === "string" && ok(v) ? undefined : invalid(field, message);
}

function checkClose(
  v: unknown,
  at: string,
  seen: ReadonlySet<string>,
): Fault | Close {
  if (!isMap(v)) return invalid(at, MSG.map);
  const field = `${at}.instrument`;
  if (absent(v, "instrument")) {
    return { code: "VALUE_MISSING", message: MSG.missing, field };
  }
  const id = v.instrument;
  if (typeof id !== "string") return invalid(field, MSG.string);
  if (!INSTRUMENT_ID.test(id)) return invalid(field, MSG.id);
  if (seen.has(id)) return invalid(field, MSG.repeatClose);
  return (
    value(v, "close", at, isPositiveDecimal, MSG.decimal) ??
    value(v, "currency", at, (s) => CURRENCY.test(s), MSG.currency) ??
    value(v, "source", at, (s) => s === "manual", MSG.manual) ??
    unknownKey(v, CLOSE_KEYS, at) ?? {
      instrument: id,
      close: v.close as string,
      currency: v.currency as string,
      source: v.source as string,
    }
  );
}

const isCurrency = (v: unknown): v is string =>
  typeof v === "string" && CURRENCY.test(v);

function checkRate(
  v: unknown,
  at: string,
  seen: ReadonlySet<string>,
): Fault | Rate {
  if (!isMap(v)) return invalid(at, MSG.map);
  // The repeated pair is at `fx[i]`, so it comes before the paths it prefixes.
  const { base, quote } = v;
  if (
    isCurrency(base) &&
    isCurrency(quote) &&
    base !== quote &&
    seen.has(`${base}/${quote}`)
  ) {
    return invalid(at, MSG.repeatRate);
  }
  return (
    value(v, "base", at, (s) => CURRENCY.test(s), MSG.currency) ??
    value(v, "quote", at, (s) => CURRENCY.test(s), MSG.currency) ??
    (quote === base ? invalid(`${at}.quote`, MSG.sameQuote) : undefined) ??
    value(v, "rate", at, isPositiveDecimal, MSG.decimal) ??
    value(v, "source", at, (s) => s === "manual", MSG.manual) ??
    unknownKey(v, RATE_KEYS, at) ?? {
      base: base as string,
      quote: quote as string,
      rate: v.rate as string,
      source: v.source as string,
    }
  );
}

/** Stage 4: the S3 walk (P-5 order); the first fault ends it. */
function checkShape(doc: unknown): Parsed {
  if (!isMap(doc)) return { ok: false, fault: invalid(undefined, MSG.root) };
  for (const key of ROOT_KEYS) {
    if (absent(doc, key)) {
      return {
        ok: false,
        fault: { code: "VALUE_MISSING", message: MSG.missing, field: key },
      };
    }
    if (!Array.isArray(doc[key])) {
      return { ok: false, fault: invalid(key, MSG.list) };
    }
  }
  const closes: Close[] = [];
  const ids = new Set<string>();
  for (const [i, v] of (doc.closes as unknown[]).entries()) {
    const got = checkClose(v, `closes[${String(i)}]`, ids);
    if ("code" in got) return { ok: false, fault: got };
    ids.add(got.instrument);
    closes.push(got);
  }
  const fx: Rate[] = [];
  const pairs = new Set<string>();
  for (const [i, v] of (doc.fx as unknown[]).entries()) {
    const got = checkRate(v, `fx[${String(i)}]`, pairs);
    if ("code" in got) return { ok: false, fault: got };
    pairs.add(`${got.base}/${got.quote}`);
    fx.push(got);
  }
  const unknown = unknownKey(doc, ROOT_KEYS, "");
  return unknown === undefined
    ? { ok: true, closes, fx }
    : { ok: false, fault: unknown };
}

/** Stages 3 and 4 on bytes from disk or from HEAD's blob. */
function parsePrices(bytes: Uint8Array): Parsed {
  const text = decodeUtf8(bytes);
  if (text === null) {
    return { ok: false, fault: { code: "YAML_MALFORMED", message: MSG.utf8 } };
  }
  const parsed = parseBook(text);
  if (!parsed.ok) {
    const message = parsed.reason === PARSE_WORK_REASON ? MSG.work : MSG.yaml;
    return {
      ok: false,
      fault:
        parsed.line === undefined
          ? { code: "YAML_MALFORMED", message }
          : { code: "YAML_MALFORMED", message, line: parsed.line },
    };
  }
  return checkShape(parsed.value);
}

/** The master as stage 5 needs it: id to currency, or the one master fault. */
export type MasterLookup =
  | { ok: true; currencies: ReadonlyMap<string, string> }
  | { ok: false; error: Problem<ErrorCode> };

/**
 * Stage 5's master, looked up at most once per command, on the first call
 * (ADR-0011 cap-086-arch2, D-086-1 option A): a pending FILE_MODIFIED or
 * FILE_MISSING finding at instruments.yaml is the master fault and the master
 * is not read; otherwise readMaster, keeping only id to currency (NFR-15).
 */
export function masterLookup(
  root: string,
  findings: readonly Finding[],
): () => MasterLookup {
  let got: MasterLookup | undefined;
  return () => {
    got ??= lookUp(root, findings);
    return got;
  };
}

function lookUp(root: string, findings: readonly Finding[]): MasterLookup {
  const pending = findings.find(
    (f) =>
      f.file === INSTRUMENTS_FILE &&
      (f.code === "FILE_MODIFIED" || f.code === "FILE_MISSING"),
  );
  if (pending !== undefined) {
    // As doctor gives it, without the internal fields (no stripFinding import:
    // scan.ts imports adopt.ts, which imports this file).
    const { code, message, file, hint } = pending;
    return { ok: false, error: { code, message, file, hint } };
  }
  const master = readMaster(root);
  if (!master.ok) return { ok: false, error: master.errors[0] };
  return {
    ok: true,
    currencies: new Map(master.entries.map((e) => [e.id, e.currency])),
  };
}

/** What the prices class check needs from the command. */
export interface PricesContext {
  root: string;
  /** The read bound for the file on disk and for HEAD's blob. */
  maxBytes: number;
  /** Each ledgered path's bare-hex sha256. */
  recorded: ReadonlyMap<string, string>;
  master: () => MasterLookup;
}

export type PricesCheck =
  | { ok: true; bytes: Uint8Array }
  | { ok: false; error: Problem<ErrorCode> }
  | { ok: false; master: Problem<ErrorCode> };

const row = (
  file: string,
  r: { message: string; hint: string },
  code: ErrorCode = "NOT_ADOPTABLE",
): PricesCheck => ({
  ok: false,
  error: { code, message: r.message, file, hint: r.hint },
});

const fault = (file: string, f: Fault): PricesCheck => ({
  ok: false,
  error: {
    code: f.code,
    message: f.message,
    file,
    ...(f.line === undefined ? {} : { line: f.line }),
    ...(f.field === undefined ? {} : { field: f.field }),
    hint: PRICES_ROWS.faultHint,
  },
});

/** The recorded entries of `p`: HEAD's blob with the ledgered hash, passing stages 3 and 4 (P-2). */
function recordedEntries(
  p: string,
  ctx: PricesContext,
): Extract<Parsed, { ok: true }> | undefined {
  const want = ctx.recorded.get(p);
  if (want === undefined) return undefined;
  const blob = headBlobWithin(ctx.root, p, ctx.maxBytes);
  if (blob.state !== "blob" || bareSha256(blob.bytes) !== want) {
    return undefined;
  }
  const parsed = parsePrices(blob.bytes);
  return parsed.ok ? parsed : undefined;
}

/** Stage 7: every recorded entry is kept, each field byte-equal. */
function keepsRecorded(
  disk: Extract<Parsed, { ok: true }>,
  was: Extract<Parsed, { ok: true }>,
): boolean {
  const closes = new Map(disk.closes.map((c) => [c.instrument, c]));
  const rates = new Map(disk.fx.map((r) => [`${r.base}/${r.quote}`, r]));
  return (
    was.closes.every((c) => {
      const now = closes.get(c.instrument);
      return (
        now !== undefined &&
        now.close === c.close &&
        now.currency === c.currency &&
        now.source === c.source
      );
    }) &&
    was.fx.every((r) => {
      const now = rates.get(`${r.base}/${r.quote}`);
      return (
        now !== undefined && now.rate === r.rate && now.source === r.source
      );
    })
  );
}

/**
 * Stages 2 to 7 for a prices class path whose date passed stage 1. `modified`
 * is true for a FILE_MODIFIED path (stage 6 runs); a new file is all additions.
 * The bytes accepted are the bytes stage 2 read.
 */
export function checkPricesPath(
  p: string,
  modified: boolean,
  ctx: PricesContext,
): PricesCheck {
  // 2. One bounded, no-follow book read.
  const read = readBookFile(ctx.root, p, ctx.maxBytes);
  if (!read.ok) {
    if (read.reason === "too-large") {
      return row(p, PRICES_ROWS.tooLarge(ctx.maxBytes));
    }
    const errno = read.errno === undefined ? "" : ` (${read.errno})`;
    return row(p, {
      message: `${PRICES_ROWS.notRegular.message}${errno}`,
      hint: PRICES_ROWS.notRegular.hint,
    });
  }
  // 3 and 4. Decode, parse, shape.
  const disk = parsePrices(read.bytes);
  if (!disk.ok) return fault(p, disk.fault);
  // 5. The master, only when the file holds a close (a rate never reads it).
  if (disk.closes.length > 0) {
    const master = ctx.master();
    if (!master.ok) return { ok: false, master: master.error };
    for (const [i, c] of disk.closes.entries()) {
      const want = master.currencies.get(c.instrument);
      const at = `closes[${String(i)}]`;
      if (want === undefined) {
        return fault(p, {
          code: "INSTRUMENT_UNKNOWN",
          message: MSG.unknownInstrument,
          field: `${at}.instrument`,
        });
      }
      if (want !== c.currency) {
        return fault(p, {
          code: "CURRENCY_MISMATCH",
          message: MSG.mismatch,
          field: `${at}.currency`,
        });
      }
    }
  }
  if (modified) {
    // 6. The recorded entries, or fail closed: never PRICE_CONFLICT here.
    const was = recordedEntries(p, ctx);
    if (was === undefined) return row(p, PRICES_ROWS.notRecorded);
    // 7. Additions only.
    if (!keepsRecorded(disk, was))
      return row(p, PRICES_ROWS.conflict, "PRICE_CONFLICT");
  }
  return { ok: true, bytes: read.bytes };
}
