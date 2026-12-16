// QE/E2E (CAP-016): the tokeniser must run in linear time (plan T1 stage 3).
// RED at 0d5541a. countLf(text, from, to) starts with text.indexOf("\n", from),
// which scans past `to` to the next LF in the whole text. So each quoted segment
// on a long line costs the rest of that line, and a long line of quoted fields
// is quadratic. Measured on the QE host: 800,000 quoted fields on one line
// (3.2 MB) take about 18 s; with the LF count bounded to [from, to) they take
// about 0.1 s. Like the engineer's hostile cases, these carry no timing
// assertion and must finish inside the declared 5 s timeout.
import { describe, expect, it } from "vitest";
import { readCsv } from "../../../src/core/positions/csv.js";

const enc = (text: string): Uint8Array => new TextEncoder().encode(text);

describe("CAP-016 QE: linear time on long lines of quoted fields", () => {
  it("reads a header of 800,000 quoted fields on one line (3.2 MB)", () => {
    const header = Array.from({ length: 800_000 }, () => '"x"').join(",");
    const result = readCsv(enc(`${header}\n`));
    expect(result.ok && result.table.header.length).toBe(800_000);
  }, 5_000);

  it("reads 1,600,000 doubled quotes followed by a long unquoted tail (4.8 MB)", () => {
    const n = 1_600_000;
    const result = readCsv(enc(`a,b\n"${'""'.repeat(n)}",${"y".repeat(n)}\n`));
    expect(result.ok && result.table.records[0]?.fields[0]?.length).toBe(n);
  }, 5_000);

  it("counts 1,600,000 LFs between doubled quotes in one quoted field (4.8 MB)", () => {
    const n = 1_600_000;
    const result = readCsv(enc(`a\n"${'\n""'.repeat(n)}"\nq\n`));
    expect(result.ok && result.table.records.map((r) => r.line)).toEqual([
      2,
      n + 3,
    ]);
  }, 5_000);
});
