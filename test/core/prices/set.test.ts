// CAP-021 T4: `prices set` in the core (ADR-0026 and ADR-0011 gf-arch81): the
// group 5 step order, the identical re-set (criterion 9), the conflict on a
// stored string (criterion 10), the read-fault rows of the existing file
// (criterion 11, on planPrice: the step the writer runs after its scan), the
// write check with a small bound and budget (criterion 12) and an addition that
// keeps every other entry. Synthetic ids and values only.
import { chmodSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { readLedger } from "../../../src/core/book/ledger.js";
import { VERSION_FILE_MAX_BYTES } from "../../../src/core/book/read.js";
import {
  PARSE_WORK_MAX,
  parseWork,
  stringifyBook,
} from "../../../src/core/model/yaml.js";
import { buildPricesFile } from "../../../src/core/prices/file.js";
import {
  planPrice,
  setPrice,
  type PriceInput,
} from "../../../src/core/prices/set.js";
import {
  HOST,
  makeBook,
  NOW,
  recordHandEdit,
  snapshot,
} from "../../helpers/book.js";
import { minimal, setList } from "../../helpers/instruments.js";
import { mostEntriesWithin } from "../../helpers/policy.js";

const AS_OF = "2026-11-28";
const DATE = "2026-11-27";
const FILE = "prices/2026-11-27.yaml";
const MODIFIED_HINT =
  "restore the file from git; positions/*, policy/* and state.yaml cannot be adopted";
const TOO_LARGE_HINT =
  "a prices file holds every close and rate for one date; the limit is 16777216 bytes (16 MiB)";
const LIMITS = {
  maxBytes: VERSION_FILE_MAX_BYTES,
  parseWorkBudget: PARSE_WORK_MAX,
};

const ctx = {
  command: "prices set",
  profile: "interactive" as const,
  run: null,
  now: NOW,
  pid: process.pid,
  host: HOST,
};

const input = (
  subject: string,
  value: string,
  currency = "EUR",
): PriceInput => ({ subject, value, date: DATE, currency });

const set = (
  root: string,
  subject: string,
  value: string,
  currency = "EUR",
  opts: { maxBytes?: number; parseWorkBudget?: number } = {},
) => setPrice(root, AS_OF, ctx, input(subject, value, currency), opts);

/** A book whose master holds ETF-WORLD in EUR (and B-ETF in USD). */
function book(): string {
  const root = makeBook();
  const r = setList(root, [
    minimal("ETF-WORLD"),
    { ...minimal("B-ETF"), currency: "USD" },
  ]);
  if (!r.ok) throw new Error(JSON.stringify(r.errors));
  return root;
}

/** The NFR-10 compare: file hashes, HEAD, the commit count and the ledger count. */
const state = (root: string) => ({
  ...snapshot(root),
  ledger: readLedger(root).length,
});

const prices = (root: string) => readFileSync(path.join(root, FILE), "utf8");
const codes = (r: { errors: { code: string; field?: string }[] }) =>
  r.errors.map((e) => `${e.code} ${e.field ?? ""}`);

describe("group 5 order", () => {
  it("an unknown instrument and a value of 0 give 2 errors in step order; the currency check is skipped", () => {
    const root = book();
    const before = state(root);
    const r = set(root, "NOPE", "0", "USD");
    expect(r.ok).toBe(false);
    expect(r.errors).toEqual([
      {
        code: "INSTRUMENT_UNKNOWN",
        message: "the instrument is not in instruments.yaml",
        field: "instrument",
        hint: "add the instrument to instruments.yaml with capdesk instruments set, or correct the id",
      },
      {
        code: "VALUE_INVALID",
        message: "value must be greater than 0",
        field: "value",
      },
    ]);
    expect(state(root)).toEqual(before);
  });

  it("a malformed pair, a bad value and any currency: the pair and the value, no currency", () => {
    const root = book();
    expect(codes(set(root, "usd/eur", "abc", "GBP"))).toEqual([
      "VALUE_INVALID pair",
      "DECIMAL_INVALID value",
    ]);
  });

  it("a known instrument, a bad value and the wrong currency: value then currency", () => {
    const root = book();
    expect(codes(set(root, "ETF-WORLD", "-1", "USD"))).toEqual([
      "VALUE_INVALID value",
      "CURRENCY_MISMATCH currency",
    ]);
  });

  it("a pair never reads the master: a master that fails its schema still lets a pair be written", () => {
    const root = makeBook();
    writeFileSync(path.join(root, "instruments.yaml"), "- not: an entry\n");
    recordHandEdit(root, "instruments.yaml");
    const r = set(root, "USD/EUR", "0.92");
    expect(r.errors).toEqual([]);
    expect(r.ok).toBe(true);
    // A close does read it, and the fault is the only error.
    expect(set(root, "ETF-WORLD", "0", "x").errors).toEqual([
      {
        code: "FILE_MODIFIED",
        message: "the instrument master does not fit the instruments schema",
        file: "instruments.yaml",
        hint: MODIFIED_HINT,
      },
    ]);
  });

  it("a malformed price file is read only after the input checks pass", () => {
    const root = book();
    mkdirSync(path.join(root, FILE));
    expect(planPrice(root, input("ETF-WORLD", "0"), LIMITS)).toEqual({
      kind: "refused",
      errors: [
        {
          code: "VALUE_INVALID",
          message: "value must be greater than 0",
          field: "value",
        },
      ],
    });
  });
});

describe("criterion 9: the identical re-set", () => {
  it("writes nothing and warns NO_CHANGE: hashes, ledger count and HEAD unchanged", () => {
    const root = book();
    expect(set(root, "ETF-WORLD", "101.25").ok).toBe(true);
    expect(set(root, "USD/EUR", "0.92").ok).toBe(true);
    const before = state(root);
    for (const [subject, value] of [
      ["ETF-WORLD", "101.25"],
      ["USD/EUR", "0.92"],
    ] as const) {
      const r = set(root, subject, value);
      expect(r).toEqual({
        ok: true,
        command: "prices set",
        as_of: AS_OF,
        data: { seq: null, file: FILE },
        errors: [],
        warnings: [
          { code: "NO_CHANGE", message: "no change; nothing was written" },
        ],
      });
    }
    expect(state(root)).toEqual(before);
  });
});

describe("criterion 10: the same amount written differently is a conflict", () => {
  it("101.250 over 101.25: exactly 1 PRICE_CONFLICT, no 'different', no --correct; book unchanged", () => {
    const root = book();
    expect(set(root, "ETF-WORLD", "101.25").ok).toBe(true);
    const before = state(root);
    const r = set(root, "ETF-WORLD", "101.250");
    expect(r.errors).toEqual([
      {
        code: "PRICE_CONFLICT",
        message:
          "a close is already recorded for this instrument on this date: 101.25",
        file: FILE,
        field: "value",
        hint: "prices set adds prices; a recorded price is not changed in this version",
      },
    ]);
    expect(r.errors[0]?.message).not.toContain("different");
    expect(`${r.errors[0]?.message} ${r.errors[0]?.hint}`).not.toContain(
      "--correct",
    );
    expect(state(root)).toEqual(before);
  });

  it("a rate: the rate message; the inverse pair is another key", () => {
    const root = book();
    expect(set(root, "USD/EUR", "0.92").ok).toBe(true);
    expect(set(root, "USD/EUR", "0.93").errors).toEqual([
      {
        code: "PRICE_CONFLICT",
        message: "a rate is already recorded for this pair on this date: 0.92",
        file: FILE,
        field: "value",
        hint: "prices set adds prices; a recorded price is not changed in this version",
      },
    ]);
    expect(set(root, "EUR/USD", "1.087", "USD").ok).toBe(true);
  });
});

describe("criterion 11: a fault in the existing prices file", () => {
  const fault = (message: string) => ({
    kind: "refused",
    errors: [
      { code: "FILE_MODIFIED", message, file: FILE, hint: MODIFIED_HINT },
    ],
  });
  const at = (root: string) => path.join(root, FILE);
  // [message, place the fault, the bound passed, the file mode while it runs]
  const rows: [string, (p: string) => void, number?, number?][] = [
    ["the prices file is not a regular file", (p) => mkdirSync(p)],
    [
      "the prices file is larger than 64 bytes",
      (p) =>
        writeFileSync(
          p,
          Buffer.concat([Buffer.alloc(64, 0x20), Buffer.from([0xff])]),
        ),
      64,
    ],
    [
      "the prices file cannot be read (EACCES)",
      (p) => writeFileSync(p, buildPricesFile({ closes: [], fx: [] })),
      undefined,
      0o000,
    ],
    [
      "the prices file is not valid UTF-8",
      (p) => writeFileSync(p, Buffer.from([0x5b, 0xff, 0x5d, 0x0a])),
    ],
    ["the prices file is not valid YAML", (p) => writeFileSync(p, "[\n")],
  ];
  for (const [message, place, maxBytes, mode] of rows) {
    it(`${message}: exactly 1 FILE_MODIFIED, no field or line; book unchanged`, () => {
      const root = book();
      place(at(root));
      const before = state(root);
      const limits = {
        ...LIMITS,
        maxBytes: maxBytes ?? VERSION_FILE_MAX_BYTES,
      };
      // Mode 000 on a non-root run (test/helpers/no-root.ts refuses root).
      if (mode !== undefined) chmodSync(at(root), mode);
      expect(planPrice(root, input("ETF-WORLD", "101.25"), limits)).toEqual(
        fault(message),
      );
      if (mode !== undefined) chmodSync(at(root), 0o600);
      expect(state(root)).toEqual(before);
    });
  }

  it("the schema rows: a third key, a fifth close key, source provider, quote equal to base, a repeated instrument", () => {
    for (const value of [
      { closes: [], fx: [], more: [] },
      {
        closes: [
          {
            instrument: "A",
            close: "1",
            currency: "EUR",
            source: "manual",
            x: "1",
          },
        ],
        fx: [],
      },
      {
        closes: [
          { instrument: "A", close: "1", currency: "EUR", source: "provider" },
        ],
        fx: [],
      },
      {
        closes: [],
        fx: [{ base: "EUR", quote: "EUR", rate: "1", source: "manual" }],
      },
      {
        closes: [
          { instrument: "A", close: "1", currency: "EUR", source: "manual" },
          { instrument: "A", close: "2", currency: "EUR", source: "manual" },
        ],
        fx: [],
      },
    ]) {
      const root = book();
      writeFileSync(at(root), stringifyBook(value));
      const before = state(root);
      expect(planPrice(root, input("USD/EUR", "0.92"), LIMITS)).toEqual(
        fault("the prices file does not fit the prices schema"),
      );
      expect(state(root)).toEqual(before);
    }
  }, 10_000);

  it("over the parse-work budget within 16777216 bytes: the P4 message, at the production budget", () => {
    const make = (n: number) => `[${"[],".repeat(n)}]\n`;
    const count = (t: string) => parseWork(t, Number.MAX_SAFE_INTEGER);
    const text = make(mostEntriesWithin(make, count, PARSE_WORK_MAX) + 1);
    expect(count(text)).toBeGreaterThan(PARSE_WORK_MAX);
    expect(Buffer.byteLength(text)).toBeLessThanOrEqual(VERSION_FILE_MAX_BYTES);
    const root = book();
    writeFileSync(at(root), text);
    const before = state(root);
    expect(planPrice(root, input("ETF-WORLD", "101.25"), LIMITS)).toEqual(
      fault("the prices file needs more parse work than the limit allows"),
    );
    expect(state(root)).toEqual(before);
  }, 120_000);
});

describe("criterion 12: the write check, with a small bound and budget", () => {
  const added = buildPricesFile({
    closes: [],
    fx: [
      { base: "GBP", quote: "EUR", rate: "1.17", source: "manual" },
      { base: "USD", quote: "EUR", rate: "0.92", source: "manual" },
    ],
  });
  const n = Buffer.byteLength(added);
  const w = parseWork(added, Number.MAX_SAFE_INTEGER);
  const tooLarge = (message: string) => ({
    ok: false,
    command: "prices set",
    as_of: AS_OF,
    data: {},
    errors: [{ code: "VERSION_TOO_LARGE", message, hint: TOO_LARGE_HINT }],
    warnings: [],
  });

  it("bound + 1 bytes: check 1, the production text; book unchanged", () => {
    const root = book();
    expect(set(root, "USD/EUR", "0.92").ok).toBe(true);
    const before = state(root);
    expect(set(root, "GBP/EUR", "1.17", "EUR", { maxBytes: n - 1 })).toEqual(
      tooLarge("the new prices file would be larger than 16777216 bytes"),
    );
    expect(state(root)).toEqual(before);
  });

  it("within the bound, over the budget: check 2; book unchanged", () => {
    const root = book();
    expect(set(root, "USD/EUR", "0.92").ok).toBe(true);
    const before = state(root);
    expect(
      set(root, "GBP/EUR", "1.17", "EUR", {
        maxBytes: n,
        parseWorkBudget: w - 1,
      }),
    ).toEqual(
      tooLarge(
        "the new prices file would need more parse work than the read limit allows",
      ),
    );
    expect(state(root)).toEqual(before);
  });

  it("exactly the bound and within the budget: written", () => {
    const root = book();
    expect(set(root, "USD/EUR", "0.92").ok).toBe(true);
    const r = set(root, "GBP/EUR", "1.17", "EUR", {
      maxBytes: n,
      parseWorkBudget: w,
    });
    expect(r.errors).toEqual([]);
    expect(prices(root)).toBe(added);
  });
});

describe("an addition", () => {
  it("keeps every other entry byte-equal, sorted into place, one ledger entry and one commit each", () => {
    const root = book();
    expect(set(root, "USD/EUR", "0.92").ok).toBe(true);
    expect(set(root, "ETF-WORLD", "101.25").ok).toBe(true);
    const before = state(root);
    const r = set(root, "B-ETF", "7.5", "USD");
    expect(r.data).toEqual({ seq: before.ledger + 1, file: FILE });
    expect(prices(root)).toBe(
      buildPricesFile({
        closes: [
          {
            instrument: "B-ETF",
            close: "7.5",
            currency: "USD",
            source: "manual",
          },
          {
            instrument: "ETF-WORLD",
            close: "101.25",
            currency: "EUR",
            source: "manual",
          },
        ],
        fx: [{ base: "USD", quote: "EUR", rate: "0.92", source: "manual" }],
      }),
    );
    const after = state(root);
    expect(after.ledger).toBe(before.ledger + 1);
    expect(after.commits).toBe(before.commits + 1);
  });

  it("a core caller's date that is not YYYY-MM-DD throws before any read", () => {
    expect(() =>
      planPrice(book(), { ...input("USD/EUR", "1"), date: "../x" }, LIMITS),
    ).toThrow(TypeError);
  });
});
