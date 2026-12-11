// CAP-015 T6: storing a scoped position version through the guarded writer
// (ADR-0004, ADR-0006, ADR-0014; ADR-0026 gf-arch22 items 3 and 4). Criteria 1, 2,
// 5, 6 and 7 in stored form, on a book made by init, through the real writer and git.
import { readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { CODES } from "../../../src/core/codes.js";
import { stateYaml } from "../../../src/core/book/versions.js";
import {
  applyChanges,
  type WriteContext,
} from "../../../src/core/book/writer.js";
import { parseBook } from "../../../src/core/model/yaml.js";
import { storeScopedVersion } from "../../../src/core/positions/store.js";
import type {
  PositionVersion,
  ScopedChange,
} from "../../../src/core/positions/version.js";
import {
  commitCount,
  git,
  HOST,
  ledger,
  makeBook,
  NOW,
  recordHandEdit,
  snapshot,
} from "../../helpers/book.js";
import { importOrigin } from "../../helpers/versions.js";

const ctx: WriteContext = {
  command: "test store",
  profile: "interactive",
  run: null,
  now: NOW,
  pid: process.pid,
  host: HOST,
};

function changeA(asOf: string, quantity = "12.5"): ScopedChange {
  return {
    account: "A",
    asOf,
    positions: [
      {
        account: "A",
        instrument: "ETF-WORLD",
        quantity,
        cost_basis: "1234.56",
        currency: "EUR",
      },
    ],
    cash: [{ account: "A", currency: "EUR", amount: "500.00" }],
    origin: importOrigin("A"),
  };
}

function changeB(asOf: string): ScopedChange {
  return {
    account: "B",
    asOf,
    positions: [
      {
        account: "B",
        instrument: "BOND-EU",
        quantity: "3",
        cost_basis: "300.00",
        currency: "EUR",
      },
    ],
    cash: [{ account: "B", currency: "USD", amount: "10" }],
    origin: importOrigin("B"),
  };
}

const read = (root: string, rel: string) =>
  readFileSync(path.join(root, rel), "utf8");

function parsed(root: string, rel: string): PositionVersion {
  const r = parseBook(read(root, rel));
  if (!r.ok) throw new Error(`not YAML: ${rel}`);
  return r.value as PositionVersion;
}

function heads(root: string): { policy: unknown; positions: unknown } {
  const r = parseBook(read(root, ".capdesk/state.yaml"));
  if (!r.ok) throw new Error("state.yaml is not YAML");
  return r.value as { policy: unknown; positions: unknown };
}

const versionFiles = (root: string) =>
  readdirSync(path.join(root, "positions")).sort();

function stored(
  root: string,
  change: ScopedChange,
): { id: string; file: string } {
  const r = storeScopedVersion(root, ctx, change);
  if (!r.ok || r.id === undefined || r.file === undefined) {
    throw new Error("store failed");
  }
  return { id: r.id, file: r.file };
}

/** V1 with accounts A and B, built by two scoped stores (A, then B). */
function bookWithAB(): { root: string; head: { id: string; file: string } } {
  const root = makeBook();
  stored(root, changeA("2026-11-01"));
  return { root, head: stored(root, changeB("2026-11-02")) };
}

describe("storeScopedVersion (CAP-015 T6)", () => {
  it("init's state.yaml bytes equal stateYaml with null heads", () => {
    const root = makeBook();
    expect(read(root, ".capdesk/state.yaml")).toBe(
      stateYaml({ policy: null, positions: null }),
    );
  });

  it("numbers the first store 0001 and the second 0002, each named by its id16", () => {
    const root = makeBook();
    const first = stored(root, changeA("2026-11-01"));
    const second = stored(root, changeB("2026-11-02"));
    expect(first.file).toBe(`positions/0001-${first.id.slice(7, 23)}.yaml`);
    expect(second.file).toBe(`positions/0002-${second.id.slice(7, 23)}.yaml`);
    expect(parsed(root, first.file).parent).toBeNull();
    expect(parsed(root, second.file).parent).toBe(first.id);
  });

  it("criterion 1: a change scoped to A carries B forward byte-identical, links the parent and moves the head", () => {
    const { root, head } = bookWithAB();
    const entries = ledger(root).length;
    const commits = commitCount(root);
    const next = stored(root, changeA("2026-11-03", "13"));

    const before = parsed(root, head.file);
    const after = parsed(root, next.file);
    const isB = (r: { account: string }) => r.account === "B";
    expect(after.positions.filter(isB)).toEqual(before.positions.filter(isB));
    expect(after.cash.filter(isB)).toEqual(before.cash.filter(isB));
    expect(after.accounts.filter(isB)).toEqual([
      { account: "B", as_of: "2026-11-02" },
    ]);
    // Byte-identical: B's serialised list items (accounts, positions, cash) are
    // the same text in both files. The first block holds the origin, so skip it.
    const bLines = (text: string) =>
      text
        .split(/(?=\n {2}- )/)
        .filter((block) => block.startsWith("\n  - ") && block.includes('"B"'));
    expect(bLines(read(root, next.file))).toEqual(
      bLines(read(root, head.file)),
    );
    expect(bLines(read(root, head.file))).toHaveLength(3);

    expect(after.parent).toBe(head.id);
    expect(after.positions.find((r) => r.account === "A")?.quantity).toBe("13");
    expect(heads(root)).toEqual({ policy: null, positions: next.id });
    const added = ledger(root).slice(entries);
    expect(added).toHaveLength(1);
    expect((added[0]?.files as { path: string }[]).map((f) => f.path)).toEqual([
      ".capdesk/state.yaml",
      next.file,
    ]);
    expect(commitCount(root)).toBe(commits + 1);
  });

  it("keeps the policy head when it moves the positions head", () => {
    const root = makeBook();
    const policy = `sha256:${"c".repeat(64)}`;
    writeFileSync(
      path.join(root, ".capdesk/state.yaml"),
      stateYaml({ policy, positions: null }),
    );
    // CAP-009 class A: the hand edit is recorded, so step 2a passes.
    recordHandEdit(root, ".capdesk/state.yaml");
    const next = stored(root, changeA("2026-11-01"));
    expect(heads(root)).toEqual({ policy, positions: next.id });
  });

  it("criterion 2: replacing a stored version with different bytes is exit-2 FILE_IMMUTABLE, the file unchanged", () => {
    const { root, head } = bookWithAB();
    const bytes = read(root, head.file);
    const result = applyChanges(
      root,
      ctx,
      () => new Map([[head.file, new TextEncoder().encode(`${bytes}#\n`)]]),
    );
    expect(result).toMatchObject({
      ok: false,
      errors: [{ code: "FILE_IMMUTABLE", file: head.file }],
    });
    expect(CODES.FILE_IMMUTABLE.exit).toBe(2);
    expect(read(root, head.file)).toBe(bytes);
  });

  it("criterion 5: an identical change warns NO_CHANGE and writes nothing", () => {
    const { root } = bookWithAB();
    const before = snapshot(root);
    const files = versionFiles(root);
    const entries = ledger(root).length;
    const result = storeScopedVersion(root, ctx, changeA("2026-11-01"));
    expect(result).toEqual({
      ok: true,
      warnings: [
        { code: "NO_CHANGE", message: "no change; nothing was written" },
      ],
    });
    expect(versionFiles(root)).toEqual(files);
    expect(ledger(root)).toHaveLength(entries);
    expect(snapshot(root)).toEqual(before);
    expect(git(root, "rev-parse", "HEAD")).toBe(before.head + "\n");
  });

  it("criterion 5: a quantity of 12.50 against the head's 12.5 stores a new version, no NO_CHANGE", () => {
    const { root, head } = bookWithAB();
    const result = storeScopedVersion(
      root,
      ctx,
      changeA("2026-11-01", "12.50"),
    );
    expect(result).toMatchObject({ ok: true, warnings: [] });
    expect(result.ok && result.id).not.toBe(head.id);
    expect(versionFiles(root)).toHaveLength(3);
  });

  it("criterion 6: an as-of earlier than A's head as-of is exit-2 AS_OF_BEFORE_HEAD, the book unchanged", () => {
    const { root } = bookWithAB();
    const before = snapshot(root);
    const result = storeScopedVersion(root, ctx, changeA("2026-10-31"));
    expect(result).toEqual({
      ok: false,
      errors: [
        {
          code: "AS_OF_BEFORE_HEAD",
          message: "the as-of is earlier than the account's current as-of",
          field: "as-of",
          hint: "pass an as-of on or after the account's current as-of",
        },
      ],
      warnings: [],
    });
    expect(CODES.AS_OF_BEFORE_HEAD.exit).toBe(2);
    expect(snapshot(root)).toEqual(before);
  });

  it("a head whose file is gone refuses with FILE_MISSING and data.missing, the book unchanged", () => {
    const { root, head } = bookWithAB();
    rmSync(path.join(root, head.file));
    // CAP-009 class A: the hand delete is recorded, so step 2a passes and the
    // build's head read under test runs.
    recordHandEdit(root, head.file);
    const before = snapshot(root);
    const result = storeScopedVersion(root, ctx, changeA("2026-11-03"));
    expect(result).toMatchObject({
      ok: false,
      errors: [{ code: "FILE_MISSING", field: "positions" }],
      data: { missing: { positions: head.id } },
    });
    expect(result.ok || result.errors).toHaveLength(1);
    expect(snapshot(root)).toEqual(before);
  });

  it("a changed byte in the head file refuses with FILE_MODIFIED naming it, the book unchanged", () => {
    const { root, head } = bookWithAB();
    const file = path.join(root, head.file);
    writeFileSync(file, read(root, head.file).replace('"3"', '"4"'));
    const before = snapshot(root);
    const result = storeScopedVersion(root, ctx, changeA("2026-11-03"));
    expect(result).toMatchObject({
      ok: false,
      errors: [{ code: "FILE_MODIFIED", file: head.file }],
    });
    expect(result.ok || result.errors).toHaveLength(1);
    expect(result).not.toHaveProperty("data");
    expect(snapshot(root)).toEqual(before);
  }, 10_000);

  it("criterion 7: account ids NO and one holding U+202E, U+200B and U+0085 are stored exactly and escaped", () => {
    const root = makeBook();
    const odd = `X${String.fromCodePoint(0x202e, 0x200b, 0x85)}Y`;
    const scoped = (account: string, asOf: string): ScopedChange => ({
      account,
      asOf,
      positions: [
        {
          account,
          instrument: "ETF-WORLD",
          quantity: "1",
          cost_basis: "1",
          currency: "EUR",
        },
      ],
      cash: [],
      origin: importOrigin(account),
    });
    const first = stored(root, scoped("NO", "2026-11-01"));
    const second = stored(root, scoped(odd, "2026-11-02"));
    for (const v of [first, second]) {
      const text = read(root, v.file);
      for (const cp of [0x202e, 0x200b, 0x85]) {
        expect(text.includes(String.fromCodePoint(cp))).toBe(false);
      }
      expect(text).toContain('"account": "NO"');
    }
    expect(parsed(root, first.file).accounts.map((a) => a.account)).toEqual([
      "NO",
    ]);
    const back = parsed(root, second.file);
    expect(back.accounts.map((a) => a.account)).toEqual(["NO", odd]);
    expect(back.positions.map((r) => r.account)).toEqual(["NO", odd]);
    expect(back.origin).toMatchObject({ account: odd });
  });
});
