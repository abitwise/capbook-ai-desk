// CAP-021 T3: the prices file (ADR-0006 and ADR-0011 gf-arch81): the sorted
// build, the read of what the build wrote, and the schema rows of criterion 11.
// Synthetic ids and values only.
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { VERSION_FILE_MAX_BYTES } from "../../../src/core/book/read.js";
import { stringifyBook } from "../../../src/core/model/yaml.js";
import {
  buildPricesFile,
  readPricesFile,
  type Prices,
} from "../../../src/core/prices/file.js";
import { makeBook } from "../../helpers/book.js";

const DATE = "2026-11-27";
const FILE = "prices/2026-11-27.yaml";
const HINT =
  "restore the file from git; positions/*, policy/* and state.yaml cannot be adopted";

const c = (instrument: string, value = "1", currency = "EUR") => ({
  instrument,
  close: value,
  currency,
  source: "manual" as const,
});
const r = (base: string, quote: string, value = "1") => ({
  base,
  quote,
  rate: value,
  source: "manual" as const,
});

function put(root: string, text: string): void {
  mkdirSync(path.join(root, "prices"), { recursive: true });
  writeFileSync(path.join(root, FILE), text);
}

describe("buildPricesFile", () => {
  it("writes closes then fx, keys in schema order, closes by instrument and fx by base then quote, by code unit", () => {
    const text = buildPricesFile({
      fx: [r("USD", "EUR", "0.92"), r("EUR", "USD", "1.087"), r("EUR", "GBP")],
      closes: [c("Z"), c("B-2", "101.250"), c("A_1", "7", "USD")],
    });
    expect(text).toBe(
      [
        '"closes":',
        '  - "instrument": "A_1"',
        '    "close": "7"',
        '    "currency": "USD"',
        '    "source": "manual"',
        '  - "instrument": "B-2"',
        '    "close": "101.250"',
        '    "currency": "EUR"',
        '    "source": "manual"',
        '  - "instrument": "Z"',
        '    "close": "1"',
        '    "currency": "EUR"',
        '    "source": "manual"',
        '"fx":',
        '  - "base": "EUR"',
        '    "quote": "GBP"',
        '    "rate": "1"',
        '    "source": "manual"',
        '  - "base": "EUR"',
        '    "quote": "USD"',
        '    "rate": "1.087"',
        '    "source": "manual"',
        '  - "base": "USD"',
        '    "quote": "EUR"',
        '    "rate": "0.92"',
        '    "source": "manual"',
        "",
      ].join("\n"),
    );
  });

  it("sorts by code unit, not by locale: capitals and digits before '_'", () => {
    const text = buildPricesFile({
      closes: [c("A_"), c("AB"), c("A9")],
      fx: [],
    });
    expect(
      [...text.matchAll(/"instrument": "([^"]+)"/g)].map((m) => m[1]),
    ).toEqual(["A9", "AB", "A_"]);
  });

  it("always writes both lists, [] when empty", () => {
    expect(buildPricesFile({ closes: [], fx: [] })).toBe(
      stringifyBook({ closes: [], fx: [] }),
    );
    expect(buildPricesFile({ closes: [c("A")], fx: [] })).toContain(
      '"fx":\n  []\n',
    );
    expect(buildPricesFile({ closes: [], fx: [r("USD", "EUR")] })).toMatch(
      /^"closes":\n {2}\[\]\n"fx":\n/,
    );
  });
});

describe("readPricesFile", () => {
  it("a missing file is a new date: no closes, no rates", () => {
    expect(readPricesFile(makeBook(), DATE, VERSION_FILE_MAX_BYTES)).toEqual({
      ok: true,
      prices: { closes: [], fx: [] },
    });
  });

  it("reads back what the build wrote", () => {
    const prices: Prices = {
      closes: [c("A", "101.25"), c("B", "0.5", "USD")],
      fx: [r("EUR", "USD", "1.087"), r("USD", "EUR", "0.92")],
    };
    const root = makeBook();
    put(root, buildPricesFile(prices));
    expect(readPricesFile(root, DATE, VERSION_FILE_MAX_BYTES)).toEqual({
      ok: true,
      prices,
    });
  });

  it("criterion 11 schema rows, and a repeated pair: one FILE_MODIFIED, the schema message", () => {
    const bad: unknown[] = [
      { closes: [], fx: [], extra: [] },
      { closes: [{ ...c("A"), note: "x" }], fx: [] },
      { closes: [{ ...c("A"), source: "provider" }], fx: [] },
      { closes: [], fx: [r("EUR", "EUR")] },
      { closes: [c("A"), c("A", "2")], fx: [] },
      { closes: [], fx: [r("USD", "EUR"), r("USD", "EUR", "2")] },
    ];
    for (const value of bad) {
      const root = makeBook();
      put(root, stringifyBook(value));
      expect(readPricesFile(root, DATE, VERSION_FILE_MAX_BYTES)).toEqual({
        ok: false,
        errors: [
          {
            code: "FILE_MODIFIED",
            message: "the prices file does not fit the prices schema",
            file: FILE,
            hint: HINT,
          },
        ],
      });
    }
  });
});
