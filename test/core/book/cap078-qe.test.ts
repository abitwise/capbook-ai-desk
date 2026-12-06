// QE break tests for CAP-078 (cap-078-qe): many shapes of a ledger line that is
// not an entry. Each gives exactly `ledger: line <n> is not an entry` at the
// right 1-based <n>, and the thrown value is a plain Error built from that fixed
// text alone: no cause, no extra own property, no ledger byte in message or
// stack (R-076-2, NFR-14, ADR-0007 gf-arch15). The CAP-072 lone-surrogate path
// keeps its own text and line. Every fixture is synthetic and built at run time;
// no raw lone surrogate, NUL or BOM sits in this file.
import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  entryLine,
  makeEntry,
  parseLedger,
  readLedger,
  type LedgerEntry,
} from "../../../src/core/book/ledger.js";
import { makeBook } from "../../helpers/book.js";

const fields = {
  at: "2026-11-28T12:00:00.000Z",
  command: "test",
  profile: "interactive",
  run: null,
  files: [{ op: "write" as const, path: "a.yaml", sha256: "a".repeat(64) }],
};

function chain(count: number): LedgerEntry[] {
  const entries: LedgerEntry[] = [];
  for (let i = 0; i < count; i += 1) {
    entries.push(makeEntry(entries[i - 1], fields));
  }
  return entries;
}

const validLine = (entry: LedgerEntry) => entryLine(entry).slice(0, -1);
/** A valid entry line with one extra string field `x` (raw JSON text). */
const withX = (entry: LedgerEntry, rawJsonString: string) =>
  `${validLine(entry).slice(0, -1)},"x":${rawJsonString}}`;

const NUL = String.fromCharCode(0);
const BOM = String.fromCharCode(0xfeff);
const DEPTH = 100000;

interface Shape {
  name: string;
  marker: string;
  line: (entry: LedgerEntry) => string;
}

/** Bad lines without their LF. Each holds its marker. */
const SHAPES: Shape[] = [
  {
    name: "truncated JSON (a valid entry cut mid-string)",
    marker: "QQSECRET-T",
    line: (e) => withX(e, '"QQSECRET-T-cut').slice(0, -3),
  },
  { name: "a bare word", marker: "QQSECRET-W", line: () => "QQSECRET-W-more" },
  {
    name: "a bare JSON string (valid JSON, not an entry)",
    marker: "QQSECRET-S",
    line: () => '"QQSECRET-S-more"',
  },
  {
    name: "an invalid escape \\x",
    marker: "QQSECRET-E",
    line: (e) => withX(e, '"QQSECRET-E\\x41"'),
  },
  {
    name: "an invalid \\u escape",
    marker: "QQSECRET-U",
    line: (e) => withX(e, '"QQSECRET-U\\uZZZZ"'),
  },
  {
    name: "a lone surrogate escape after a syntax error",
    marker: "QQSECRET-LS",
    line: (e) => `${withX(e, '"\\ud800QQSECRET-LS"')}ZZ`,
  },
  {
    name: "a raw NUL inside a string",
    marker: "QQSECRET-N",
    line: (e) => withX(e, `"QQSECRET-N${NUL}"`),
  },
  {
    name: "a raw NUL outside any string",
    marker: "QQSECRET-N0",
    line: (e) => `${validLine(e)}${NUL}QQSECRET-N0`,
  },
  {
    name: "a very long line (2 MB, marker first)",
    marker: "QQSECRET-LONG",
    line: () => `QQSECRET-LONG${"Z".repeat(2 * 1024 * 1024)}`,
  },
  {
    name: "a very long line (2 MB valid string, marker tail)",
    marker: "QQSECRET-TAIL",
    line: (e) => `${withX(e, `"${"Z".repeat(2 * 1024 * 1024)}"`)}QQSECRET-TAIL`,
  },
  {
    name: "a deeply nested array (RangeError in the reviver)",
    marker: "QQSECRET-D",
    line: () => `${"[".repeat(DEPTH)}"QQSECRET-D"${"]".repeat(DEPTH)}`,
  },
  {
    name: "a deeply nested object (RangeError in the reviver)",
    marker: "QQSECRET-DO",
    line: () => `${'{"QQSECRET-DO":'.repeat(DEPTH)}1${"}".repeat(DEPTH)}`,
  },
  {
    name: "a deeply nested unclosed array",
    marker: "QQSECRET-DU",
    line: () => `${"[".repeat(DEPTH)}"QQSECRET-DU`,
  },
  {
    name: "a non-JSON line with a CR before its LF",
    marker: "QQSECRET-CR",
    line: () => "QQSECRET-CR-more\r",
  },
  {
    name: "a JSON array holding the marker",
    marker: "QQSECRET-ARR",
    line: () => '[1,"QQSECRET-ARR"]',
  },
  {
    name: "an object with the marker but no entry fields",
    marker: "QQSECRET-OBJ",
    line: () => '{"QQSECRET-OBJ":1}',
  },
];

/** Valid JSON that is not an entry, and blank lines; no marker possible. */
const PLAIN: { name: string; line: string }[] = [
  { name: "a number", line: "42" },
  { name: "null", line: "null" },
  { name: "true", line: "true" },
  { name: "an empty array", line: "[]" },
  { name: "an empty object", line: "{}" },
  { name: "an empty line", line: "" },
  { name: "a whitespace-only line", line: "   " },
];

function ledgerWith(n: number, bad: (entry: LedgerEntry) => string): string {
  return chain(3)
    .map((entry, i) => (i + 1 === n ? bad(entry) : validLine(entry)))
    .map((line) => `${line}\n`)
    .join("");
}

function thrown(fn: () => unknown): unknown {
  try {
    fn();
  } catch (err) {
    return err;
  }
  throw new Error("expected a throw");
}

/**
 * The thrown value is a plain Error made from the fixed text alone: exactly the
 * own properties `stack` and `message`, no symbol, no cause, the stack's first
 * line is the fixed text and every other line is a frame.
 */
function expectFixed(err: unknown, n: number, marker?: string): void {
  const text = `ledger: line ${String(n)} is not an entry`;
  expect(err).toBeInstanceOf(Error);
  const e = err as Error;
  expect(Object.getPrototypeOf(e)).toBe(Error.prototype);
  expect(e.message).toBe(text);
  expect(Object.getOwnPropertyNames(e).sort()).toEqual(["message", "stack"]);
  expect(Object.getOwnPropertySymbols(e)).toEqual([]);
  expect("cause" in e).toBe(false);
  const [first, ...frames] = (e.stack ?? "").split("\n");
  expect(first).toBe(`Error: ${text}`);
  for (const frame of frames) expect(frame).toMatch(/^ {4}at /);
  if (marker !== undefined) {
    expect(e.stack ?? "").not.toContain(marker);
  }
}

describe("CAP-078 QE: non-JSON and non-entry line shapes", () => {
  for (const shape of SHAPES) {
    for (const n of [1, 2, 3]) {
      it(`${shape.name}, at line ${String(n)}`, () => {
        expectFixed(
          thrown(() => parseLedger(ledgerWith(n, shape.line))),
          n,
          shape.marker,
        );
      });
    }
  }

  for (const plain of PLAIN) {
    for (const n of [1, 3]) {
      it(`${plain.name}, at line ${String(n)}`, () => {
        expectFixed(
          thrown(() => parseLedger(ledgerWith(n, () => plain.line))),
          n,
        );
      });
    }
  }

  it("a BOM before a valid line 1: line 1 is not an entry, no BOM in the error", () => {
    const err = thrown(() =>
      parseLedger(ledgerWith(1, (e) => BOM + validLine(e))),
    );
    expectFixed(err, 1);
    expect((err as Error).stack).not.toContain(BOM);
    expect((err as Error).stack).not.toContain('"seq"');
  });

  it("a lone surrogate escape in an otherwise valid entry keeps CAP-072's text and line", () => {
    // The same line without the surrogate is an entry: the refusal is the reviver's.
    expect(parseLedger(ledgerWith(2, (e) => withX(e, '"QQ-ok"')))).toHaveLength(
      3,
    );
    const value = thrown(() =>
      parseLedger(ledgerWith(2, (e) => withX(e, '"\\ud800QQSECRET-L"'))),
    );
    expectFixed(value, 2, "QQSECRET-L");
    const key = thrown(() =>
      parseLedger(
        ledgerWith(
          3,
          (e) => `${validLine(e).slice(0, -1)},"\\udc00QQSECRET-K":1}`,
        ),
      ),
    );
    expectFixed(key, 3, "QQSECRET-K");
  });

  it("the first bad line wins, whichever kind each is", () => {
    const surrogate = (e: LedgerEntry) => withX(e, '"\\ud800"');
    const notJson = () => "QQSECRET-F";
    const lines = chain(3).map(validLine);
    const text = (a: string, b: string) => `${lines[0] ?? ""}\n${a}\n${b}\n`;
    const [, e2, e3] = chain(3);
    if (e2 === undefined || e3 === undefined) throw new Error("chain");
    expectFixed(
      thrown(() => parseLedger(text(notJson(), surrogate(e3)))),
      2,
    );
    expectFixed(
      thrown(() => parseLedger(text(surrogate(e2), notJson()))),
      2,
    );
  });

  it("a whole ledger that is one bad line with no LF still gives the unterminated text", () => {
    const err = thrown(() => parseLedger("QQSECRET-NOLF"));
    expect((err as Error).message).toBe(
      "ledger: the last line is not terminated",
    );
    expect((err as Error).stack).not.toContain("QQSECRET-NOLF");
  });
});

describe("CAP-078 QE: readLedger on file bytes", () => {
  function bookWithLine2(bytes: Uint8Array): string {
    const root = makeBook();
    const file = path.join(root, ".capdesk/ledger.jsonl");
    const genesis = readFileSync(file);
    writeFileSync(file, Buffer.concat([genesis, bytes, Buffer.from("\n")]));
    return root;
  }

  it.each([
    ["invalid UTF-8 at the first byte", [0xff, 0xfe]],
    ["a cut 2-byte sequence", [0xc3, 0x28]],
    ["an overlong NUL", [0xc0, 0x80]],
    ["a UTF-8 encoded surrogate", [0xed, 0xa0, 0x80]],
  ])("%s, then the marker: line 2 is not an entry", (_name, lead) => {
    const root = bookWithLine2(
      Buffer.concat([Buffer.from(lead), Buffer.from("QQSECRET-B")]),
    );
    expectFixed(
      thrown(() => readLedger(root)),
      2,
      "QQSECRET-B",
    );
  });

  it("a BOM written before the genesis line: line 1 is not an entry", () => {
    const root = makeBook();
    const file = path.join(root, ".capdesk/ledger.jsonl");
    writeFileSync(
      file,
      Buffer.concat([Buffer.from([0xef, 0xbb, 0xbf]), readFileSync(file)]),
    );
    expectFixed(
      thrown(() => readLedger(root)),
      1,
    );
  });

  it("CRLF after a non-JSON line 2: line 2 is not an entry", () => {
    const root = bookWithLine2(Buffer.from("QQSECRET-CRLF\r"));
    expectFixed(
      thrown(() => readLedger(root)),
      2,
      "QQSECRET-CRLF",
    );
  });
});
