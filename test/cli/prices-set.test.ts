// CAP-021 T2 and T5: `capdesk prices set` through run() with DEFAULT_COMMANDS.
// T2: the step 1 checks from argv (criterion 4, and --date and --currency values,
// before the book is opened). T5: criteria 1 to 3 and 5 to 8, and the not-YAML
// row of criterion 11 with the hand edit recorded. Every refusal carries the
// NFR-10 compare: file hashes, HEAD, the commit count and the ledger count.
// Synthetic ids and values only.
import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { run, type Io } from "../../src/cli/main.js";
import { readLedger } from "../../src/core/book/ledger.js";
import { buildPricesFile } from "../../src/core/prices/file.js";
import {
  HOST,
  makeBook,
  NOW,
  recordHandEdit,
  snapshot,
  tempDir,
} from "../helpers/book.js";
import { minimal, setList } from "../helpers/instruments.js";

interface Problem {
  code: string;
  message: string;
  file?: string;
  line?: number;
  field?: string;
  hint?: string;
}
interface Envelope {
  ok: boolean;
  data: Record<string, unknown>;
  errors: Problem[];
  warnings: Problem[];
}

const FILE = "prices/2026-11-27.yaml";
const io: Io = {
  now: new Date(NOW),
  env: {},
  cwd: "/",
  host: HOST,
  pid: process.pid,
};

/** run() with --json, put before any `--` so it stays a flag. */
async function runJson(argv: string[]) {
  const end = argv.includes("--") ? argv.indexOf("--") : argv.length;
  const r = await run(
    [...argv.slice(0, end), "--json", ...argv.slice(end)],
    io,
  );
  return { code: r.code, body: JSON.parse(r.stdout) as Envelope };
}

/** `prices set <subject> <value> --date 2026-11-27 --currency <c> --book <root>`. */
const argv = (
  root: string,
  subject: string,
  value: string,
  currency = "EUR",
) => [
  "prices",
  "set",
  subject,
  value,
  "--date",
  "2026-11-27",
  "--currency",
  currency,
  "--book",
  root,
];

/** The same, with the value after `--`, for a value that starts with `-`. */
const afterDashes = (root: string, subject: string, value: string) => [
  "prices",
  "set",
  subject,
  "--date",
  "2026-11-27",
  "--currency",
  "EUR",
  "--book",
  root,
  "--",
  value,
];

/** The NFR-10 compare. */
const state = (root: string) => ({
  ...snapshot(root),
  ledger: readLedger(root).length,
});

/** A book whose master holds ETF-WORLD in EUR. */
function book(): string {
  const root = makeBook();
  const r = setList(root, [minimal("ETF-WORLD")]);
  if (!r.ok) throw new Error(JSON.stringify(r.errors));
  return root;
}

const brief = (errors: Problem[]) =>
  errors.map((e) => `${e.code} ${e.field ?? ""}`);

/** Runs a refused argv: exit 2, the brief errors, and the book unchanged. */
async function refused(root: string, args: string[]) {
  const before = state(root);
  const { code, body } = await runJson(args);
  expect(code).toBe(2);
  expect(body.ok).toBe(false);
  expect(state(root)).toEqual(before);
  return body;
}

describe("T2: step 1, from argv before the book is opened", () => {
  it("criterion 4: no --date gives exactly FLAG_MISSING date", async () => {
    const root = book();
    const body = await refused(root, [
      "prices",
      "set",
      "ETF-WORLD",
      "101.25",
      "--currency",
      "EUR",
      "--book",
      root,
    ]);
    expect(brief(body.errors)).toEqual(["FLAG_MISSING date"]);
  });

  it("criterion 4: neither flag gives FLAG_MISSING date then currency", async () => {
    const root = book();
    const body = await refused(root, [
      "prices",
      "set",
      "ETF-WORLD",
      "101.25",
      "--book",
      root,
    ]);
    expect(brief(body.errors)).toEqual([
      "FLAG_MISSING date",
      "FLAG_MISSING currency",
    ]);
  });

  it("criterion 4: --date with an empty value is FLAG_VALUE_INVALID only", async () => {
    const root = book();
    for (const date of [["--date", ""], ["--date="]]) {
      const body = await refused(root, [
        "prices",
        "set",
        "ETF-WORLD",
        "101.25",
        ...date,
        "--currency",
        "EUR",
        "--book",
        root,
      ]);
      expect(brief(body.errors)).toEqual(["FLAG_VALUE_INVALID date"]);
    }
  });

  it("--date 2026-02-30 and --currency eur each give one FLAG_VALUE_INVALID, with no argv text", async () => {
    const root = book();
    const date = await refused(root, [
      ...argv(root, "ETF-WORLD", "101.25"),
      "--date",
      "2026-02-30",
    ]);
    expect(date.errors).toEqual([
      {
        code: "FLAG_VALUE_INVALID",
        message: "--date must be a real calendar date YYYY-MM-DD",
        field: "date",
      },
    ]);
    const currency = await refused(
      root,
      argv(root, "ETF-WORLD", "101.25", "eur"),
    );
    expect(currency.errors).toEqual([
      {
        code: "FLAG_VALUE_INVALID",
        message: "--currency must be three capital letters",
        field: "currency",
      },
    ]);
    const r = await run(argv(root, "ETF-WORLD", "101.25", "zq7"), io);
    expect(r.stdout + r.stderr).not.toContain("zq7");
  });

  it("both invalid: 2 errors, date then currency", async () => {
    const root = book();
    const body = await refused(root, [
      "prices",
      "set",
      "ETF-WORLD",
      "101.25",
      "--currency",
      "EURO",
      "--date",
      "27-11-2026",
      "--book",
      root,
    ]);
    expect(brief(body.errors)).toEqual([
      "FLAG_VALUE_INVALID date",
      "FLAG_VALUE_INVALID currency",
    ]);
  });

  it("--date x with no --currency: FLAG_MISSING currency, then FLAG_VALUE_INVALID date", async () => {
    const root = book();
    const body = await refused(root, [
      "prices",
      "set",
      "ETF-WORLD",
      "101.25",
      "--date",
      "x",
      "--book",
      root,
    ]);
    expect(brief(body.errors)).toEqual([
      "FLAG_MISSING currency",
      "FLAG_VALUE_INVALID date",
    ]);
  });

  it("at a dir that is not a book, an invalid flag still gives FLAG_VALUE_INVALID only", async () => {
    const dir = tempDir();
    const { code, body } = await runJson(argv(dir, "ETF-WORLD", "101.25", "e"));
    expect(code).toBe(2);
    expect(brief(body.errors)).toEqual(["FLAG_VALUE_INVALID currency"]);
    expect(snapshot(dir).files).toEqual({});
  });
});

describe("T5: the command", () => {
  it("criterion 1: a close is written with source manual; ledger and git each +1", async () => {
    const root = book();
    const before = state(root);
    const { code, body } = await runJson(argv(root, "ETF-WORLD", "101.25"));
    expect(code).toBe(0);
    expect(body.errors).toEqual([]);
    expect(body.data).toEqual({ seq: before.ledger + 1, file: FILE });
    const after = state(root);
    expect(after.ledger).toBe(before.ledger + 1);
    expect(after.commits).toBe(before.commits + 1);
    expect(readLedger(root).at(-1)).toMatchObject({
      command: "prices set",
      files: [{ op: "write", path: FILE }],
    });
    expect(readFileSync(path.join(root, FILE), "utf8")).toBe(
      [
        '"closes":',
        '  - "instrument": "ETF-WORLD"',
        '    "close": "101.25"',
        '    "currency": "EUR"',
        '    "source": "manual"',
        '"fx":',
        "  []",
        "",
      ].join("\n"),
    );
  });

  it("criterion 2: 101.30 over a stored 101.25 is exactly 1 PRICE_CONFLICT, no --correct; book unchanged", async () => {
    const root = book();
    expect((await runJson(argv(root, "ETF-WORLD", "101.25"))).code).toBe(0);
    const body = await refused(root, argv(root, "ETF-WORLD", "101.30"));
    expect(brief(body.errors)).toEqual(["PRICE_CONFLICT value"]);
    expect(JSON.stringify(body.errors)).not.toContain("--correct");
  });

  it("criterion 3: an unknown instrument, 0, -1 (after --) and a currency not the master's: one error each, naming the field", async () => {
    const root = book();
    const cases: [string[], string][] = [
      [argv(root, "NOPE", "101.25"), "INSTRUMENT_UNKNOWN instrument"],
      [argv(root, "ETF-WORLD", "0"), "VALUE_INVALID value"],
      [afterDashes(root, "ETF-WORLD", "-1"), "VALUE_INVALID value"],
      [argv(root, "ETF-WORLD", "101.25", "USD"), "CURRENCY_MISMATCH currency"],
    ];
    for (const [args, want] of cases) {
      const body = await refused(root, args);
      expect(brief(body.errors)).toEqual([want]);
    }
  });

  it("criterion 5: USD/EUR then EUR/USD on a new date: closes [], fx sorted, no conflict; ledger and git +1 each", async () => {
    const root = book();
    const before = state(root);
    expect((await runJson(argv(root, "USD/EUR", "0.92"))).code).toBe(0);
    const mid = state(root);
    expect(mid.ledger).toBe(before.ledger + 1);
    expect(mid.commits).toBe(before.commits + 1);
    const read = () => readFileSync(path.join(root, FILE), "utf8");
    expect(read()).toBe(
      [
        '"closes":',
        "  []",
        '"fx":',
        '  - "base": "USD"',
        '    "quote": "EUR"',
        '    "rate": "0.92"',
        '    "source": "manual"',
        "",
      ].join("\n"),
    );
    const second = await runJson(argv(root, "EUR/USD", "1.087", "USD"));
    expect(second.code).toBe(0);
    expect(second.body.errors).toEqual([]);
    expect(read()).toBe(
      buildPricesFile({
        closes: [],
        fx: [
          { base: "EUR", quote: "USD", rate: "1.087", source: "manual" },
          { base: "USD", quote: "EUR", rate: "0.92", source: "manual" },
        ],
      }),
    );
  });

  it("criterion 6: a pair whose --currency is not its quote is exactly 1 CURRENCY_MISMATCH", async () => {
    const root = book();
    const body = await refused(root, argv(root, "USD/EUR", "0.92", "USD"));
    expect(brief(body.errors)).toEqual(["CURRENCY_MISMATCH currency"]);
  });

  it("criterion 7: each malformed pair, and EUR/EUR, is exactly 1 VALUE_INVALID pair", async () => {
    const root = book();
    for (const pair of [
      "usd/eur",
      "USD/EURO",
      "USD/",
      "USD/EUR/GBP",
      "EUR/EUR",
    ]) {
      const body = await refused(root, argv(root, pair, "0.92"));
      expect({ pair, errors: brief(body.errors) }).toEqual({
        pair,
        errors: ["VALUE_INVALID pair"],
      });
      // Fixed text only: the argument is never echoed (NFR-14).
      expect(body.errors[0]?.message).toBe(
        pair === "EUR/EUR"
          ? "the pair's quote must differ from its base"
          : "the pair must be BASE/QUOTE in capital letters, for example USD/EUR",
      );
    }
  });

  it("criterion 8: the value forms", async () => {
    const root = book();
    const one = async (value: string) =>
      (
        await refused(
          root,
          value.startsWith("-")
            ? afterDashes(root, "ETF-WORLD", value)
            : argv(root, "ETF-WORLD", value),
        )
      ).errors;
    expect(await one("abc")).toEqual([
      {
        code: "DECIMAL_INVALID",
        message: "not a decimal number",
        field: "value",
      },
    ]);
    expect(await one("1,5")).toEqual([
      {
        code: "DECIMAL_INVALID",
        message: "decimal comma found",
        field: "value",
        hint: "use '.' as the decimal point",
      },
    ]);
    for (const value of ["1e3", "+5", ".5", "01"]) {
      expect({ value, errors: brief(await one(value)) }).toEqual({
        value,
        errors: ["DECIMAL_INVALID value"],
      });
    }
    expect(brief(await one("0.00"))).toEqual(["VALUE_INVALID value"]);
    expect(brief(await one("-0"))).toEqual(["VALUE_INVALID value"]);
  });

  it("criterion 11, not YAML, through run() with the hand edit recorded: exactly 1 FILE_MODIFIED", async () => {
    const root = book();
    writeFileSync(path.join(root, FILE), "[\n");
    recordHandEdit(root, FILE);
    const body = await refused(root, argv(root, "ETF-WORLD", "101.25"));
    expect(body.errors).toEqual([
      {
        code: "FILE_MODIFIED",
        message: "the prices file is not valid YAML",
        file: FILE,
        hint: "restore the file from git; positions/*, policy/* and state.yaml cannot be adopted",
      },
    ]);
  });

  it("text mode: the ledger entry and the file, then no changes on the identical re-set", async () => {
    const root = book();
    const seq = readLedger(root).length + 1;
    const first = await run(argv(root, "ETF-WORLD", "101.25"), io);
    expect(first.code).toBe(0);
    expect(first.stdout).toBe(`ledger entry: ${seq}\nfile: ${FILE}\n`);
    const again = await run(argv(root, "ETF-WORLD", "101.25"), io);
    expect(again.code).toBe(0);
    expect(again.stdout).toBe(`no changes\nfile: ${FILE}\n`);
  });
});
