// QE delta (CAP-072 M4 perf ruling, cap-072-qe2): the ledger line writeChangeSet
// appends is the same string its read-back checked, and canonicalJson runs no
// more often per write than before CAP-072 (makeEntry's hash plus one line).
// ledger.ts and canonical.ts are wrapped pass-through here only to observe calls.
import { readFileSync } from "node:fs";
import path from "node:path";
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  appendEntry,
  entryLine,
  parseLedger,
} from "../../../src/core/book/ledger.js";
import {
  applyChanges,
  type WriteContext,
} from "../../../src/core/book/writer.js";
import { canonicalJson } from "../../../src/core/model/canonical.js";
import { HOST, ledger, makeBook, NOW } from "../../helpers/book.js";

vi.mock("../../../src/core/book/ledger.js", async (importOriginal) => {
  const real =
    await importOriginal<typeof import("../../../src/core/book/ledger.js")>();
  return {
    ...real,
    appendEntry: vi.fn(real.appendEntry),
    parseLedger: vi.fn(real.parseLedger),
  };
});
vi.mock("../../../src/core/model/canonical.js", async (importOriginal) => {
  const real =
    await importOriginal<
      typeof import("../../../src/core/model/canonical.js")
    >();
  return { ...real, canonicalJson: vi.fn(real.canonicalJson) };
});

const append = vi.mocked(appendEntry);
const parse = vi.mocked(parseLedger);
const canon = vi.mocked(canonicalJson);
const pair = String.fromCodePoint(0x1f600);

const ctx: WriteContext = {
  command: "test append-line qe",
  profile: "interactive",
  run: null,
  now: NOW,
  pid: process.pid,
  host: HOST,
};

beforeEach(() => {
  append.mockClear();
  parse.mockClear();
  canon.mockClear();
});

describe("the appended line is the checked line", () => {
  it("gated write with a pair: appendEntry gets the very string parseLedger checked", () => {
    const root = makeBook();
    const ledgerFile = path.join(root, ".capdesk/ledger.jsonl");
    const before = readFileSync(ledgerFile, "utf8");
    append.mockClear();
    parse.mockClear();
    const result = applyChanges(
      root,
      {
        ...ctx,
        approval: {
          input: { text: `yes ${pair} go` },
          items: () => [{ kind: "policy", id: `sha256:${"c".repeat(64)}` }],
        },
      },
      () => new Map([[`notes/${pair}.md`, new TextEncoder().encode("a\n")]]),
    );
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(append).toHaveBeenCalledTimes(1);
    const [, entry, line] = append.mock.calls[0] ?? [];
    expect(entry).toBe(result.entry);
    expect(typeof line).toBe("string");
    // The read-back is the parseLedger call whose text is exactly one line.
    const checked = parse.mock.calls
      .map(([text]) => text)
      .filter((text) => text === line);
    expect(checked).toHaveLength(1);
    expect(line).toBe(entryLine(result.entry));
    // The bytes on disk are the old ledger plus that line.
    expect(readFileSync(ledgerFile, "utf8")).toBe(before + String(line));
    expect(result.entry.approval?.instruction).toBe(`yes ${pair} go`);
  });
});

describe("canonicalJson per write (perf ruling 80b00245)", () => {
  it.each([
    ["ungated", undefined],
    ["gated", { input: { text: "yes" }, items: () => [] }],
  ] as const)(
    "%s applyChanges calls canonicalJson exactly twice for the new entry (the hash body and the line), plus step 2a's two per existing line",
    (_, approval) => {
      const root = makeBook();
      // CAP-009 integrity edit (Orchestrator ruling 05e38e5f): step 2a's chain
      // check (ADR-0011) runs rule c and rule d, one canonicalJson each, over
      // every existing line. Was exactly 2; now exactly 2 + 2 x existing lines.
      const existing = ledger(root).length;
      expect(existing).toBe(1);
      canon.mockClear();
      const result = applyChanges(
        root,
        { ...ctx, ...(approval === undefined ? {} : { approval }) },
        () => new Map([["notes/a.md", new TextEncoder().encode("a\n")]]),
      );
      expect(result.ok).toBe(true);
      if (!result.ok) return;
      // lock.ts writes one canonicalJson for the lock file; count only the
      // ledger's: the entry body (no hash) and the entry itself.
      const ledgerCalls = canon.mock.calls.filter(([v]) => {
        const o = v as Record<string, unknown>;
        return typeof o === "object" && o !== null && "seq" in o;
      });
      expect(ledgerCalls).toHaveLength(2 + 2 * existing);
      expect(ledgerCalls.filter(([v]) => v === result.entry)).toHaveLength(1);
    },
  );
});
