// CAP-078: a ledger line that is not JSON gives the fixed text
// `ledger: line <n> is not an entry`, with no ledger byte in the thrown value
// (R-076-2, NFR-14, ADR-0007 gf-arch15). Every fixture is built at run time.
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

/** A chain of `count` valid entries. */
function chain(count: number): LedgerEntry[] {
  const entries: LedgerEntry[] = [];
  for (let i = 0; i < count; i += 1) {
    entries.push(makeEntry(entries[i - 1], fields));
  }
  return entries;
}

const validLine = (entry: LedgerEntry) => entryLine(entry).slice(0, -1);

interface Case {
  name: string;
  marker: string;
  line: (entry: LedgerEntry) => string;
}

/** The three bad lines of criterion 1, without their LF. */
const CASES: Case[] = [
  {
    name: "(a) not JSON at its first byte",
    marker: "QQSECRET-A",
    line: () => "QQSECRET-A-more",
  },
  {
    name: "(b) a valid entry followed by text on the same line",
    marker: "ZZTAIL",
    line: (entry) => `${validLine(entry)}ZZTAIL`,
  },
  {
    name: "(c) a cut object",
    marker: "ZZTRUNC",
    line: () => '{"seq":1,"x":"ZZTRUNC',
  },
];

/** Three lines, line `n` (1-based) replaced by the case's line. */
function ledgerWith(n: number, bad: Case): string {
  return chain(3)
    .map((entry, i) => (i + 1 === n ? bad.line(entry) : validLine(entry)))
    .map((line) => `${line}\n`)
    .join("");
}

function thrown(fn: () => unknown): Error {
  try {
    fn();
  } catch (err) {
    return err as Error;
  }
  throw new Error("expected a throw");
}

/** The marker nowhere in the thrown value: message, stack, cause or any own property. */
function expectNoMarker(err: Error, marker: string): void {
  expect(err.stack ?? "").not.toContain(marker);
  for (const name of Object.getOwnPropertyNames(err)) {
    expect(
      String((err as unknown as Record<string, unknown>)[name]),
      name,
    ).not.toContain(marker);
  }
}

describe("CAP-078 C1: parseLedger on a line that is not JSON", () => {
  for (const bad of CASES) {
    for (const n of [1, 2]) {
      it(`${bad.name}, at line ${String(n)}: fixed text, nothing of the line`, () => {
        const err = thrown(() => parseLedger(ledgerWith(n, bad)));
        expect(err.message).toBe(`ledger: line ${String(n)} is not an entry`);
        expect(err).not.toBeInstanceOf(SyntaxError);
        expect(err.cause).toBeUndefined();
        expectNoMarker(err, bad.marker);
      });
    }
  }
});

describe("CAP-078 C2: readLedger on a book whose line 2 is not JSON", () => {
  it("throws the fixed text with no marker in message or stack", () => {
    const root = makeBook();
    const file = path.join(root, ".capdesk/ledger.jsonl");
    const genesis = readFileSync(file, "utf8");
    writeFileSync(file, `${genesis}QQSECRET-A-more\n`);
    const err = thrown(() => readLedger(root));
    expect(err.message).toBe("ledger: line 2 is not an entry");
    expect(err.message).not.toContain("QQSECRET-A");
    expect(err.stack ?? "").not.toContain("QQSECRET-A");
  });
});

describe("CAP-078 C4: the guards that do not change", () => {
  it("parses a valid ledger into its entries", () => {
    const entries = chain(3);
    expect(parseLedger(entries.map(entryLine).join(""))).toEqual(entries);
  });

  it("gives [] for no ledger", () => {
    expect(parseLedger("")).toEqual([]);
  });

  it("still refuses a last line with no LF, with its own text", () => {
    const line = chain(1).map(validLine).join("");
    expect(thrown(() => parseLedger(line)).message).toBe(
      "ledger: the last line is not terminated",
    );
  });
});
