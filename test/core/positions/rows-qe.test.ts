// QE/E2E cases for CAP-016 validateRows: the sign rule on hostile strings, header
// names that are object keys, a static no-number-conversion check, and a property
// on the passing-rows contract (criterion 11).
import { readFileSync } from "node:fs";
import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { type CsvTable, readCsv } from "../../../src/core/positions/csv.js";
import {
  type RowsResult,
  validateRows,
} from "../../../src/core/positions/rows.js";

const enc = (text: string): Uint8Array => new TextEncoder().encode(text);
function run(csv: string, account = "A"): RowsResult {
  const read = readCsv(enc(csv));
  if (!read.ok) throw new Error(JSON.stringify(read.errors));
  return validateRows(read.table, account);
}
const brief = (r: RowsResult): [string, number, string | undefined][] | "ok" =>
  r.ok ? "ok" : r.errors.map((e) => [e.code, e.line, e.field]);
const quote = (cell: string): string => `"${cell.replaceAll('"', '""')}"`;
const POS = "account,type,isin,quantity,cost_basis,currency\n";
const CASH = "account,type,currency,amount\n";

describe("CAP-016 QE: sign rule decided on the string (criteria 7, 8, 10)", () => {
  it.each(["-0.0", "0.0000", "-0.000"])("refuses the zero quantity %j", (q) => {
    expect(brief(run(`${POS}A,position,X,${quote(q)},1,EUR\n`))).toEqual([
      ["VALUE_INVALID", 2, "quantity"],
    ]);
  });

  it.each([
    "00",
    "-00",
    "-.5",
    "--5",
    "5-",
    "1E2",
    "Infinity",
    "NaN",
    "0x10",
    "\u{FF15}",
    "٥",
    "\u{FF11}\u{FF12}",
    "1_000",
    "1,000.00",
    "5\n",
    "\t5",
    "5 ",
  ])("refuses the quantity %j with DECIMAL_INVALID, not VALUE_INVALID", (q) => {
    expect(brief(run(`${POS}A,position,X,${quote(q)},1,EUR\n`))).toEqual([
      ["DECIMAL_INVALID", 2, "quantity"],
    ]);
  });

  it("refuses cost_basis -0.00 as signed and +0 as not a decimal", () => {
    expect(
      brief(run(`${POS}A,position,X,1,-0.00,EUR\nA,position,X,1,+0,EUR\n`)),
    ).toEqual([
      ["VALUE_INVALID", 2, "cost_basis"],
      ["DECIMAL_INVALID", 3, "cost_basis"],
    ]);
  });

  it("accepts cash -0.00 as written, and refuses +1 and a bare '-'", () => {
    const ok = run(`${CASH}A,cash,EUR,-0.00\n`);
    expect(ok.ok && ok.rows[0]?.amount).toBe("-0.00");
    expect(brief(run(`${CASH}A,cash,EUR,+1\nA,cash,EUR,-\n`))).toEqual([
      ["DECIMAL_INVALID", 2, "amount"],
      ["DECIMAL_INVALID", 3, "amount"],
    ]);
  });

  it("checks a 1,000,000-digit quantity and a 0.<1,000,000 zeros> quantity", () => {
    const big = "9".repeat(1_000_000);
    const zero = `0.${"0".repeat(1_000_000)}`;
    const result = run(
      `${POS}A,position,X,${big},0,EUR\nA,position,X,${zero},0,EUR\n`,
    );
    expect(brief(result)).toEqual([["VALUE_INVALID", 3, "quantity"]]);
    expect(result.rows[0]?.quantity).toBe(big);
  });
});

describe("CAP-016 QE: cells, header and echo edges", () => {
  it("gives an empty type cell VALUE_MISSING (ADR-0026)", () => {
    expect(brief(run(`${CASH}A,,EUR,1\n`))).toEqual([
      ["VALUE_MISSING", 2, "type"],
    ]);
  });

  it.each([
    ["a quoted empty type", '""', "VALUE_MISSING"],
    ["a type of one space", " ", "VALUE_INVALID"],
    ["a type of one tab", "\t", "VALUE_INVALID"],
    ["a type with a trailing space", "position ", "VALUE_INVALID"],
    ["an upper-case type", "POSITION", "VALUE_INVALID"],
  ])(
    "gives %s only its type error, with position cells filled",
    (_n, t, code) => {
      const csv = `account,type,isin,quantity,cost_basis,currency,amount\nA,${t},X,-5,1,EUR,9\n`;
      expect(run(csv)).toEqual({
        ok: false,
        rows: [],
        errors: [
          {
            code,
            line: 2,
            field: "type",
            message: expect.stringMatching(/^[\x20-\x7E]+$/) as string,
          },
        ],
      });
    },
  );

  it("lists an empty type with the account and currency faults, and keeps the next valid row", () => {
    const result = run(`${POS}B,,X,1,1,eur\nA,position,Y,2,0,EUR\n,,X,1,1,\n`);
    expect(brief(result)).toEqual([
      ["ROW_ACCOUNT_MISMATCH", 2, "account"],
      ["VALUE_MISSING", 2, "type"],
      ["VALUE_INVALID", 2, "currency"],
      ["VALUE_MISSING", 4, "account"],
      ["VALUE_MISSING", 4, "type"],
      ["VALUE_MISSING", 4, "currency"],
    ]);
    expect(result.rows.map((r) => r.line)).toEqual([3]);
  });

  it("still needs amount for a cash row next to an empty-type row", () => {
    expect(brief(run("account,type,currency\nA,,EUR\nA,cash,EUR\n"))).toEqual([
      ["COLUMN_MISSING", 1, "amount"],
    ]);
  });

  it("refuses a currency with an embedded LF (JS '$' is end of input)", () => {
    expect(brief(run(`${CASH}A,cash,"EUR\n",1\n`))).toEqual([
      ["VALUE_INVALID", 2, "currency"],
    ]);
  });

  it("treats object-key header names as unknown columns, without throwing", () => {
    const result = run(
      "account,type,currency,amount,__proto__,constructor,toString\nA,cash,EUR,1,2,3,4\n",
    );
    expect(brief(result)).toEqual([
      ["COLUMN_UNKNOWN", 1, "__proto__"],
      ["COLUMN_UNKNOWN", 1, "constructor"],
      ["COLUMN_UNKNOWN", 1, "toString"],
    ]);
    expect(result.rows).toEqual([]);
  });

  it("echoes a 100,000-character header name whole in COLUMN_UNKNOWN.field (uncapped; Security/NFR)", () => {
    const name = "z".repeat(100_000);
    const result = run(`account,type,currency,${name}\n`);
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.errors[0]?.field).toBe(name);
      expect(result.errors[0]?.message.length).toBeLessThan(100);
    }
  });
});

describe("CAP-016 QE: no figure goes through a number", () => {
  it("has no numeric conversion in src/core/positions", () => {
    for (const file of ["csv.ts", "rows.ts"]) {
      const source = readFileSync(
        new URL(`../../../src/core/positions/${file}`, import.meta.url),
        "utf8",
      );
      expect(source).not.toMatch(
        /\b(Number|parseFloat|parseInt|BigInt|Math)\b|\bInfinity\b.*[<>]|toFixed/,
      );
    }
  });
});

describe("CAP-016 QE: passing-rows contract (criterion 11), property", () => {
  const COLUMNS = [
    "account",
    "type",
    "instrument",
    "isin",
    "symbol",
    "quantity",
    "cost_basis",
    "currency",
    "amount",
  ];
  const cell = fc.constantFrom(
    "",
    "A",
    "B",
    "position",
    "cash",
    "Position",
    "EUR",
    "eur",
    "0",
    "-0",
    "0.00",
    "1",
    "-1",
    "+1",
    "1.5",
    "1,5",
    "=1",
    "\u202e",
    "x",
  );
  const table = fc
    .tuple(
      fc.array(fc.constantFrom(...COLUMNS, "Quantity", ""), {
        minLength: 1,
        maxLength: 9,
      }),
      fc.boolean(),
    )
    .chain(([names, addRequired]) => {
      const header = [...names];
      if (addRequired) {
        for (const need of ["account", "type", "currency"]) {
          if (!header.includes(need)) header.push(need);
        }
      }
      return fc
        .array(
          fc.array(cell, {
            minLength: header.length,
            maxLength: header.length,
          }),
          { maxLength: 5 },
        )
        .map((rows): CsvTable => ({
          header,
          records: rows.map((fields, k) => ({ line: k + 2, fields })),
        }));
    });

  it("partitions records into passing rows and failing lines, values unaltered, 1000 cases", () => {
    fc.assert(
      fc.property(table, (t) => {
        const result = validateRows(t, "A");
        const errors = result.ok ? [] : result.errors;
        expect(result.ok).toBe(errors.length === 0);
        for (let k = 1; k < errors.length; k += 1) {
          expect(errors[k]?.line ?? 0).toBeGreaterThanOrEqual(
            errors[k - 1]?.line ?? 0,
          );
        }
        if (errors.some((e) => e.line === 1)) {
          expect(errors.every((e) => e.line === 1)).toBe(true);
          expect(result.rows).toEqual([]);
          return;
        }
        const failed = new Set(errors.map((e) => e.line));
        const passed = new Set(result.rows.map((r) => r.line));
        for (const record of t.records) {
          expect(failed.has(record.line)).not.toBe(passed.has(record.line));
        }
        for (const row of result.rows) {
          const record = t.records.find((r) => r.line === row.line);
          for (const [key, value] of Object.entries(row)) {
            if (key === "line") continue;
            expect(value).not.toBe("");
            expect(record?.fields[t.header.indexOf(key)]).toBe(value);
          }
        }
      }),
      { numRuns: 1000 },
    );
  });
});
