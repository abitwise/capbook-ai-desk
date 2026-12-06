// `prices set <instrument|pair> <value> --date <d> --currency <c>` as a library
// function returning the CLI result (CAP-021; ADR-0026 and ADR-0011 gf-arch81).
// It adds one manual close or FX rate to `prices/<date>.yaml`; a recorded price
// is never changed. Group 5, the order the tests assert:
// 1. a close only: the master read; a fault is the only error. A pair never reads it;
// 2. a close: INSTRUMENT_UNKNOWN; a pair: the form, then quote equal to base;
// 3. the value: DECIMAL_INVALID, else VALUE_INVALID (the sign, on the string);
// 4. --currency: the master's currency (close) or the quote (pair). Skipped
//    after a step 2 fault. Faults at steps 2 to 4 are listed together;
// 5. the prices file read; a fault is the only error;
// 6. the same key recorded: byte-equal is NO_CHANGE, otherwise PRICE_CONFLICT;
// 7. the build, then the write check (W1): bytes, then parse work.
// Messages are fixed text; no argv or book text, except the recorded value of a
// conflict, which passed the reader's decimal check (NFR-14).
import { VERSION_FILE_MAX_BYTES } from "../book/read.js";
import {
  applyChangesOrUnchanged,
  NO_CHANGE,
  type WriteContext,
} from "../book/writer.js";
import type { ErrorCode } from "../codes.js";
import { readMaster } from "../instruments/master.js";
import { isIsoDate } from "../model/date.js";
import { isDecimalString } from "../model/num.js";
import { PARSE_WORK_MAX, parseWork } from "../model/yaml.js";
import {
  fail,
  succeed,
  type CliResult,
  type Errors,
  type Problem,
} from "../result.js";
import {
  buildPricesFile,
  isPositiveDecimal,
  pricesFile,
  readPricesFile,
  type Close,
  type Rate,
} from "./file.js";

const COMMAND = "prices set";
const PAIR = /^[A-Z]{3}\/[A-Z]{3}$/;
// The CSV reader's decimal comma (src/core/positions/rows.ts, CAP-017's file).
const DECIMAL_COMMA = /^-?[0-9]+,[0-9]+$/;

const TOO_LARGE_HINT = `a prices file holds every close and rate for one date; the limit is ${VERSION_FILE_MAX_BYTES} bytes (16 MiB)`;
const CONFLICT_HINT =
  "prices set adds prices; a recorded price is not changed in this version";

/** The command's arguments: `subject` is the instrument id or the pair as given. */
export interface PriceInput {
  subject: string;
  value: string;
  date: string;
  currency: string;
}

export interface Limits {
  /** The read bound and write check 1: VERSION_FILE_MAX_BYTES, smaller in tests. */
  maxBytes: number;
  /** Write check 2: PARSE_WORK_MAX, smaller in tests. */
  parseWorkBudget: number;
}

export type Plan =
  | { kind: "refused"; errors: Errors }
  | { kind: "unchanged" }
  | { kind: "write"; file: string; bytes: Uint8Array };

const refused = (errors: Errors): Plan => ({ kind: "refused", errors });

/** VERSION_TOO_LARGE: one error, no file, line, field or data (ADR-0026 gf-arch81 E1). */
const tooLarge = (message: string): Plan =>
  refused([{ code: "VERSION_TOO_LARGE", message, hint: TOO_LARGE_HINT }]);

/**
 * Step 1: the master currency of `id`, undefined when the master has no such
 * entry; or the read fault. Only the currency is kept, so the parsed master is
 * released before the prices file is read (NFR-15).
 */
function masterCurrency(
  root: string,
  id: string,
): { currency: string | undefined } | Plan {
  const master = readMaster(root);
  if (!master.ok) return refused(master.errors);
  return { currency: master.entries.find((e) => e.id === id)?.currency };
}

/** Step 3: the value's fault, the pattern before the sign (ADR-0026 gf-arch13). */
function valueFault(value: string): Problem<ErrorCode> | undefined {
  if (!isDecimalString(value)) {
    return DECIMAL_COMMA.test(value)
      ? {
          code: "DECIMAL_INVALID",
          message: "decimal comma found",
          field: "value",
          hint: "use '.' as the decimal point",
        }
      : {
          code: "DECIMAL_INVALID",
          message: "not a decimal number",
          field: "value",
        };
  }
  return isPositiveDecimal(value)
    ? undefined
    : {
        code: "VALUE_INVALID",
        message: "value must be greater than 0",
        field: "value",
      };
}

/**
 * Group 5 of `prices set`, steps 1 to 7, on a book that passed the writer's
 * scan and config check. Exported for the read-fault rows of criterion 11.
 */
export function planPrice(
  root: string,
  input: PriceInput,
  limits: Limits,
): Plan {
  const { subject, value, date, currency } = input;
  // The CLI checks --date from argv; a core caller must not build another path.
  if (!isIsoDate(date)) {
    throw new TypeError("planPrice: the date is not YYYY-MM-DD");
  }
  const pair = subject.includes("/");
  const [base = "", quote = ""] = pair ? subject.split("/") : [];
  const errors: Problem<ErrorCode>[] = [];
  // The currency the value must be in; undefined after a step 2 fault.
  let expected: string | undefined;
  if (pair) {
    if (!PAIR.test(subject)) {
      errors.push({
        code: "VALUE_INVALID",
        message:
          "the pair must be BASE/QUOTE in capital letters, for example USD/EUR",
        field: "pair",
      });
    } else if (base === quote) {
      errors.push({
        code: "VALUE_INVALID",
        message: "the pair's quote must differ from its base",
        field: "pair",
      });
    } else {
      expected = quote;
    }
  } else {
    const master = masterCurrency(root, subject);
    if ("kind" in master) return master;
    expected = master.currency;
    if (expected === undefined) {
      errors.push({
        code: "INSTRUMENT_UNKNOWN",
        message: "the instrument is not in instruments.yaml",
        field: "instrument",
        hint: "add the instrument to instruments.yaml with capdesk instruments set, or correct the id",
      });
    }
  }
  const fault = valueFault(value);
  if (fault !== undefined) errors.push(fault);
  if (expected !== undefined && currency !== expected) {
    errors.push(
      pair
        ? {
            code: "CURRENCY_MISMATCH",
            message: "--currency is not the pair's quote currency",
            field: "currency",
            hint: "pass the quote currency; a rate BASE/QUOTE is in QUOTE",
          }
        : {
            code: "CURRENCY_MISMATCH",
            message:
              "--currency is not the instrument's currency in the master",
            field: "currency",
            hint: "pass the currency of the instrument's master entry",
          },
    );
  }
  const [first, ...rest] = errors;
  if (first !== undefined) return refused([first, ...rest]);

  const read = readPricesFile(root, date, limits.maxBytes);
  if (!read.ok) return refused(read.errors);
  const { closes, fx } = read.prices;
  const file = pricesFile(date);
  const conflict = (what: string, recorded: string): Plan =>
    refused([
      {
        code: "PRICE_CONFLICT",
        message: `a ${what} is already recorded for this ${what === "close" ? "instrument" : "pair"} on this date: ${recorded}`,
        file,
        field: "value",
        hint: CONFLICT_HINT,
      },
    ]);
  let next: { closes: Close[]; fx: Rate[] };
  if (pair) {
    const old = fx.find((r) => r.base === base && r.quote === quote);
    if (old !== undefined) {
      return old.rate === value && old.source === "manual"
        ? { kind: "unchanged" }
        : conflict("rate", old.rate);
    }
    next = {
      closes,
      fx: [...fx, { base, quote, rate: value, source: "manual" }],
    };
  } else {
    const old = closes.find((c) => c.instrument === subject);
    if (old !== undefined) {
      return old.close === value &&
        old.currency === currency &&
        old.source === "manual"
        ? { kind: "unchanged" }
        : conflict("close", old.close);
    }
    next = {
      closes: [
        ...closes,
        { instrument: subject, close: value, currency, source: "manual" },
      ],
      fx,
    };
  }
  // W1 (ADR-0026 gf-arch81 E1): never write a file this command's read refuses.
  const text = buildPricesFile(next);
  const bytes = new TextEncoder().encode(text);
  if (bytes.length > limits.maxBytes) {
    return tooLarge(
      `the new prices file would be larger than ${VERSION_FILE_MAX_BYTES} bytes`,
    );
  }
  if (parseWork(text, limits.parseWorkBudget) > limits.parseWorkBudget) {
    return tooLarge(
      "the new prices file would need more parse work than the read limit allows",
    );
  }
  return { kind: "write", file, bytes };
}

/**
 * `prices set`: not gated and no dry run. One ledger entry and one commit on a
 * write; NO_CHANGE writes nothing (ADR-0026 gf-arch22 item 4).
 */
export function setPrice(
  root: string,
  asOf: string,
  ctx: Omit<WriteContext, "approval">,
  input: PriceInput,
  /** For tests only (Limits). */
  opts: Partial<Limits> = {},
): CliResult {
  const limits: Limits = {
    maxBytes: opts.maxBytes ?? VERSION_FILE_MAX_BYTES,
    parseWorkBudget: opts.parseWorkBudget ?? PARSE_WORK_MAX,
  };
  const result = applyChangesOrUnchanged(root, ctx, () => {
    const plan = planPrice(root, input, limits);
    if (plan.kind === "refused") return { errors: plan.errors };
    // A fresh object per result: the exported NO_CHANGE stays untouched.
    if (plan.kind === "unchanged") return { unchanged: { ...NO_CHANGE } };
    return new Map([[plan.file, plan.bytes]]);
  });
  if (!result.ok) {
    return { ...fail(COMMAND, asOf, result.errors), warnings: result.warnings };
  }
  return succeed(
    COMMAND,
    asOf,
    { seq: result.entry?.seq ?? null, file: pricesFile(input.date) },
    result.warnings,
  );
}
