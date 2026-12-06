// QE delta break tests for the writer round-trip (CAP-072 M4, Security F-1,
// cap-072-qe2): every write path refuses a ledger entry its own read would
// refuse, before any byte, leaves the book, git status and ledger bytes alone,
// releases the lock and lets the next write through. Every lone surrogate is
// built in code; no raw one sits in this file.
import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import type { ApprovalItem } from "../../../src/core/book/approval.js";
import { initBook } from "../../../src/core/book/init.js";
import { readLedger } from "../../../src/core/book/ledger.js";
import {
  applyChanges,
  applyChangesOrUnchanged,
  writeChangeSet,
  type Build,
  type WriteContext,
} from "../../../src/core/book/writer.js";
import { storeScopedVersion } from "../../../src/core/positions/store.js";
import type { ScopedChange } from "../../../src/core/positions/version.js";
import {
  git,
  HOST,
  makeBook,
  NOW,
  snapshot,
  tempDir,
} from "../../helpers/book.js";
import { importOrigin } from "../../helpers/versions.js";

const lone = String.fromCharCode(0xd800);
const low = String.fromCharCode(0xdc00);
const REPLACEMENT = String.fromCharCode(0xfffd);
const MESSAGE =
  "writeChangeSet: the ledger entry would not read back; nothing was written";
const refusal = new TypeError(MESSAGE);

const ctx: WriteContext = {
  command: "test roundtrip qe",
  profile: "interactive",
  run: null,
  now: NOW,
  pid: process.pid,
  host: HOST,
};

const bytes = (s: string) => new TextEncoder().encode(s);
const one =
  (p: string, text = "x: 1\n"): Build =>
  () =>
    new Map([[p, bytes(text)]]);

const LEDGER = ".capdesk/ledger.jsonl";

function state(root: string) {
  return {
    snapshot: snapshot(root),
    status: git(root, "status", "--porcelain", "-uall"),
    ledger: readFileSync(path.join(root, LEDGER)),
  };
}

/** Book, git status and ledger bytes unchanged; lock gone; ledger readable. */
function expectUntouched(
  root: string,
  before: ReturnType<typeof state>,
  entries: ReturnType<typeof readLedger>,
) {
  expect(state(root)).toEqual(before);
  expect(existsSync(path.join(root, ".capdesk/lock"))).toBe(false);
  expect(existsSync(path.join(root, ".capdesk/lock.break"))).toBe(false);
  expect(readLedger(root)).toEqual(entries);
}

/** The next plain write succeeds with seq + 1. */
function expectNextWrite(root: string, entries: ReturnType<typeof readLedger>) {
  const next = applyChanges(root, ctx, one("notes/next.md"));
  expect(next.ok).toBe(true);
  if (!next.ok) return;
  expect(next.entry.seq).toBe((entries.at(-1)?.seq ?? 0) + 1);
  expect(readLedger(root)).toHaveLength(entries.length + 1);
}

/** No temp file of ours is left anywhere under the book. */
function noTemp(root: string) {
  const names = readdirSync(root, { recursive: true }) as string[];
  expect(names.filter((n) => n.includes(".capdesk-tmp"))).toEqual([]);
}

const change: ScopedChange = {
  account: "A",
  asOf: "2026-01-31",
  positions: [
    {
      account: "A",
      instrument: "ETF-WORLD",
      quantity: "12.5",
      cost_basis: "1234.56",
      currency: "EUR",
    },
  ],
  cash: [{ account: "A", currency: "EUR", amount: "500.00" }],
  origin: importOrigin("A"),
};

describe("applyChanges: entry fields other than path and command", () => {
  it.each<[string, Partial<WriteContext>]>([
    ["at (ctx.now)", { now: NOW + lone }],
    ["at, a lone low", { now: low + NOW }],
    ["profile (cast)", { profile: `interactive${lone}` as "interactive" }],
  ])(
    "%s: the fixed TypeError, nothing changes, the next write works",
    (_, over) => {
      const root = makeBook();
      const before = state(root);
      const entries = readLedger(root);
      expect(() =>
        applyChanges(root, { ...ctx, ...over }, one("notes/a.md")),
      ).toThrow(refusal);
      expectUntouched(root, before, entries);
      expectNextWrite(root, entries);
    },
  );
});

describe("applyChanges: a valid file sorts before the bad one", () => {
  it("three files, the bad one last: none is written, no temp file, next write works", () => {
    const root = makeBook();
    const before = state(root);
    const entries = readLedger(root);
    const build: Build = () =>
      new Map([
        ["notes/b.md", bytes("b\n")],
        ["notes/a.md", bytes("a\n")],
        [`notes/c${lone}.md`, bytes("c\n")],
      ]);
    expect(() => applyChanges(root, ctx, build)).toThrow(refusal);
    expect(existsSync(path.join(root, "notes"))).toBe(false);
    noTemp(root);
    expectUntouched(root, before, entries);
    expectNextWrite(root, entries);
  });

  it("a delete of an existing file sorts first: the file is not deleted", () => {
    const root = makeBook();
    expect(applyChanges(root, ctx, one("notes/a.md")).ok).toBe(true);
    const before = state(root);
    const entries = readLedger(root);
    const build: Build = () =>
      new Map<string, Uint8Array | null>([
        ["notes/a.md", null],
        [`notes/b${lone}.md`, bytes("b\n")],
      ]);
    expect(() => applyChanges(root, ctx, build)).toThrow(refusal);
    expect(existsSync(path.join(root, "notes/a.md"))).toBe(true);
    expectUntouched(root, before, entries);
    expectNextWrite(root, entries);
  });
});

describe("the U+FFFD twin on disk (Security F-1 latent path mismatch)", () => {
  // The file system encodes a lone surrogate as U+FFFD, so before M4 a write
  // or delete of `a<lone>.md` hit the existing `a<U+FFFD>.md`.
  it("a write of the lone path does not overwrite the U+FFFD file", () => {
    const root = makeBook();
    const twin = `notes/a${REPLACEMENT}.md`;
    expect(applyChanges(root, ctx, one(twin, "original\n")).ok).toBe(true);
    const before = state(root);
    const entries = readLedger(root);
    expect(() =>
      applyChanges(root, ctx, one(`notes/a${lone}.md`, "changed\n")),
    ).toThrow(refusal);
    expect(readFileSync(path.join(root, twin), "utf8")).toBe("original\n");
    expectUntouched(root, before, entries);
  });

  it("a delete of the lone path does not delete the U+FFFD file", () => {
    const root = makeBook();
    const twin = `notes/a${REPLACEMENT}.md`;
    expect(applyChanges(root, ctx, one(twin)).ok).toBe(true);
    const before = state(root);
    const entries = readLedger(root);
    const build: Build = () =>
      new Map<string, Uint8Array | null>([[`notes/a${lone}.md`, null]]);
    expect(() => applyChanges(root, ctx, build)).toThrow(refusal);
    expect(existsSync(path.join(root, twin))).toBe(true);
    expectUntouched(root, before, entries);
    expectNextWrite(root, entries);
  });
});

describe("usage refusals still come first", () => {
  it("PATH_REFUSED on another path wins over the round-trip throw", () => {
    const root = makeBook();
    const before = state(root);
    const entries = readLedger(root);
    const build: Build = () =>
      new Map([
        ["../outside.md", bytes("o\n")],
        [`notes/a${lone}.md`, bytes("a\n")],
      ]);
    const result = applyChanges(root, ctx, build);
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.errors.map((e) => e.code)).toEqual(["PATH_REFUSED"]);
    expectUntouched(root, before, entries);
  });

  it("a gated write with a lone instruction is APPROVAL_REQUIRED, not the TypeError, and the build never runs", () => {
    const root = makeBook();
    const before = state(root);
    const entries = readLedger(root);
    let built = false;
    const result = applyChanges(
      root,
      {
        ...ctx,
        approval: { input: { text: `yes ${lone}` }, items: () => [] },
      },
      () => {
        built = true;
        return new Map([["notes/a.md", bytes("a\n")]]);
      },
    );
    expect(result).toMatchObject({
      ok: false,
      errors: [{ code: "APPROVAL_REQUIRED", field: "approval" }],
    });
    expect(built).toBe(false);
    expectUntouched(root, before, entries);
  });
});

describe("applyChangesOrUnchanged", () => {
  it("a lone path: the fixed TypeError, nothing changes, the next write works", () => {
    const root = makeBook();
    const before = state(root);
    const entries = readLedger(root);
    expect(() =>
      applyChangesOrUnchanged(root, ctx, one(`notes/a${lone}.md`)),
    ).toThrow(refusal);
    expectUntouched(root, before, entries);
    const next = applyChangesOrUnchanged(root, ctx, one("notes/a.md"));
    expect(next.ok && next.entry?.seq).toBe((entries.at(-1)?.seq ?? 0) + 1);
  });

  it("a lone approval item kind (gated): the fixed TypeError and nothing changes", () => {
    const root = makeBook();
    const before = state(root);
    const entries = readLedger(root);
    const items = (): ApprovalItem[] => [
      { kind: `policy${lone}` as "policy", id: `sha256:${"a".repeat(64)}` },
    ];
    expect(() =>
      applyChangesOrUnchanged(
        root,
        { ...ctx, approval: { input: { text: "yes" }, items } },
        one("notes/a.md"),
      ),
    ).toThrow(refusal);
    expectUntouched(root, before, entries);
    expectNextWrite(root, entries);
  });
});

describe("storeScopedVersion", () => {
  it("a lone command: the fixed TypeError; no version, state.yaml unchanged; the next store works", () => {
    const root = makeBook();
    const before = state(root);
    const entries = readLedger(root);
    const stateYaml = readFileSync(path.join(root, ".capdesk/state.yaml"));
    expect(() =>
      storeScopedVersion(root, { ...ctx, command: `import ${lone}` }, change),
    ).toThrow(refusal);
    expectUntouched(root, before, entries);
    expect(readFileSync(path.join(root, ".capdesk/state.yaml"))).toEqual(
      stateYaml,
    );
    expect(readdirSync(path.join(root, "positions"))).toEqual([]);
    const next = storeScopedVersion(root, ctx, change);
    expect(next).toMatchObject({ ok: true });
    expect(readLedger(root)).toHaveLength(entries.length + 1);
    expect(readdirSync(path.join(root, "positions"))).toHaveLength(1);
  });

  it("a lone approval item id (gated): the fixed TypeError and nothing changes", () => {
    const root = makeBook();
    const before = state(root);
    const entries = readLedger(root);
    const items = (): ApprovalItem[] => [
      { kind: "positions", id: `sha256:${lone}` },
    ];
    expect(() =>
      storeScopedVersion(
        root,
        { ...ctx, approval: { input: { text: "yes" }, items } },
        change,
      ),
    ).toThrow(refusal);
    expectUntouched(root, before, entries);
    expect(readdirSync(path.join(root, "positions"))).toEqual([]);
  });
});

describe("writeChangeSet called directly", () => {
  it("a lone approval mode: the fixed TypeError and nothing changes", () => {
    const root = makeBook();
    const before = state(root);
    const entries = readLedger(root);
    expect(() =>
      writeChangeSet(root, ctx, new Map([["notes/a.md", bytes("a\n")]]), true, {
        instruction: "yes",
        items: [],
        mode: `chat${lone}` as "chat",
      }),
    ).toThrow(refusal);
    expectUntouched(root, before, entries);
  });

  it("autocommit off, a lone path: the same, and the next write works", () => {
    const root = makeBook();
    const before = state(root);
    const entries = readLedger(root);
    expect(() =>
      writeChangeSet(
        root,
        ctx,
        new Map([[`notes/a${lone}.md`, bytes("a\n")]]),
        false,
      ),
    ).toThrow(refusal);
    expect(state(root)).toEqual(before);
    const next = writeChangeSet(
      root,
      ctx,
      new Map([["notes/a.md", bytes("a\n")]]),
      false,
    );
    expect(next.ok).toBe(true);
    expect(readLedger(root)).toHaveLength(entries.length + 1);
  });
});

describe("init (the only direct caller of writeChangeSet)", () => {
  it("a lone `now`: the fixed TypeError, no genesis file, no ledger, no commit, the lock released", () => {
    const book = path.join(tempDir(), "book");
    expect(() =>
      initBook({
        book,
        dispatch: undefined,
        profile: "interactive",
        now: NOW + lone,
        pid: process.pid,
        host: HOST,
      }),
    ).toThrow(refusal);
    for (const f of [
      LEDGER,
      ".capdesk/config.yaml",
      ".capdesk/state.yaml",
      ".gitattributes",
      ".gitignore",
      "instruments.yaml",
      "unknowns.yaml",
      ".capdesk/lock",
    ]) {
      expect(existsSync(path.join(book, f))).toBe(false);
    }
    expect(git(book, "status", "--porcelain", "-uall")).toBe("");
    expect(() => git(book, "rev-parse", "HEAD")).toThrow();
  });
});

describe("over-refusal traps", () => {
  it("a well-formed pair in every free field is written and reads back", () => {
    const root = makeBook();
    const pair = String.fromCodePoint(0x1f600);
    const result = applyChanges(
      root,
      {
        ...ctx,
        command: `test ${pair}`,
        approval: {
          input: { text: `yes ${pair}` },
          items: () => [{ kind: "policy", id: `sha256:${pair}` }],
        },
      },
      one(`notes/${pair}.md`),
    );
    expect(result.ok).toBe(true);
    const last = readLedger(root).at(-1);
    expect(last?.command).toBe(`test ${pair}`);
    expect(last?.approval?.instruction).toBe(`yes ${pair}`);
    expect(last?.files.map((f) => f.path)).toEqual([`notes/${pair}.md`]);
    const text = readFileSync(path.join(root, LEDGER));
    expect(() =>
      new TextDecoder("utf-8", { fatal: true }).decode(text),
    ).not.toThrow();
  });

  it("a U+FFFD path, a literal backslash-u text and U+2028 are not refused", () => {
    const root = makeBook();
    const instruction = `yes \\ud800 ${String.fromCharCode(0x2028)} ${REPLACEMENT}`;
    const result = applyChanges(
      root,
      {
        ...ctx,
        approval: { input: { text: instruction }, items: () => [] },
      },
      one(`notes/${REPLACEMENT}.md`),
    );
    expect(result.ok).toBe(true);
    expect(readLedger(root).at(-1)?.approval?.instruction).toBe(instruction);
  });
});
