// Test-only RFC 4180 writer, used by the CAP-016 round-trip property. Not part of src.

export interface WriteOptions {
  /** Prefix a UTF-8 BOM. */
  bom: boolean;
  /** CRLF between records instead of LF. */
  crlf: boolean;
  /** End the file with a line break. */
  finalBreak: boolean;
  /** Quote every field, not only those that need it. */
  quoteAll: boolean;
}

function writeField(value: string, quoteAll: boolean): string {
  const needsQuotes = quoteAll || /[,"\r\n]/.test(value);
  return needsQuotes ? `"${value.replaceAll('"', '""')}"` : value;
}

/** Writes `header` and `rows`; a column a row lacks is written as an empty field. */
export function writeCsv(
  header: readonly string[],
  rows: readonly Readonly<Record<string, string | undefined>>[],
  options: WriteOptions,
): Uint8Array {
  const lines = [
    header.map((name) => writeField(name, options.quoteAll)).join(","),
    ...rows.map((row) =>
      header
        .map((name) => writeField(row[name] ?? "", options.quoteAll))
        .join(","),
    ),
  ];
  const eol = options.crlf ? "\r\n" : "\n";
  const text =
    (options.bom ? "\u{FEFF}" : "") +
    lines.join(eol) +
    (options.finalBreak ? eol : "");
  return new TextEncoder().encode(text);
}
