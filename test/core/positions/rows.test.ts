import fc from "fast-check";
import { describe, expect, it } from "vitest";
import {
  type CsvProblem,
  type CsvTable,
  readCsv,
} from "../../../src/core/positions/csv.js";
import {
  type CsvRow,
  type RowsResult,
  validateRows,
} from "../../../src/core/positions/rows.js";
import { writeCsv } from "../../helpers/csv-write.js";

const ASCII = /^[\x20-\x7E]+$/;
const enc = (text: string): Uint8Array => new TextEncoder().encode(text);

/** Every message and hint is printable ASCII: one shared assertion. */
function expectPrintable(errors: CsvProblem[]): void {
  for (const error of errors) {
    expect(error.message).toMatch(ASCII);
    if (error.hint !== undefined) expect(error.hint).toMatch(ASCII);
    expect(error.line).toBeGreaterThanOrEqual(1);
  }
}

function run(csv: string, account = "A"): RowsResult {
  const read = readCsv(enc(csv));
  if (!read.ok) throw new Error(JSON.stringify(read.errors));
  const result = validateRows(read.table, account);
  if (!result.ok) expectPrintable(result.errors);
  return result;
}
function errorsOf(csv: string, account = "A"): CsvProblem[] {
  const result = run(csv, account);
  if (result.ok) throw new Error("expected errors");
  return result.errors;
}
const brief = (errors: CsvProblem[]): [string, number, string | undefined][] =>
  errors.map((e) => [e.code, e.line, e.field]);

const POS = "account,type,isin,quantity,cost_basis,currency\n";
const pos = (quantity: string, costBasis = "1.00", account = "A"): string =>
  `${account},position,X,${quantity},${costBasis},EUR\n`;

describe("validateRows decimals (criteria 2 and 10)", () => {
  it("gives the decimal-comma message for a quoted 12,5 on line 4 (criterion 2)", () => {
    const errors = errorsOf(`${POS}${pos("1")}${pos("2")}${pos('"12,5"')}`);
    expect(brief(errors)).toEqual([["DECIMAL_INVALID", 4, "quantity"]]);
    expect(errors[0]?.message).toBe("decimal comma found");
    expect(errors[0]?.hint).toBe("use '.' as the decimal point");
  });

  it("refuses an unquoted 12,5 at the reader, as a field count (criterion 2)", () => {
    const read = readCsv(enc(`${POS}A,position,X,12,5,1.00,EUR\n`));
    expect(read.ok).toBe(false);
    if (!read.ok)
      expect(read.errors[0]).toMatchObject({ code: "CSV_MALFORMED", line: 2 });
  });

  it("checks the pattern before the sign (criterion 10)", () => {
    const errors = errorsOf(`${POS}${pos('"-1,5"')}${pos("+5")}`);
    expect(brief(errors)).toEqual([
      ["DECIMAL_INVALID", 2, "quantity"],
      ["DECIMAL_INVALID", 3, "quantity"],
    ]);
  });

  it.each([" 12.5", "+5", "=1+1", "1e3", ".5", "5.", "01"])(
    "refuses %j without trimming or evaluating",
    (quantity) => {
      expect(brief(errorsOf(`${POS}${pos(`"${quantity}"`)}`))).toEqual([
        ["DECIMAL_INVALID", 2, "quantity"],
      ]);
    },
  );
});

describe("validateRows account (criterion 3)", () => {
  it("gives one ROW_ACCOUNT_MISMATCH per other-account row", () => {
    const csv =
      POS +
      pos("1", "1", "A") +
      pos("1", "1", "B") +
      pos("1", "1", "A") +
      pos("1", "1", "B");
    expect(brief(errorsOf(csv))).toEqual([
      ["ROW_ACCOUNT_MISMATCH", 3, "account"],
      ["ROW_ACCOUNT_MISMATCH", 5, "account"],
    ]);
  });

  it("compares byte for byte, with no trimming or case folding", () => {
    expect(
      brief(errorsOf(POS + pos("1", "1", "a") + pos("1", "1", " A"))),
    ).toEqual([
      ["ROW_ACCOUNT_MISMATCH", 2, "account"],
      ["ROW_ACCOUNT_MISMATCH", 3, "account"],
    ]);
  });

  it("gives VALUE_MISSING for an empty account", () => {
    expect(brief(errorsOf(POS + pos("1", "1", "")))).toEqual([
      ["VALUE_MISSING", 2, "account"],
    ]);
  });
});

describe("validateRows sign rule (criteria 7 to 9)", () => {
  it("refuses a zero or negative quantity, line by line (criterion 7)", () => {
    const csv = POS + pos("0") + pos("0.00") + pos("-0") + pos("-5");
    const errors = errorsOf(csv);
    expect(brief(errors)).toEqual([
      ["VALUE_INVALID", 2, "quantity"],
      ["VALUE_INVALID", 3, "quantity"],
      ["VALUE_INVALID", 4, "quantity"],
      ["VALUE_INVALID", 5, "quantity"],
    ]);
    for (const error of errors) {
      expect(error.message).toBe("quantity must be greater than 0");
    }
  });

  it("accepts the smallest quantities as the exact string (criterion 7)", () => {
    const tiny = `0.${"0".repeat(400)}1`;
    const result = run(POS + pos("0.000001") + pos(tiny));
    expect(result.ok).toBe(true);
    expect(result.rows.map((r) => r.quantity)).toEqual(["0.000001", tiny]);
  });

  it("accepts a zero cost_basis and refuses a signed one (criterion 8)", () => {
    const result = run(
      POS +
        pos("1", "0") +
        pos("1", "0.00") +
        pos("1", "-0") +
        pos("1", "-1.50"),
    );
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(brief(result.errors)).toEqual([
      ["VALUE_INVALID", 4, "cost_basis"],
      ["VALUE_INVALID", 5, "cost_basis"],
    ]);
    expect(result.rows.map((r) => [r.line, r.cost_basis])).toEqual([
      [2, "0"],
      [3, "0.00"],
    ]);
  });

  it("accepts a cash amount of either sign as written, with no warning (criterion 9)", () => {
    const result = run(
      "account,type,currency,amount\nA,cash,EUR,-250.00\nA,cash,EUR,0\nA,cash,EUR,-0\n",
    );
    expect(result).toEqual({
      ok: true,
      rows: [
        {
          line: 2,
          account: "A",
          type: "cash",
          currency: "EUR",
          amount: "-250.00",
        },
        { line: 3, account: "A", type: "cash", currency: "EUR", amount: "0" },
        { line: 4, account: "A", type: "cash", currency: "EUR", amount: "-0" },
      ],
    });
  });
});

describe("validateRows passing rows (criterion 11)", () => {
  it("returns the rows that passed next to the errors", () => {
    const csv =
      POS + pos("5", "2.5") + pos("0") + pos("7", "0") + pos("1", "1", "B");
    const result = run(csv);
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(brief(result.errors)).toEqual([
      ["VALUE_INVALID", 3, "quantity"],
      ["ROW_ACCOUNT_MISMATCH", 5, "account"],
    ]);
    expect(result.rows).toEqual([
      {
        line: 2,
        account: "A",
        type: "position",
        currency: "EUR",
        isin: "X",
        quantity: "5",
        cost_basis: "2.5",
      },
      {
        line: 4,
        account: "A",
        type: "position",
        currency: "EUR",
        isin: "X",
        quantity: "7",
        cost_basis: "0",
      },
    ]);
  });

  it("returns no rows on a header fault", () => {
    const result = run(
      "account,type,currency,amount,mystery\nA,cash,EUR,1,2\n",
    );
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(brief(result.errors)).toEqual([["COLUMN_UNKNOWN", 1, "mystery"]]);
    expect(result.rows).toEqual([]);
  });
});

describe("validateRows lists every fault", () => {
  it("lists a bad quantity on line 2 and a bad currency on line 6", () => {
    const csv =
      POS +
      pos("x") +
      pos("1") +
      pos("1") +
      pos("1") +
      "A,position,X,1,1,eur\n";
    expect(brief(errorsOf(csv))).toEqual([
      ["DECIMAL_INVALID", 2, "quantity"],
      ["VALUE_INVALID", 6, "currency"],
    ]);
  });

  it("lists two faults of one row in header column order", () => {
    expect(brief(errorsOf(`${POS}A,position,X,x,1,eur\n`))).toEqual([
      ["DECIMAL_INVALID", 2, "quantity"],
      ["VALUE_INVALID", 2, "currency"],
    ]);
    expect(
      brief(
        errorsOf(
          "currency,quantity,cost_basis,isin,type,account\neur,x,1,X,position,A\n",
        ),
      ),
    ).toEqual([
      ["VALUE_INVALID", 2, "currency"],
      ["DECIMAL_INVALID", 2, "quantity"],
    ]);
  });

  it("gives VALUE_MISSING for an empty figure", () => {
    expect(brief(errorsOf(`${POS}A,position,X,,,EUR\n`))).toEqual([
      ["VALUE_MISSING", 2, "quantity"],
      ["VALUE_MISSING", 2, "cost_basis"],
    ]);
  });
});

describe("validateRows header", () => {
  it("names a missing currency column", () => {
    expect(brief(errorsOf("account,type\n"))).toEqual([
      ["COLUMN_MISSING", 1, "currency"],
    ]);
  });

  it("is case-sensitive: Quantity is unknown", () => {
    const errors = errorsOf("account,type,currency,Quantity\n");
    expect(brief(errors)).toEqual([["COLUMN_UNKNOWN", 1, "Quantity"]]);
    expect(errors[0]?.hint).toBe(
      "the columns are account, type, instrument, isin, symbol, quantity, cost_basis, currency, amount",
    );
  });

  it("lists a repeated column once", () => {
    expect(brief(errorsOf("account,type,currency,isin,isin,isin\n"))).toEqual([
      ["COLUMN_DUPLICATE", 1, "isin"],
    ]);
  });

  it("needs no quantity column when every row is cash", () => {
    expect(run("account,type,currency,amount\nA,cash,EUR,1\n").ok).toBe(true);
  });

  it("names a missing quantity column once for position rows", () => {
    const csv =
      "account,type,isin,cost_basis,currency\nA,position,X,1,EUR\nA,position,Y,1,EUR\n";
    expect(brief(errorsOf(csv))).toEqual([["COLUMN_MISSING", 1, "quantity"]]);
  });

  it("names the identifier group as instrument", () => {
    const errors = errorsOf(
      "account,type,quantity,cost_basis,currency\nA,position,1,1,EUR\n",
    );
    expect(brief(errors)).toEqual([["COLUMN_MISSING", 1, "instrument"]]);
    expect(errors[0]?.message).toContain("instrument, isin or symbol");
  });

  it("counts only rows with a valid type: Position gives no COLUMN_MISSING", () => {
    expect(brief(errorsOf("account,type,currency\nA,Position,EUR\n"))).toEqual([
      ["VALUE_INVALID", 2, "type"],
    ]);
  });

  it("gives an empty type cell VALUE_MISSING and a wrong type VALUE_INVALID", () => {
    const head = "account,type,currency,amount\n";
    expect(brief(errorsOf(`${head}A,,EUR,1\n`))).toEqual([
      ["VALUE_MISSING", 2, "type"],
    ]);
    expect(brief(errorsOf(`${head}A,Position,EUR,1\n`))).toEqual([
      ["VALUE_INVALID", 2, "type"],
    ]);
  });

  it("lists an empty type and an empty currency in column order", () => {
    expect(brief(errorsOf("account,type,currency,amount\nA,,,1\n"))).toEqual([
      ["VALUE_MISSING", 2, "type"],
      ["VALUE_MISSING", 2, "currency"],
    ]);
  });

  it("counts no type for an empty type cell: no COLUMN_MISSING quantity", () => {
    expect(brief(errorsOf("account,type,currency\nA,,EUR\n"))).toEqual([
      ["VALUE_MISSING", 2, "type"],
    ]);
  });

  it("accepts a header with no rows", () => {
    expect(run("account,type,currency\n")).toEqual({ ok: true, rows: [] });
  });
});

describe("validateRows cells a type does not use", () => {
  it("refuses a cash row with an isin, and a position row with an amount", () => {
    expect(
      brief(
        errorsOf(
          "account,type,isin,quantity,cost_basis,currency,amount\nA,cash,X,,,EUR,1\nA,position,X,1,1,EUR,1\n",
        ),
      ),
    ).toEqual([
      ["VALUE_INVALID", 2, "isin"],
      ["VALUE_INVALID", 3, "amount"],
    ]);
  });

  it("refuses a position row with no identifier, at the first identifier column", () => {
    expect(
      brief(
        errorsOf(
          "account,type,isin,symbol,quantity,cost_basis,currency\nA,position,,,1,1,EUR\n",
        ),
      ),
    ).toEqual([["VALUE_MISSING", 2, "instrument"]]);
  });

  it("gives only the account, type and currency checks to a row with a bad type", () => {
    expect(
      brief(
        errorsOf(
          "account,type,isin,quantity,cost_basis,currency,amount\nA,Cash,,x,x,eur,x\n",
        ),
      ),
    ).toEqual([
      ["VALUE_INVALID", 2, "type"],
      ["VALUE_INVALID", 2, "currency"],
    ]);
  });

  it("refuses a currency that is not three capital letters", () => {
    expect(
      brief(
        errorsOf(
          `${POS}A,position,X,1,1,EU\nA,position,X,1,1,EURO\nA,position,X,1,1,\n`,
        ),
      ),
    ).toEqual([
      ["VALUE_INVALID", 2, "currency"],
      ["VALUE_INVALID", 3, "currency"],
      ["VALUE_MISSING", 4, "currency"],
    ]);
  });
});

describe("validateRows untrusted content (NFR-14, QE N1/N2)", () => {
  it("returns a formula symbol exactly", () => {
    const symbol = '=HYPERLINK("x")';
    const result = run(
      `account,type,symbol,quantity,cost_basis,currency\nA,position,"=HYPERLINK(""x"")",1,1,EUR\n`,
    );
    expect(result.ok && result.rows[0]?.symbol).toBe(symbol);
  });

  it("keeps control and bidi characters in a row value, exactly", () => {
    const symbol = "\u001b\u009b\u202e\u2028x";
    const table: CsvTable = {
      header: [
        "account",
        "type",
        "symbol",
        "quantity",
        "cost_basis",
        "currency",
      ],
      records: [
        { line: 2, fields: ["A", "position", symbol, "1", "1", "EUR"] },
      ],
    };
    const result = validateRows(table, "A");
    expect(result.ok && result.rows[0]?.symbol).toBe(symbol);
  });

  it("echoes an unknown header name exactly, with printable ASCII text around it", () => {
    const name = "\u009b31m\u202eevil\u0000";
    const result = validateRows(
      { header: ["account", "type", "currency", name], records: [] },
      "A",
    );
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.errors).toHaveLength(1);
    expect(result.errors[0]?.field).toBe(name);
    expectPrintable(result.errors);
  });
});

describe("validateRows never throws", () => {
  it("copes with records shorter or longer than the header", () => {
    const table: CsvTable = {
      header: ["account", "type", "currency"],
      records: [
        { line: 2, fields: [] },
        { line: 3, fields: ["A", "cash", "EUR", "extra", "more"] },
      ],
    };
    const result = validateRows(table, "A");
    expect(result.ok).toBe(false);
    expect(result.rows.map((r) => r.line)).toEqual([]);
  });
});

// Criterion 4: any valid table written as CSV reads back equal.
describe("round trip (criterion 4)", () => {
  const ACCOUNT = "ACC-1";
  const unsigned = fc
    .tuple(
      fc.oneof(
        fc.constant("0"),
        fc
          .tuple(
            fc.constantFrom(..."123456789"),
            fc.string({ unit: fc.constantFrom(..."0123456789"), maxLength: 8 }),
          )
          .map(([head, tail]) => head + tail),
      ),
      fc.option(
        fc.string({
          unit: fc.constantFrom(..."0123456789"),
          minLength: 1,
          maxLength: 8,
        }),
        { nil: undefined },
      ),
    )
    .map(([whole, fraction]) =>
      fraction === undefined ? whole : `${whole}.${fraction}`,
    );
  const quantity = unsigned.filter((v) => !/^0(\.0+)?$/.test(v));
  const amount = fc
    .tuple(fc.boolean(), unsigned)
    .map(([negative, value]) => (negative ? `-${value}` : value));
  const identifier = fc
    .tuple(
      fc.constantFrom("", "=", "+", "-", "@"),
      fc.array(
        fc.oneof(
          fc.string({ maxLength: 5 }),
          fc.constantFrom(",", '"', "\n", "\r\n", "\r", " ", "\u{1F600}", "é"),
        ),
        { maxLength: 6 },
      ),
    )
    .map(([lead, parts]) => `${lead}${parts.join("")}x`);
  const currency = fc.string({
    unit: fc.constantFrom(..."ABCDEFGHIJKLMNOPQRSTUVWXYZ"),
    minLength: 3,
    maxLength: 3,
  });
  const idColumns = fc.subarray(["instrument", "isin", "symbol"], {
    minLength: 1,
  });

  const positionRow = (
    ids: string[],
  ): fc.Arbitrary<Record<string, string | undefined>> =>
    fc
      .tuple(
        fc
          .array(fc.option(identifier, { nil: undefined }), {
            minLength: ids.length,
            maxLength: ids.length,
          })
          .filter((values) => values.some((v) => v !== undefined)),
        quantity,
        unsigned,
        currency,
      )
      .map(([values, q, cost, cur]) => {
        const row: Record<string, string | undefined> = {
          account: ACCOUNT,
          type: "position",
          quantity: q,
          cost_basis: cost,
          currency: cur,
        };
        ids.forEach((id, at) => {
          row[id] = values[at];
        });
        return row;
      });
  const cashRow: fc.Arbitrary<Record<string, string | undefined>> = fc
    .tuple(amount, currency)
    .map(([amt, cur]) => ({
      account: ACCOUNT,
      type: "cash",
      amount: amt,
      currency: cur,
    }));

  const table = idColumns.chain((ids) =>
    fc
      .tuple(
        fc.array(fc.oneof(positionRow(ids), cashRow), { maxLength: 6 }),
        fc.record({
          bom: fc.boolean(),
          crlf: fc.boolean(),
          finalBreak: fc.boolean(),
          quoteAll: fc.boolean(),
        }),
      )
      .chain(([rows, options]) => {
        const columns = ["account", "type", "currency"];
        if (rows.some((r) => r.type === "position")) {
          columns.push("quantity", "cost_basis", ...ids);
        }
        if (rows.some((r) => r.type === "cash")) columns.push("amount");
        return fc
          .shuffledSubarray(columns, {
            minLength: columns.length,
            maxLength: columns.length,
          })
          .map((header) => ({ header, rows, options }));
      }),
  );

  it("reads back and validates to the generated rows, 1000 cases", () => {
    fc.assert(
      fc.property(table, ({ header, rows, options }) => {
        const read = readCsv(writeCsv(header, rows, options));
        expect(read.ok).toBe(true);
        if (!read.ok) return;
        const result = validateRows(read.table, ACCOUNT);
        expect(result.ok).toBe(true);
        // Line of a record: the header is line 1; each record adds its own line
        // plus the line breaks embedded in its fields.
        let line = 2;
        const expected: CsvRow[] = rows.map((row) => {
          const out: Record<string, unknown> = { line };
          for (const name of header) {
            const value = row[name];
            if (value !== undefined) out[name] = value;
          }
          line +=
            1 +
            header.reduce(
              (n, name) => n + (row[name]?.split("\n").length ?? 1) - 1,
              0,
            );
          return out as unknown as CsvRow;
        });
        expect(result.rows).toEqual(expected);
      }),
      { numRuns: 1000 },
    );
  });
});
