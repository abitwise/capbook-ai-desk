// Strict RFC 4180 reader for broker CSV files (CAP-016, ADR-0006, ADR-0026).
// The file is untrusted: the reader never throws, never guesses, and never alters a
// cell (NFR-14, NFR-10). Messages and hints are fixed ASCII text that carries only
// line numbers and field counts, never cell content.

export type CsvCode =
  | "CSV_ENCODING_UNSUPPORTED"
  | "CSV_SEPARATOR_UNSUPPORTED"
  | "CSV_MALFORMED"
  | "COLUMN_MISSING"
  | "COLUMN_UNKNOWN"
  | "COLUMN_DUPLICATE"
  | "DECIMAL_INVALID"
  | "VALUE_MISSING"
  | "VALUE_INVALID"
  | "ROW_ACCOUNT_MISMATCH";

export interface CsvProblem {
  code: CsvCode;
  message: string;
  /** 1-based physical line (a line ends at LF). */
  line: number;
  field?: string;
  hint?: string;
}

export interface CsvTable {
  header: string[];
  /** Records after the header; `line` is the line where the record starts. */
  records: { line: number; fields: string[] }[];
}

export type CsvReadResult =
  { ok: true; table: CsvTable } | { ok: false; errors: CsvProblem[] };

const NUL = 0x00;
const LF = 0x0a;
const CR = 0x0d;
const QUOTE = 0x22;
const COMMA = 0x2c;
const BOM = 0xfeff;

interface RawRecord {
  line: number;
  fields: string[];
}

interface Tokens {
  records: RawRecord[];
  /** A syntax fault: the tokeniser stops there. */
  fault?: { line: number; message: string };
}

/** Counts LF in `text[from, to)`. It reads nothing at or after `to`, so it stays linear. */
function countLf(text: string, from: number, to: number): number {
  let n = 0;
  for (let i = from; i < to; i += 1) {
    if (text.charCodeAt(i) === LF) n += 1;
  }
  return n;
}

/**
 * Single pass over code units, no backtracking. Reads at most `limit` records and
 * stops at the first syntax fault. A record's line is the line where it starts.
 */
function tokenise(text: string, limit: number): Tokens {
  const records: RawRecord[] = [];
  const n = text.length;
  let i = 0;
  let line = 1;
  while (i < n && records.length < limit) {
    const recordLine = line;
    const fault = (message: string): Tokens => ({
      records,
      fault: { line: recordLine, message },
    });
    const first = text.charCodeAt(i);
    if (first === LF || (first === CR && text.charCodeAt(i + 1) === LF)) {
      return fault("blank line");
    }
    const fields: string[] = [];
    for (;;) {
      let field: string;
      if (text.charCodeAt(i) === QUOTE) {
        const parts: string[] = [];
        let from = i + 1;
        for (;;) {
          const q = text.indexOf('"', from);
          if (q === -1) return fault("unterminated quoted field");
          parts.push(text.slice(from, q));
          line += countLf(text, from, q);
          if (text.charCodeAt(q + 1) === QUOTE) {
            parts.push('"');
            from = q + 2;
          } else {
            i = q + 1;
            break;
          }
        }
        field = parts.join("");
        const after = text.charCodeAt(i);
        if (i < n && after !== COMMA && after !== LF && after !== CR) {
          return fault("text after the closing quote of a field");
        }
      } else {
        const start = i;
        while (i < n) {
          const c = text.charCodeAt(i);
          if (c === COMMA || c === LF || c === CR) break;
          if (c === QUOTE) return fault("quote inside an unquoted field");
          i += 1;
        }
        field = text.slice(start, i);
      }
      fields.push(field);
      const end = text.charCodeAt(i);
      if (i < n && end === COMMA) {
        i += 1;
        continue;
      }
      if (i < n && end === CR) {
        if (text.charCodeAt(i + 1) !== LF) {
          return fault("lone CR outside quotes");
        }
        i += 1;
      }
      if (i < n) {
        i += 1; // the LF
        line += 1;
      }
      break;
    }
    records.push({ line: recordLine, fields });
  }
  return { records };
}

function problem(
  code: CsvCode,
  message: string,
  line: number,
  hint?: string,
): CsvProblem {
  return hint === undefined
    ? { code, message, line }
    : { code, message, line, hint };
}

/**
 * Line of the first piece, split at LF, that is not UTF-8 or holds a NUL byte. LF
 * never occurs inside a multibyte sequence, so the first failing piece holds the
 * first bad byte.
 */
function firstBadLine(
  bytes: Uint8Array,
  decoder: InstanceType<typeof TextDecoder>,
): number {
  let start = 0;
  for (let line = 1; start <= bytes.length; line += 1) {
    const at = bytes.indexOf(LF, start);
    const end = at === -1 ? bytes.length : at;
    const piece = bytes.subarray(start, end);
    if (piece.indexOf(NUL) !== -1) return line;
    try {
      decoder.decode(piece);
    } catch {
      return line;
    }
    start = end + 1;
  }
  return 1;
}

/**
 * True when the header is a semicolon export. Either it reads as one field that
 * holds `;`, or (Tech Lead default) it has a syntax fault and its first physical
 * line holds `;` and no `,`, as in `"account";"type"`.
 */
function isSemicolonHeader(text: string, head: Tokens): boolean {
  const record = head.records[0];
  if (record !== undefined) {
    return (
      record.fields.length === 1 && record.fields[0]?.includes(";") === true
    );
  }
  const lf = text.indexOf("\n");
  const firstLine = lf === -1 ? text : text.slice(0, lf);
  return firstLine.includes(";") && !firstLine.includes(",");
}

/**
 * Reads a CSV file. The stages run in this order and the stage stops at its first
 * fault: encoding (whole file), separator, then RFC 4180 syntax. Field-count
 * mismatches are the exception: every such record is listed.
 */
export function readCsv(bytes: Uint8Array): CsvReadResult {
  const decoder = new TextDecoder("utf-8", { fatal: true, ignoreBOM: true });
  let text: string | undefined;
  try {
    text = decoder.decode(bytes);
  } catch {
    text = undefined;
  }
  if (text === undefined || bytes.indexOf(NUL) !== -1) {
    return {
      ok: false,
      errors: [
        problem(
          "CSV_ENCODING_UNSUPPORTED",
          "the file is not valid UTF-8 text",
          firstBadLine(bytes, decoder),
          "export the file as UTF-8",
        ),
      ],
    };
  }
  if (text.charCodeAt(0) === BOM) text = text.slice(1);
  if (text.length === 0) {
    return {
      ok: false,
      errors: [problem("CSV_MALFORMED", "the file is empty: no header row", 1)],
    };
  }

  if (isSemicolonHeader(text, tokenise(text, 1))) {
    return {
      ok: false,
      errors: [
        problem(
          "CSV_SEPARATOR_UNSUPPORTED",
          "the separator must be ',' but the header uses ';'",
          1,
          "export with ',' as separator and '.' as decimal point",
        ),
      ],
    };
  }

  const { records, fault } = tokenise(text, Infinity);
  const [header, ...body] = records;
  if (header === undefined) {
    return {
      ok: false,
      errors: [
        problem(
          "CSV_MALFORMED",
          fault?.message ?? "no header row",
          fault?.line ?? 1,
        ),
      ],
    };
  }
  const errors: CsvProblem[] = [];
  for (const record of body) {
    if (record.fields.length !== header.fields.length) {
      errors.push(
        problem(
          "CSV_MALFORMED",
          `expected ${String(header.fields.length)} fields, found ${String(record.fields.length)}`,
          record.line,
        ),
      );
    }
  }
  if (fault !== undefined) {
    errors.push(problem("CSV_MALFORMED", fault.message, fault.line));
  }
  if (errors.length > 0) return { ok: false, errors };
  return { ok: true, table: { header: header.fields, records: body } };
}
