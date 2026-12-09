// CAP-021 T3: the prices file (ADR-0006 and ADR-0011 gf-arch81): the sorted
// build, the read of what the build wrote, and the schema rows of criterion 11.
// Synthetic ids and values only.
import {
  chmodSync,
  mkdirSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { VERSION_FILE_MAX_BYTES } from "../../../src/core/book/read.js";
import { stringifyBook } from "../../../src/core/model/yaml.js";
import {
  buildPricesFile,
  listPriceDates,
  readLatestPrices,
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
  }, 10_000);
});

// CAP-022 T3: which prices files compute reads (ADR-0017 decision 14) and the fold
// that keeps only the latest close per held instrument and the latest rate per
// needed pair (NFR-15).
describe("listPriceDates (ADR-0017 decision 14)", () => {
  const putAt = (root: string, rel: string, text = "closes: []\nfx: []\n") => {
    mkdirSync(path.dirname(path.join(root, rel)), { recursive: true });
    writeFileSync(path.join(root, rel), text);
  };

  it("lists real dates on or before the as-of, ascending; stray names and later dates are not read", () => {
    const root = makeBook();
    for (const name of [
      "2026-11-27.yaml",
      "2026-01-05.yaml",
      "2026-11-28.yaml",
      "2026-02-30.yaml",
      "notes.txt",
      "2026-01-05.YAML",
      "2026-1-05.yaml",
    ]) {
      putAt(root, `prices/${name}`);
    }
    expect(listPriceDates(root, "2026-11-27")).toEqual({
      ok: true,
      dates: ["2026-01-05", "2026-11-27"],
    });
  });

  it("gives no dates for a missing prices/, a link in its place, or a file", () => {
    const missing = makeBook();
    rmSync(path.join(missing, "prices"), { recursive: true, force: true });
    expect(listPriceDates(missing, "2026-11-27")).toEqual({
      ok: true,
      dates: [],
    });
    const linked = makeBook();
    const target = path.join(linked, "elsewhere");
    putAt(linked, "elsewhere/2026-11-27.yaml");
    rmSync(path.join(linked, "prices"), { recursive: true, force: true });
    symlinkSync(target, path.join(linked, "prices"));
    expect(listPriceDates(linked, "2026-11-27")).toEqual({
      ok: true,
      dates: [],
    });
    const file = makeBook();
    rmSync(path.join(file, "prices"), { recursive: true, force: true });
    writeFileSync(path.join(file, "prices"), "x");
    expect(listPriceDates(file, "2026-11-27")).toEqual({
      ok: true,
      dates: [],
    });
  });

  it("criterion 30: a prices/ that cannot be listed is exactly one FILE_MODIFIED, file prices", () => {
    const root = makeBook();
    putAt(root, "prices/2026-11-27.yaml");
    chmodSync(path.join(root, "prices"), 0o000);
    try {
      expect(listPriceDates(root, "2026-11-27")).toEqual({
        ok: false,
        errors: [
          {
            code: "FILE_MODIFIED",
            message: "the directory cannot be listed (EACCES)",
            file: "prices",
            hint: HINT,
          },
        ],
      });
    } finally {
      chmodSync(path.join(root, "prices"), 0o755);
    }
  });

  it("keeps a date-named entry that is not a regular file, so the reader refuses it", () => {
    const root = makeBook();
    mkdirSync(path.join(root, "prices/2026-11-20.yaml"), { recursive: true });
    const listed = listPriceDates(root, "2026-11-27");
    expect(listed).toEqual({ ok: true, dates: ["2026-11-20"] });
    expect(readLatestPrices(root, ["2026-11-20"], new Set(), "EUR")).toEqual({
      ok: false,
      errors: [
        {
          code: "FILE_MODIFIED",
          message: "the prices file is not a regular file",
          file: "prices/2026-11-20.yaml",
          hint: HINT,
        },
      ],
    });
  });
});

describe("readLatestPrices (ADR-0017 decision 14, NFR-15)", () => {
  const write = (root: string, date: string, p: Prices) => {
    mkdirSync(path.join(root, "prices"), { recursive: true });
    writeFileSync(path.join(root, `prices/${date}.yaml`), buildPricesFile(p));
  };

  it("keeps the latest close per held instrument and the latest rate per X/base pair only", () => {
    const root = makeBook();
    write(root, "2026-11-01", {
      closes: [c("X", "1.00"), c("Y", "2.00"), c("NOT-HELD", "3.00")],
      fx: [r("USD", "EUR", "0.90"), r("EUR", "USD", "1.1")],
    });
    write(root, "2026-11-02", {
      closes: [c("X", "1.50")],
      fx: [r("USD", "EUR", "0.91"), r("GBP", "USD", "1.2")],
    });
    write(root, "2026-11-03", {
      closes: [],
      fx: [r("USD", "EUR", "0.92")],
    });
    const got = readLatestPrices(
      root,
      ["2026-11-01", "2026-11-02", "2026-11-03"],
      new Set(["X", "Y"]),
      "EUR",
    );
    expect(got.ok).toBe(true);
    if (!got.ok) return;
    expect([...got.closes.values()]).toEqual([
      {
        instrument: "X",
        date: "2026-11-02",
        close: "1.50",
        currency: "EUR",
        source: "manual",
      },
      {
        instrument: "Y",
        date: "2026-11-01",
        close: "2.00",
        currency: "EUR",
        source: "manual",
      },
    ]);
    // 3 files with the same pair keep 1 rate; the inverse and other pairs are dropped.
    expect([...got.rates.values()]).toEqual([
      {
        base: "USD",
        quote: "EUR",
        date: "2026-11-03",
        rate: "0.92",
        source: "manual",
      },
    ]);
  });

  it("returns the first fault only: two damaged files give the earlier one", () => {
    const root = makeBook();
    mkdirSync(path.join(root, "prices"), { recursive: true });
    writeFileSync(path.join(root, "prices/2026-11-01.yaml"), "a: [\n");
    writeFileSync(path.join(root, "prices/2026-11-02.yaml"), "b: [\n");
    expect(
      readLatestPrices(root, ["2026-11-01", "2026-11-02"], new Set(), "EUR"),
    ).toEqual({
      ok: false,
      errors: [
        {
          code: "FILE_MODIFIED",
          message: "the prices file is not valid YAML",
          file: "prices/2026-11-01.yaml",
          hint: HINT,
        },
      ],
    });
  });

  it("criterion 17: a damaged file whose closes are all superseded is still the fault (fail closed)", () => {
    const root = makeBook();
    mkdirSync(path.join(root, "prices"), { recursive: true });
    writeFileSync(path.join(root, "prices/2026-11-01.yaml"), "a: [\n");
    write(root, "2026-11-02", { closes: [c("X", "1.00")], fx: [] });
    const got = readLatestPrices(
      root,
      ["2026-11-01", "2026-11-02"],
      new Set(["X"]),
      "EUR",
    );
    expect(got.ok).toBe(false);
    expect(!got.ok && got.errors[0].file).toBe("prices/2026-11-01.yaml");
  });
});
