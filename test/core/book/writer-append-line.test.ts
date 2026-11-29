// writeChangeSet appends exactly the ledger line it read back, and builds that
// line once (CAP-072 M4 perf ruling): appendEntry takes the line and writes it
// verbatim; canonicalJson is wrapped here, pass-through, only to count calls.
import { readFileSync } from "node:fs";
import path from "node:path";
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  appendEntry,
  entryLine,
  parseLedger,
  readLedger,
} from "../../../src/core/book/ledger.js";
import {
  writeChangeSet,
  type WriteContext,
} from "../../../src/core/book/writer.js";
import { canonicalJson } from "../../../src/core/model/canonical.js";
import { HOST, makeBook, NOW } from "../../helpers/book.js";

vi.mock("../../../src/core/model/canonical.js", async (importOriginal) => {
  const real =
    await importOriginal<
      typeof import("../../../src/core/model/canonical.js")
    >();
  return { ...real, canonicalJson: vi.fn(real.canonicalJson) };
});

const spy = vi.mocked(canonicalJson);

const ctx: WriteContext = {
  command: "test append-line",
  profile: "interactive",
  run: null,
  now: NOW,
  pid: process.pid,
  host: HOST,
};

const ledgerText = (root: string) =>
  readFileSync(path.join(root, ".capdesk/ledger.jsonl"), "utf8");
const lastLine = (text: string) => `${text.slice(0, -1).split("\n").at(-1)}\n`;
const change = () => new Map([["notes/a.md", new TextEncoder().encode("a\n")]]);

describe("appendEntry with a passed line", () => {
  it("writes the line verbatim, not entryLine(entry)", () => {
    const root = makeBook();
    const before = ledgerText(root);
    const entry = readLedger(root).at(-1);
    if (entry === undefined) throw new Error("makeBook wrote no entry");
    const line = "not the entry's line\n";
    appendEntry(root, entry, line);
    expect(ledgerText(root)).toBe(before + line);
  });

  it("without a line still writes entryLine(entry)", () => {
    const root = makeBook();
    const before = ledgerText(root);
    const entry = readLedger(root).at(-1);
    if (entry === undefined) throw new Error("makeBook wrote no entry");
    appendEntry(root, entry);
    expect(ledgerText(root)).toBe(before + entryLine(entry));
  });
});

describe("writeChangeSet appends the line it read back", () => {
  beforeEach(() => {
    spy.mockClear();
  });

  it("the last ledger line equals entryLine of the parsed last entry", () => {
    const root = makeBook();
    const result = writeChangeSet(root, ctx, change(), false);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    const line = lastLine(ledgerText(root));
    const [parsed] = parseLedger(line);
    expect(parsed).toEqual(result.entry);
    if (parsed === undefined) return;
    expect(line).toBe(entryLine(parsed));
  });

  it("builds the entry's line once (one canonicalJson call on the entry)", () => {
    const root = makeBook();
    spy.mockClear();
    const result = writeChangeSet(root, ctx, change(), false, {
      instruction: "yes",
      items: [],
      mode: "chat",
    });
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    const onEntry = spy.mock.calls.filter(([v]) => v === result.entry);
    expect(onEntry).toHaveLength(1);
  });
});
