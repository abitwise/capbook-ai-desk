// CAP-072 T4: parseLedger refuses a line holding a string, key or value, that
// is not well-formed, through its existing "not an entry" throw (ADR-0001
// "YAML strings", gf-arch37; ADR-0004; R-066-1). A refused ledger stops a core
// write before anything is written (NFR-10).
import {
  appendFileSync,
  mkdirSync,
  readFileSync,
  writeFileSync,
} from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  entryLine,
  makeEntry,
  parseLedger,
  readLedger,
} from "../../../src/core/book/ledger.js";
import {
  applyChanges,
  type WriteContext,
} from "../../../src/core/book/writer.js";
import { HOST, makeBook, NOW, snapshot, tempDir } from "../../helpers/book.js";

const BACKSLASH = String.fromCharCode(92);
const fields = {
  at: NOW,
  command: "test write",
  profile: "interactive",
  run: null,
};
const ctx: WriteContext = {
  command: "test write",
  profile: "interactive",
  run: null,
  now: NOW,
  pid: process.pid,
  host: HOST,
};
const withPath = (p: string) =>
  entryLine(
    makeEntry(undefined, {
      ...fields,
      files: [{ op: "write", path: p, sha256: "a".repeat(64) }],
    }),
  );

const GOOD = withPath("a");
// canonicalJson writes the lone surrogate as the 6-character JSON escape.
const BAD = withPath(`a${String.fromCharCode(0xd83d)}`);

describe("parseLedger refuses an unpaired surrogate escape (criterion 4)", () => {
  it("builds the bad line with the JSON text \\ud83d and no raw surrogate", () => {
    expect(BAD).toContain(`"path":"a${BACKSLASH}ud83d"`);
    expect(BAD.isWellFormed()).toBe(true);
  });

  it("throws line 1 is not an entry for a lone surrogate in files[0].path", () => {
    expect(() => parseLedger(BAD)).toThrow(
      new Error("ledger: line 1 is not an entry"),
    );
  });

  it("names line 2 when the bad line follows a valid entry", () => {
    expect(parseLedger(GOOD)).toHaveLength(1);
    expect(() => parseLedger(GOOD + BAD)).toThrow(
      new Error("ledger: line 2 is not an entry"),
    );
  });

  it("readLedger throws the same for a book's ledger file", () => {
    const root = tempDir();
    mkdirSync(path.join(root, ".capdesk"));
    writeFileSync(path.join(root, ".capdesk/ledger.jsonl"), GOOD + BAD);
    expect(() => readLedger(root)).toThrow(
      new Error("ledger: line 2 is not an entry"),
    );
  });

  it("refuses a lone surrogate in a top-level key", () => {
    const line = `${GOOD.slice(0, -2)},"x${BACKSLASH}ud83d":1}\n`;
    expect(() => JSON.parse(line) as unknown).not.toThrow();
    expect(() => parseLedger(line)).toThrow(
      new Error("ledger: line 1 is not an entry"),
    );
  });

  it("accepts an escaped surrogate pair in a path (trap)", () => {
    const line = GOOD.replace(
      '"path":"a"',
      `"path":"a${BACKSLASH}ud83d${BACKSLASH}ude00"`,
    );
    const entries = parseLedger(line);
    expect(entries).toHaveLength(1);
    expect(entries[0]?.files[0]?.path).toBe("a\u{1f600}");
  });
});

describe("a refused ledger stops a core write (NFR-10)", () => {
  it("throws before writing anything", () => {
    const root = makeBook();
    // CAP-009 class A: step 2a refuses a ledger tampered before the write, so
    // the tamper lands in the build, after step 2a, where the writer's own
    // ledger read must still throw. `before` is the book with the tamper.
    const file = path.join(root, ".capdesk/ledger.jsonl");
    const clean = readFileSync(file);
    appendFileSync(file, BAD);
    const before = snapshot(root);
    writeFileSync(file, clean);
    expect(() =>
      applyChanges(root, ctx, () => {
        appendFileSync(file, BAD);
        return new Map([["a", new TextEncoder().encode("1")]]);
      }),
    ).toThrow(/^ledger: line \d+ is not an entry$/);
    expect(snapshot(root)).toEqual(before);
  });
});
