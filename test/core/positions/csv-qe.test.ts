// QE/E2E cases for CAP-016 readCsv: encoding, separator and RFC 4180 edges the
// engineer's suite does not pin, plus a differential property against an
// independent char-by-char reference tokeniser.
import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { type CsvProblem, readCsv } from "../../../src/core/positions/csv.js";

const enc = (text: string): Uint8Array => new TextEncoder().encode(text);
const bytesOf = (...parts: (string | number[])[]): Uint8Array =>
  Uint8Array.from(
    parts.flatMap((p) => (typeof p === "string" ? [...enc(p)] : p)),
  );
const brief = (input: Uint8Array): [string, number][] | "ok" => {
  const result = readCsv(input);
  return result.ok
    ? "ok"
    : result.errors.map((e: CsvProblem) => [e.code, e.line]);
};

describe("CAP-016 QE: encoding edges (criterion 5)", () => {
  it.each([
    [
      "an overlong 3-byte E0 80 AF on line 2",
      bytesOf("a,b\n1,", [0xe0, 0x80, 0xaf], "\n"),
      2,
    ],
    [
      "an overlong 4-byte F0 80 80 AF on line 1",
      bytesOf("a", [0xf0, 0x80, 0x80, 0xaf], ",b\n"),
      1,
    ],
    [
      "a code point above U+10FFFF on line 3",
      bytesOf("a,b\n1,2\n", [0xf4, 0x90, 0x80, 0x80], ",3\n"),
      3,
    ],
    [
      "a lone low surrogate ED B0 80 on line 2",
      bytesOf("a,b\n", [0xed, 0xb0, 0x80], ",1\n"),
      2,
    ],
    [
      "a CESU-8 surrogate pair on line 2",
      bytesOf("a,b\n", [0xed, 0xa0, 0xbd, 0xed, 0xb8, 0x80], ",1\n"),
      2,
    ],
    [
      "a sequence truncated at end of file, no final LF",
      bytesOf("a,b\n1,2\n3,", [0xe2, 0x82]),
      3,
    ],
    [
      "a sequence split by an LF",
      bytesOf("a,b\n1,", [0xe2], "\n", [0x82, 0xac], ",x\n"),
      2,
    ],
    ["a bare continuation byte first", bytesOf([0x80], "a,b\n"), 1],
    [
      "a 5-byte lead F8 on line 2",
      bytesOf("a,b\n", [0xf8, 0x88, 0x80, 0x80, 0x80], ",1\n"),
      2,
    ],
    ["a C1 BF lead on line 2", bytesOf("a,b\n", [0xc1, 0xbf], ",1\n"), 2],
    [
      "a UTF-16 BE BOM",
      bytesOf([0xfe, 0xff, 0, 0x61, 0, 0x2c, 0, 0x62, 0, 10]),
      1,
    ],
    ["a UTF-32 LE BOM", bytesOf([0xff, 0xfe, 0, 0, 0x61, 0, 0, 0]), 1],
    ["a partial BOM EF BB", bytesOf([0xef, 0xbb], "a\n"), 1],
    ["a BOM followed by 0xFF", bytesOf([0xef, 0xbb, 0xbf, 0xff], "a\n"), 1],
    [
      "0xFF on line 3 of a CRLF file",
      bytesOf("a,b\r\n1,2\r\n", [0xff], ",3\r\n"),
      3,
    ],
  ])("names the physical line for %s", (_name, input, line) => {
    expect(brief(input)).toEqual([["CSV_ENCODING_UNSUPPORTED", line]]);
  });

  it("keeps a mid-file BOM and U+FFFE as text (valid UTF-8)", () => {
    const result = readCsv(
      bytesOf(
        "account,b\n",
        [0xef, 0xbb, 0xbf],
        "x,",
        [0xef, 0xbf, 0xbe],
        "\n",
      ),
    );
    expect(result).toEqual({
      ok: true,
      table: {
        header: ["account", "b"],
        records: [{ line: 2, fields: ["\u{FEFF}x", "\u{FFFE}"] }],
      },
    });
  });

  it("refuses a BOM-less UTF-16 LE file, without throwing (code open to the Architect)", () => {
    const result = readCsv(bytesOf([0x61, 0, 0x2c, 0, 0x62, 0, 10, 0]));
    expect(result.ok).toBe(false);
  });
});

describe("CAP-016 QE: separator edges (criterion 1)", () => {
  it.each([
    ["a semicolon header with no rows", "account;type\n"],
    ["a header that is only ';'", ";\n"],
    ["a quoted single header field holding ';'", '"a;b"\n"1;2"\n'],
    ["a semicolon header with an unterminated quote", '"account;type\nA;b\n'],
    ["a semicolon header with a lone CR", "account;type\rx\n"],
  ])("refuses %s at line 1", (_name, text) => {
    expect(brief(enc(text))).toEqual([["CSV_SEPARATOR_UNSUPPORTED", 1]]);
  });

  it("reads a tab-separated file as one column; no separator code (dropped)", () => {
    const result = readCsv(enc("account\ttype\nA\tcash\n"));
    expect(result.ok && result.table.header).toEqual(["account\ttype"]);
  });

  it("gives CSV_MALFORMED, not a separator error, to a header fault with no ';'", () => {
    expect(brief(enc('"account,type\n'))).toEqual([["CSV_MALFORMED", 1]]);
  });
});

describe("CAP-016 QE: RFC 4180 edges", () => {
  it.each([
    ["a space before an opening quote", 'a,b\n1, "x"\n', 2],
    ["a space after a closing quote", 'a,b\n1,"x" \n', 2],
    ["two final CRLF", "a,b\r\n1,2\r\n\r\n", 3],
    ["a blank first line", "\na,b\n", 1],
    ["a CRLF blank first line", "\r\na,b\n", 1],
    ["a lone LF", "\n", 1],
    ["a BOM then LF", "\u{FEFF}\n", 1],
    ["CR-only line breaks", "a,b\r1,2\r", 1],
    ["a lone CR in the header", "a\rb,c\n", 1],
  ])("gives one CSV_MALFORMED for %s", (_name, text, line) => {
    expect(brief(enc(text))).toEqual([["CSV_MALFORMED", line]]);
  });

  it.each([
    ["a quoted last field with no final break", 'a,b\n1,"2"', [["1", "2"]]],
    ["a quoted field closing at EOF after an LF", 'a\n"x\n"', [["x\n"]]],
    ["a lone CR inside quotes", 'a\n"x\ry"\n', [["x\ry"]]],
    ["a whitespace-only field", "a\n \n", [[" "]]],
    ["quoted empty fields", 'a,b\n"",""\n', [["", ""]]],
  ])("reads %s", (_name, text, fields) => {
    const result = readCsv(enc(text));
    expect(result.ok && result.table.records.map((r) => r.fields)).toEqual(
      fields,
    );
  });

  it("counts lines through doubled quotes and embedded LFs", () => {
    const result = readCsv(enc('a\n"x\n""\n"\nq\n'));
    expect(result.ok && result.table.records).toEqual([
      { line: 2, fields: ['x\n"\n'] },
      { line: 5, fields: ["q"] },
    ]);
  });
});

/** Independent reference: one code unit at a time, string concatenation. */
function reference(input: string):
  | {
      ok: true;
      header: string[];
      records: { line: number; fields: string[] }[];
    }
  | { ok: false; lines: number[] } {
  const text = input.charCodeAt(0) === 0xfeff ? input.slice(1) : input;
  if (text.length === 0) return { ok: false, lines: [1] };
  const records: { line: number; fields: string[] }[] = [];
  const n = text.length;
  let i = 0;
  let line = 1;
  let fault: number | undefined;
  const isEnd = (c: string | undefined): boolean =>
    c === "," || c === "\n" || c === "\r";
  outer: while (i < n) {
    const start = line;
    if (text[i] === "\n" || (text[i] === "\r" && text[i + 1] === "\n")) {
      fault = start;
      break;
    }
    const fields: string[] = [];
    for (;;) {
      let field = "";
      if (text[i] === '"') {
        i += 1;
        for (;;) {
          if (i >= n) {
            fault = start;
            break outer;
          }
          const c = text[i];
          if (c === '"') {
            if (text[i + 1] === '"') {
              field += '"';
              i += 2;
              continue;
            }
            i += 1;
            break;
          }
          if (c === "\n") line += 1;
          field += c;
          i += 1;
        }
        if (i < n && !isEnd(text[i])) {
          fault = start;
          break outer;
        }
      } else {
        while (i < n && !isEnd(text[i])) {
          if (text[i] === '"') {
            fault = start;
            break outer;
          }
          field += text[i];
          i += 1;
        }
      }
      fields.push(field);
      if (i < n && text[i] === ",") {
        i += 1;
        continue;
      }
      if (i < n && text[i] === "\r") {
        if (text[i + 1] !== "\n") {
          fault = start;
          break outer;
        }
        i += 1;
      }
      if (i < n) {
        i += 1;
        line += 1;
      }
      break;
    }
    records.push({ line: start, fields });
  }
  const [header, ...body] = records;
  if (header === undefined) return { ok: false, lines: [fault ?? 1] };
  const lines = body
    .filter((r) => r.fields.length !== header.fields.length)
    .map((r) => r.line);
  if (fault !== undefined) lines.push(fault);
  return lines.length > 0
    ? { ok: false, lines }
    : { ok: true, header: header.fields, records: body };
}

describe("CAP-016 QE: differential property against a reference tokeniser", () => {
  it("agrees on tables and error lines for CSV punctuation (no ';'), 1000 cases", () => {
    const piece = fc.constantFrom(
      "a",
      "b",
      "1",
      " ",
      ",",
      '"',
      '""',
      "\n",
      "\r\n",
      "\r",
      "\u{FEFF}",
      "\u{1F600}",
      "\u0000",
    );
    fc.assert(
      fc.property(fc.array(piece, { maxLength: 50 }), (parts) => {
        const text = parts.join("");
        const got = readCsv(enc(text));
        const nul = text.indexOf("\u0000");
        if (nul !== -1) {
          // ADR-0026: a NUL byte refuses the file at its physical line.
          const line = text.slice(0, nul).split("\n").length;
          expect(got).toMatchObject({
            ok: false,
            errors: [{ code: "CSV_ENCODING_UNSUPPORTED", line }],
          });
          return;
        }
        const want = reference(text);
        if (want.ok) {
          expect(got).toEqual({
            ok: true,
            table: { header: want.header, records: want.records },
          });
        } else {
          expect(got.ok).toBe(false);
          if (!got.ok) {
            expect(got.errors.map((e) => [e.code, e.line])).toEqual(
              want.lines.map((l) => ["CSV_MALFORMED", l]),
            );
          }
        }
      }),
      { numRuns: 1000 },
    );
  });
});
