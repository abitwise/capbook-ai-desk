// CAP-009 QE, Orchestrator note 7fdd0ffa item 4. Three older tests now pass
// because step 2a refuses first with the same code, so the check each one names
// (the store's head read under the lock) is never reached:
// - store.test "a changed byte in the head file refuses with FILE_MODIFIED";
// - writer-approval-unchanged-qe "a missing head file, with an approval: the
//   build runs and reports FILE_MISSING";
// - cap015-qe "a head file swapped for a symlink to an intact copy is
//   FILE_MODIFIED, never followed".
// Each test below reaches the head read itself. The first two record the hand
// edit so step 2a passes; the third swaps the head for a link after step 2a has
// passed (a race inside the lock), through a seam on readHeads, because a link
// at a ledgered path can never pass step 2a.
import { readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it, vi } from "vitest";
import type { WriteContext } from "../../../src/core/book/writer.js";
import { storeScopedVersion } from "../../../src/core/positions/store.js";
import type { ScopedChange } from "../../../src/core/positions/version.js";
import {
  HOST,
  ledger,
  makeBook,
  NOW,
  recordHandEdit,
  snapshot,
  tempDir,
} from "../../helpers/book.js";
import { importOrigin } from "../../helpers/versions.js";

const swap = vi.hoisted(() => ({
  before: undefined as (() => void) | undefined,
}));

vi.mock("../../../src/core/book/versions.js", async (importOriginal) => {
  const real =
    await importOriginal<typeof import("../../../src/core/book/versions.js")>();
  return {
    ...real,
    readHeads: (root: string) => {
      const hook = swap.before;
      swap.before = undefined;
      hook?.();
      return real.readHeads(root);
    },
  };
});

const ctx: WriteContext = {
  command: "test store",
  profile: "interactive",
  run: null,
  now: NOW,
  pid: process.pid,
  host: HOST,
};

function change(asOf: string, quantity = "12.5"): ScopedChange {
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

function bookWithHead(): { root: string; id: string; file: string } {
  const root = makeBook();
  const first = storeScopedVersion(root, ctx, change("2026-11-01"));
  if (!first.ok || first.file === undefined || first.id === undefined) {
    throw new Error("setup store");
  }
  return { root, id: first.id, file: first.file };
}

const codes = (ws: { code: string }[]) => ws.map((w) => w.code);

describe("7fdd0ffa item 4: the store's head read is reached, not only step 2a", () => {
  it("store.test 'changed head byte': unrecorded, step 2a refuses (OUT_OF_BAND_PENDING); recorded, the head read refuses with FILE_MODIFIED naming the head", () => {
    const { root, file } = bookWithHead();
    const abs = path.join(root, file);
    writeFileSync(abs, readFileSync(abs, "utf8").replace('"12.5"', '"13.5"'));
    // As store.test runs it: step 2a answers first.
    const pre = storeScopedVersion(root, ctx, change("2026-11-03"));
    expect(!pre.ok && pre.errors.map((e) => [e.code, e.file])).toEqual([
      ["FILE_MODIFIED", file],
    ]);
    expect(codes(pre.warnings)).toEqual(["OUT_OF_BAND_PENDING"]);
    // Recorded: step 2a passes; the content-addressed head read refuses.
    recordHandEdit(root, file);
    const before = snapshot(root);
    const n = ledger(root).length;
    const r = storeScopedVersion(root, ctx, change("2026-11-03"));
    expect(r.ok).toBe(false);
    if (r.ok) return;
    expect(r.errors.map((e) => [e.code, e.file])).toEqual([
      ["FILE_MODIFIED", file],
    ]);
    expect(r.warnings).toEqual([]);
    expect(r).not.toHaveProperty("data");
    expect(ledger(root)).toHaveLength(n);
    expect(snapshot(root)).toEqual(before);
  });

  it("writer-approval-unchanged-qe 'missing head, with an approval': recorded, the build runs after the approval and reports FILE_MISSING with data.missing", () => {
    const { root, id, file } = bookWithHead();
    rmSync(path.join(root, file));
    const approved: WriteContext = {
      ...ctx,
      approval: {
        input: { text: "yes" },
        items: () => [{ kind: "positions", id: `sha256:${"c".repeat(64)}` }],
      },
    };
    // As the older test runs it: step 2a answers first, the build never runs.
    const pre = storeScopedVersion(root, approved, change("2026-11-03"));
    expect(!pre.ok && pre.errors.map((e) => e.code)).toEqual(["FILE_MISSING"]);
    expect(codes(pre.warnings)).toEqual(["OUT_OF_BAND_PENDING"]);
    expect(pre).not.toHaveProperty("data");
    // Recorded as a delete: step 2a passes, the approval is accepted, the build runs.
    recordHandEdit(root, file);
    const before = snapshot(root);
    const r = storeScopedVersion(root, approved, change("2026-11-03"));
    expect(r).toMatchObject({
      ok: false,
      errors: [{ code: "FILE_MISSING", field: "positions" }],
      warnings: [],
      data: { missing: { positions: id } },
    });
    expect(r.ok || r.errors).toHaveLength(1);
    expect(snapshot(root)).toEqual(before);
  });

  it("cap015-qe 'head swapped for a symlink': swapped after step 2a passed, inside the lock, the head read refuses with FILE_MODIFIED and never follows it", () => {
    const { root, file } = bookWithHead();
    const abs = path.join(root, file);
    const copy = path.join(tempDir(), "copy.yaml");
    const bytes = readFileSync(abs);
    writeFileSync(copy, bytes);
    const before = snapshot(root);
    const n = ledger(root).length;
    let swapped = false;
    swap.before = () => {
      rmSync(abs);
      symlinkSync(copy, abs);
      swapped = true;
    };
    const r = storeScopedVersion(root, ctx, change("2026-11-02", "14"));
    expect(swapped).toBe(true);
    expect(r.ok).toBe(false);
    if (r.ok) return;
    expect(r.errors.map((e) => [e.code, e.file])).toEqual([
      ["FILE_MODIFIED", file],
    ]);
    expect(r.warnings).toEqual([]);
    expect(readFileSync(copy)).toEqual(bytes);
    // Only the swap changed the book: no ledger entry, no new version, HEAD kept.
    const after = snapshot(root);
    expect(after.head).toBe(before.head);
    expect(after.commits).toBe(before.commits);
    expect(Object.keys(after.files)).toEqual(Object.keys(before.files));
    expect(ledger(root)).toHaveLength(n);
  });
});
