import fc from "fast-check";
import { describe, expect, it } from "vitest";
import {
  type CsvProblem,
  type CsvTable,
  readCsv,
} from "../../../src/core/positions/csv.js";

const enc = (text: string): Uint8Array => new TextEncoder().encode(text);
const bytesOf = (...parts: (string | number[])[]): Uint8Array =>
  Uint8Array.from(
    parts.flatMap((p) => (typeof p === "string" ? [...enc(p)] : p)),
  );
const ASCII = /^[\x20-\x7E]+$/;

function errorsOf(bytes: Uint8Array): CsvProblem[] {
  const result = readCsv(bytes);
  if (result.ok) throw new Error("expected errors");
  return result.errors;
}
function tableOf(input: string | Uint8Array): CsvTable {
  const result = readCsv(typeof input === "string" ? enc(input) : input);
  if (!result.ok) throw new Error(JSON.stringify(result.errors));
  return result.table;
}
const brief = (errors: CsvProblem[]): [string, number][] =>
  errors.map((e) => [e.code, e.line]);

describe("readCsv separator (criterion 1)", () => {
  const semi = "account;type;isin;quantity\nA;position;X;1\n";

  it("refuses a semicolon file at line 1, naming the separator", () => {
    const errors = errorsOf(enc(semi));
    expect(brief(errors)).toEqual([["CSV_SEPARATOR_UNSUPPORTED", 1]]);
    expect(errors[0]?.message).toContain(";");
    expect(errors[0]?.hint).toBe(
      "export with ',' as separator and '.' as decimal point",
    );
    expect(errors[0]).not.toHaveProperty("field");
  });

  it("refuses it behind a BOM", () => {
    expect(brief(errorsOf(enc(`\u{FEFF}${semi}`)))).toEqual([
      ["CSV_SEPARATOR_UNSUPPORTED", 1],
    ]);
  });

  it("refuses a quoted semicolon header, which has a syntax fault", () => {
    expect(
      brief(errorsOf(enc('"account";"type";"currency"\nA;b;c\n'))),
    ).toEqual([["CSV_SEPARATOR_UNSUPPORTED", 1]]);
  });

  it("does not refuse a header that holds a comma and a semicolon", () => {
    expect(tableOf("account,type;x,currency\n").header).toEqual([
      "account",
      "type;x",
      "currency",
    ]);
  });
});

describe("readCsv encoding (criteria 5 and 6)", () => {
  const hint = "export the file as UTF-8";

  it("reports the line of a 0xFF byte and does not throw (criterion 5)", () => {
    const bytes = bytesOf("a,b\n1,2\n", [0xff], ",x\n3,4\n");
    const errors = errorsOf(bytes);
    expect(errors).toHaveLength(1);
    expect(errors[0]).toMatchObject({
      code: "CSV_ENCODING_UNSUPPORTED",
      line: 3,
      hint,
    });
    expect(errors[0]).not.toHaveProperty("field");
  });

  it("refuses a UTF-16 LE export at line 1 (criterion 5)", () => {
    const utf16 = Uint8Array.from([
      0xff, 0xfe, 0x61, 0, 0x2c, 0, 0x62, 0, 10, 0,
    ]);
    expect(brief(errorsOf(utf16))).toEqual([["CSV_ENCODING_UNSUPPORTED", 1]]);
  });

  it("puts encoding before the separator (criterion 6)", () => {
    const bytes = bytesOf("a;b\n1;2\n", [0xff], ";x\n");
    expect(brief(errorsOf(bytes))).toEqual([["CSV_ENCODING_UNSUPPORTED", 3]]);
  });

  it("puts the separator before syntax (criterion 6)", () => {
    expect(brief(errorsOf(enc('a;b\n"1;2\n3;4\n')))).toEqual([
      ["CSV_SEPARATOR_UNSUPPORTED", 1],
    ]);
  });

  it.each([
    [
      "a truncated sequence before LF",
      bytesOf("a,b\n1,", [0xc3], "\n2,3\n"),
      2,
    ],
    ["an overlong C0 AF", bytesOf("a,b\n1,2\n3,4\n5,", [0xc0, 0xaf], "\n"), 4],
    [
      "a surrogate ED A0 80",
      bytesOf("a,b\n1,2\n3,4\n5,", [0xed, 0xa0, 0x80], "\n"),
      4,
    ],
    [
      "0xFF inside a quoted field on line 3",
      bytesOf('a,b\n"x\n', [0xff], '",2\n'),
      3,
    ],
  ])("names the physical line for %s", (_name, bytes, line) => {
    expect(brief(errorsOf(bytes))).toEqual([
      ["CSV_ENCODING_UNSUPPORTED", line],
    ]);
  });

  it("reports only the encoding error when a syntax fault is also present", () => {
    const bytes = bytesOf('a,b\n"open,1\n', [0xff], "\n");
    expect(brief(errorsOf(bytes))).toEqual([["CSV_ENCODING_UNSUPPORTED", 3]]);
  });
});

describe("readCsv NUL and BOM-less UTF-16 (ADR-0026)", () => {
  const only = (bytes: Uint8Array, line: number): void => {
    const errors = errorsOf(bytes);
    expect(brief(errors)).toEqual([["CSV_ENCODING_UNSUPPORTED", line]]);
    expect(errors[0]).toMatchObject({ hint: "export the file as UTF-8" });
    expect(errors[0]).not.toHaveProperty("field");
  };
  const utf16 = (text: string, bigEndian: boolean): Uint8Array =>
    Uint8Array.from(
      [...text].flatMap((c) =>
        bigEndian ? [0, c.charCodeAt(0)] : [c.charCodeAt(0), 0],
      ),
    );

  it("refuses UTF-16 LE without a BOM at line 1", () => {
    only(utf16("account,type\n", false), 1);
  });

  it("refuses UTF-16 BE without a BOM at line 1", () => {
    only(utf16("account,type\n", true), 1);
  });

  it("names the line of a NUL byte", () => {
    only(bytesOf("a,b\n1,2\n3,", [0], "\n5,6\n"), 3);
  });

  it("names the first bad line when NUL comes before an invalid byte", () => {
    only(bytesOf("a,b\n1,", [0], "\n3,4\n5,", [0xff], "\n"), 2);
  });

  it("names the first bad line when an invalid byte comes before NUL", () => {
    only(bytesOf("a,b\n1,", [0xff], "\n3,", [0], "\n"), 2);
  });

  it("names the physical line of a NUL inside a quoted field", () => {
    only(bytesOf('a,b\n"x\ny', [0], 'z",2\n'), 3);
  });

  it("reports only the encoding error for a ';' header with a NUL on line 2", () => {
    only(bytesOf("a;b\n1;", [0], "\n"), 2);
  });

  it("keeps other control characters as cell text", () => {
    expect(
      tableOf("a,b\n\u0001\u007f\u0085,\u202e\n").records[0]?.fields,
    ).toEqual(["\u0001\u007f\u0085", "\u202e"]);
  });
});

describe("readCsv BOM and line endings", () => {
  it("strips exactly one leading BOM", () => {
    expect(tableOf("\u{FEFF}account,type\n").header[0]).toBe("account");
    expect(tableOf("\u{FEFF}\u{FEFF}account,type\n").header[0]).toBe(
      "\u{FEFF}account",
    );
  });

  it("reads LF, CRLF and mixed endings, with or without a final break, as one table", () => {
    const expected = tableOf("a,b\n1,2\n3,4\n");
    for (const input of [
      "a,b\r\n1,2\r\n3,4\r\n",
      "a,b\n1,2\r\n3,4\n",
      "a,b\n1,2\n3,4",
      "a,b\r\n1,2\r\n3,4",
    ]) {
      expect(tableOf(input)).toEqual(expected);
    }
    expect(expected.records.map((r) => r.line)).toEqual([2, 3]);
  });

  it("reads a header with no records", () => {
    expect(tableOf("a,b\n")).toEqual({ header: ["a", "b"], records: [] });
  });
});

describe("readCsv quoting", () => {
  it("keeps commas, doubled quotes and line breaks inside quotes", () => {
    const table = tableOf('a,b\n"x,""y""\nz",2\nq,3\n');
    expect(table.records).toEqual([
      { line: 2, fields: ['x,"y"\nz', "2"] },
      { line: 4, fields: ["q", "3"] },
    ]);
  });

  it("keeps a CRLF inside quotes as CRLF", () => {
    expect(tableOf('a,b\n"x\r\ny",2\r\n').records[0]?.fields[0]).toBe("x\r\ny");
  });

  it("reads an empty last field after a trailing comma", () => {
    expect(tableOf("a,b\n1,\n").records[0]?.fields).toEqual(["1", ""]);
  });
});

describe("readCsv syntax faults", () => {
  it.each([
    ["an unterminated quote opening on line 3", 'a,b\n1,2\n"x,3\n4,5\n', 3],
    ["a quote inside an unquoted field on line 2", 'a,b\nab"c,2\n', 2],
    ["text after a closing quote on line 2", 'a,b\n"ab"c,2\n', 2],
    ["a lone CR outside quotes on line 2", "a,b\n1\r2,3\n", 2],
    ["a lone CR at the end", "a,b\n1,2\r", 2],
    ["a blank line 3", "a,b\n1,2\n\n3,4\n", 3],
    ["a blank CRLF line 3", "a,b\r\n1,2\r\n\r\n3,4\r\n", 3],
    ["a blank line at the end", "a,b\n1,2\n\n", 3],
    ["an empty file", "", 1],
    ["a BOM alone", "\u{FEFF}", 1],
    ["a bad header", 'a,"b\n', 1],
  ])("gives one CSV_MALFORMED for %s", (_name, input, line) => {
    expect(brief(errorsOf(enc(input)))).toEqual([["CSV_MALFORMED", line]]);
  });

  it("lists every record whose field count differs from the header", () => {
    const errors = errorsOf(
      enc("a,b,c,d\n1,2,3\n1,2,3,4\n1,2,3,4\n1,2,3,4,5\n"),
    );
    expect(brief(errors)).toEqual([
      ["CSV_MALFORMED", 2],
      ["CSV_MALFORMED", 5],
    ]);
    expect(errors[0]?.message).toBe("expected 4 fields, found 3");
    expect(errors[1]?.message).toBe("expected 4 fields, found 5");
  });

  it("lists the counts found before a syntax fault, then the fault", () => {
    expect(brief(errorsOf(enc('a,b\n1\n2,3\n"4,5\n')))).toEqual([
      ["CSV_MALFORMED", 2],
      ["CSV_MALFORMED", 4],
    ]);
  });
});

describe("readCsv formula cells (NFR-14)", () => {
  it("returns cells starting with = + - @ as the exact strings", () => {
    const cells = ["=SUM(A1)", "+1", "-1", "@x", '=HYPERLINK("http://x")'];
    const quoted = cells.map((c) => `"${c.replaceAll('"', '""')}"`).join(",");
    const table = tableOf(`a,b,c,d,e\n${quoted}\n`);
    expect(table.records[0]?.fields).toEqual(cells);
  });
});

describe("readCsv hostile input", () => {
  it("reads a quoted field of 1,000,000 characters", () => {
    const big = "x".repeat(1_000_000);
    expect(tableOf(`a,b\n"${big}",2\n`).records[0]?.fields[0]).toBe(big);
  }, 5_000);

  it("reads 100,000 records", () => {
    const rows = Array.from({ length: 100_000 }, (_, k) => `${String(k)},x`);
    const table = tableOf(`a,b\n${rows.join("\n")}\n`);
    expect(table.records).toHaveLength(100_000);
    expect(table.records[99_999]?.line).toBe(100_001);
  }, 5_000);

  it("reads 200,000 doubled quotes as 200,000 quotes", () => {
    const text = `a\n"${'""'.repeat(200_000)}"\n`;
    expect(tableOf(text).records[0]?.fields[0]).toBe('"'.repeat(200_000));
  }, 5_000);

  it("refuses 1,000,000 bytes of 0x80 at line 1", () => {
    expect(brief(errorsOf(new Uint8Array(1_000_000).fill(0x80)))).toEqual([
      ["CSV_ENCODING_UNSUPPORTED", 1],
    ]);
  });
});

describe("readCsv never throws (property)", () => {
  it("returns a table or errors with line >= 1 and ASCII text, for any bytes", () => {
    fc.assert(
      fc.property(fc.uint8Array({ maxLength: 200 }), (bytes) => {
        const result = readCsv(bytes);
        if (result.ok) return;
        expect(result.errors.length).toBeGreaterThan(0);
        for (const error of result.errors) {
          expect(error.line).toBeGreaterThanOrEqual(1);
          expect(error.message).toMatch(ASCII);
          if (error.hint !== undefined) expect(error.hint).toMatch(ASCII);
          expect(error).not.toHaveProperty("field");
        }
      }),
      { numRuns: 1000 },
    );
  });

  it("holds for text built from CSV punctuation, which reaches the tokeniser", () => {
    const piece = fc.constantFrom(
      "a",
      ",",
      '"',
      "\n",
      "\r",
      ";",
      "1",
      "\u{FEFF}",
    );
    fc.assert(
      fc.property(fc.array(piece, { maxLength: 60 }), (parts) => {
        const result = readCsv(enc(parts.join("")));
        if (result.ok) return;
        for (const error of result.errors) {
          expect(error.line).toBeGreaterThanOrEqual(1);
          expect(error.message).toMatch(ASCII);
        }
      }),
      { numRuns: 1000 },
    );
  });
});
