import { mkdirSync, readFileSync, symlinkSync, writeFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  appendEntry,
  bareSha256,
  entryLine,
  GENESIS_PREV,
  makeEntry,
  parseLedger,
  readLedger,
} from "../../../src/core/book/ledger.js";
import { canonicalJson } from "../../../src/core/model/canonical.js";
import { tempDir } from "../../helpers/book.js";

const fields = {
  at: "2026-11-28T12:00:00.000Z",
  command: "init",
  profile: "interactive",
  run: null,
  files: [{ op: "write" as const, path: "a.yaml", sha256: "a".repeat(64) }],
};

describe("ledger entries (ADR-0004)", () => {
  it("starts the chain at seq 1 with prev of 64 zeros", () => {
    const entry = makeEntry(undefined, fields);
    expect(entry.seq).toBe(1);
    expect(entry.prev).toBe(GENESIS_PREV);
    expect(GENESIS_PREV).toMatch(/^0{64}$/);
  });

  it("hashes the canonical JSON of the entry without hash, as bare hex", () => {
    const entry = makeEntry(undefined, fields);
    const stored = JSON.parse(entryLine(entry)) as Record<string, unknown>;
    const { hash, ...rest } = stored;
    expect(hash).toMatch(/^[0-9a-f]{64}$/);
    expect(bareSha256(canonicalJson(rest))).toBe(hash);
  });

  it("links the next entry to the previous hash", () => {
    const first = makeEntry(undefined, fields);
    const second = makeEntry(first, fields);
    expect(second.seq).toBe(2);
    expect(second.prev).toBe(first.hash);
  });

  it("sorts files by path", () => {
    const entry = makeEntry(undefined, {
      ...fields,
      files: [
        { op: "write", path: "b", sha256: "b".repeat(64) },
        { op: "delete", path: "a", sha256: null },
      ],
    });
    expect(entry.files.map((f) => f.path)).toEqual(["a", "b"]);
  });

  it("writes one pinned, all-ASCII line (the only pinned bytes in CAP-007)", () => {
    expect(entryLine(makeEntry(undefined, fields))).toBe(
      `{"at":"2026-11-28T12:00:00.000Z","command":"init","files":[{"op":"write","path":"a.yaml","sha256":"${"a".repeat(64)}"}],"hash":"4885d3f28193d4fc1c00355d85c35e6e3caf3398b6c3d784d030dd776b95cadd","prev":"${"0".repeat(64)}","profile":"interactive","run":null,"seq":1}\n`,
    );
  });
});

describe("ledger file", () => {
  it("appends lines and reads them back", () => {
    const root = tempDir();
    mkdirSync(path.join(root, ".capdesk"));
    expect(readLedger(root)).toEqual([]);
    const first = makeEntry(undefined, fields);
    const second = makeEntry(first, fields);
    appendEntry(root, first);
    appendEntry(root, second);
    expect(readFileSync(path.join(root, ".capdesk/ledger.jsonl"), "utf8")).toBe(
      entryLine(first) + entryLine(second),
    );
    expect(readLedger(root)).toEqual([first, second]);
  });

  it.each([
    ["a torn last line", '{"seq":1'],
    [
      "an unterminated last line",
      entryLine(makeEntry(undefined, fields)).trimEnd(),
    ],
    ["a line that is not an entry", "[]\n"],
    ["a line without a hash", '{"seq":1,"files":[]}\n'],
  ])("throws on %s", (_, text) => {
    expect(() => parseLedger(text)).toThrow();
  });

  it("throws on an unreadable ledger path", () => {
    const root = tempDir();
    mkdirSync(path.join(root, ".capdesk/ledger.jsonl"), { recursive: true });
    expect(() => readLedger(root)).toThrow();
  });

  it("refuses to append after a torn line", () => {
    const root = tempDir();
    mkdirSync(path.join(root, ".capdesk"));
    writeFileSync(path.join(root, ".capdesk/ledger.jsonl"), '{"seq":1');
    expect(() => readLedger(root)).toThrow();
  });

  it("never reads or appends through a symlinked ledger (O_NOFOLLOW, NFR-14)", () => {
    const root = tempDir();
    mkdirSync(path.join(root, ".capdesk"));
    const victim = path.join(tempDir(), "victim.jsonl");
    const entry = makeEntry(undefined, fields);
    writeFileSync(victim, entryLine(entry));
    symlinkSync(victim, path.join(root, ".capdesk/ledger.jsonl"));
    expect(() => readLedger(root)).toThrow(
      expect.objectContaining({ code: "ELOOP" }),
    );
    expect(() => {
      appendEntry(root, makeEntry(entry, fields));
    }).toThrow(expect.objectContaining({ code: "ELOOP" }));
    expect(readFileSync(victim, "utf8")).toBe(entryLine(entry));
  });
});
