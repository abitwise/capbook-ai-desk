// The guarded writer never writes a ledger line its own read refuses (CAP-072 M4,
// Security F-1; ADR-0001 "YAML strings"): writeChangeSet builds the entry and
// reads it back before the first file is written. Every lone surrogate is built
// in code; no raw one sits in this file.
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import type { ApprovalItem } from "../../../src/core/book/approval.js";
import { readLedger } from "../../../src/core/book/ledger.js";
import {
  applyChanges,
  writeChangeSet,
  type Build,
  type WriteContext,
} from "../../../src/core/book/writer.js";
import { git, HOST, makeBook, NOW, snapshot } from "../../helpers/book.js";

const lone = String.fromCharCode(0xd800);
const pair = String.fromCodePoint(0x1f600);
const MESSAGE =
  "writeChangeSet: the ledger entry would not read back; nothing was written";

const ctx: WriteContext = {
  command: "test roundtrip",
  profile: "interactive",
  run: null,
  now: NOW,
  pid: process.pid,
  host: HOST,
};

const bytes = (s: string) => new TextEncoder().encode(s);
const one =
  (p: string): Build =>
  () =>
    new Map([[p, bytes("x: 1\n")]]);

const ledgerBytes = (root: string) =>
  readFileSync(path.join(root, ".capdesk/ledger.jsonl"));
const lockPath = (root: string) => path.join(root, ".capdesk/lock");

/** The whole book state a refusal must leave untouched. */
function state(root: string) {
  return {
    snapshot: snapshot(root),
    status: git(root, "status", "--porcelain"),
    ledger: ledgerBytes(root),
  };
}

function expectUnchanged(root: string, before: ReturnType<typeof state>) {
  expect(state(root)).toEqual(before);
  expect(existsSync(lockPath(root))).toBe(false);
}

describe("W1: a lone surrogate in a change-set path (F-1; M4 (2))", () => {
  it("throws the fixed TypeError, leaves the book byte-identical and the ledger readable; the next write works", () => {
    const root = makeBook();
    const before = state(root);
    const entries = readLedger(root);
    expect(() => applyChanges(root, ctx, one(`notes/a${lone}.md`))).toThrow(
      new TypeError(MESSAGE),
    );
    expectUnchanged(root, before);
    expect(readLedger(root)).toEqual(entries);
    const next = applyChanges(root, ctx, one("notes/a.md"));
    expect(next.ok).toBe(true);
    if (!next.ok) return;
    expect(next.entry.seq).toBe((entries.at(-1)?.seq ?? 0) + 1);
    expect(readLedger(root)).toHaveLength(entries.length + 1);
  });
});

describe("W2: the check runs before the first byte is written", () => {
  it("a valid path that sorts first is not written either", () => {
    const root = makeBook();
    const before = snapshot(root);
    const build: Build = () =>
      new Map([
        ["notes/ok.md", bytes("ok\n")],
        [`notes/z${lone}.md`, bytes("z\n")],
      ]);
    expect(() => applyChanges(root, ctx, build)).toThrow(
      new TypeError(MESSAGE),
    );
    expect(existsSync(path.join(root, "notes/ok.md"))).toBe(false);
    expect(snapshot(root)).toEqual(before);
  });
});

describe("W3: another entry field, the command", () => {
  it("a lone surrogate in ctx.command throws the same and changes nothing", () => {
    const root = makeBook();
    const before = state(root);
    const entries = readLedger(root);
    expect(() =>
      applyChanges(
        root,
        { ...ctx, command: `test ${lone}` },
        one("notes/a.md"),
      ),
    ).toThrow(new TypeError(MESSAGE));
    expectUnchanged(root, before);
    expect(readLedger(root)).toEqual(entries);
  });
});

describe("W4: the approval instruction (the backstop behind readInstruction)", () => {
  it("writeChangeSet called directly throws the same and changes nothing", () => {
    const root = makeBook();
    const before = state(root);
    expect(() =>
      writeChangeSet(root, ctx, new Map([["notes/a.md", bytes("a\n")]]), true, {
        instruction: `ok ${lone} end`,
        items: [],
        mode: "chat",
      }),
    ).toThrow(new TypeError(MESSAGE));
    expectUnchanged(root, before);
  });
});

describe("W5: an approval item id", () => {
  it("throws the same, changes nothing and releases the lock", () => {
    const root = makeBook();
    const before = state(root);
    const items = (): ApprovalItem[] => [
      { kind: "policy", id: `sha256:${lone}` },
    ];
    expect(() =>
      applyChanges(
        root,
        { ...ctx, approval: { input: { text: "yes" }, items } },
        one("notes/a.md"),
      ),
    ).toThrow(new TypeError(MESSAGE));
    expectUnchanged(root, before);
  });
});

describe("W6 (trap): a well-formed pair is not refused", () => {
  it("writes the path and the ledger names it", () => {
    const root = makeBook();
    const p = `notes/a${pair}.md`;
    const result = applyChanges(root, ctx, one(p));
    expect(result.ok).toBe(true);
    expect(
      readLedger(root)
        .at(-1)
        ?.files.map((f) => f.path),
    ).toEqual([p]);
  });
});
