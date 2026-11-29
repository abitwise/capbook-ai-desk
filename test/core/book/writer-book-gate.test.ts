// CAP-064 T1: the book check runs inside the writer (ADR-0026 gf-arch8 "Where
// NOT_A_BOOK sits"). Every entry that goes through onLockedBook refuses a root
// that is not a book before it touches the lock, the ledger or the config, and
// before the profile check.
import {
  cpSync,
  existsSync,
  readdirSync,
  readFileSync,
  renameSync,
  rmSync,
  symlinkSync,
} from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { notABook } from "../../../src/core/book/open.js";
import {
  applyChanges,
  applyChangesOrUnchanged,
  NO_CHANGE,
  type Build,
  type BuildOrUnchanged,
  type WriteContext,
} from "../../../src/core/book/writer.js";
import { storeScopedVersion } from "../../../src/core/positions/store.js";
import type { ScopedChange } from "../../../src/core/positions/version.js";
import {
  commitCount,
  HOST,
  ledger,
  makeBook,
  NOW,
  snapshot,
  tempDir,
} from "../../helpers/book.js";
import { importOrigin } from "../../helpers/versions.js";

const ctx: WriteContext = {
  command: "test gate",
  profile: "interactive",
  run: null,
  now: NOW,
  pid: process.pid,
  host: HOST,
};

const writeA: Build = () =>
  new Map([["a.txt", new TextEncoder().encode("a\n")]]);
const unchangedBuild: BuildOrUnchanged = () => ({
  unchanged: { ...NO_CHANGE },
});

const scoped: ScopedChange = {
  account: "A",
  asOf: "2026-11-01",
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

interface Fixture {
  root: string;
  copy: string;
}

/** A book whose `.capdesk` is a symlink to a copy outside the root. */
function linkedDir(): Fixture {
  const root = makeBook();
  const outside = tempDir();
  const copy = path.join(outside, "capdesk-copy");
  cpSync(path.join(root, ".capdesk"), copy, { recursive: true });
  rmSync(path.join(root, ".capdesk"), { recursive: true });
  symlinkSync(copy, path.join(root, ".capdesk"));
  return { root, copy };
}

/** The ledger line count of a `.capdesk` directory. */
function ledgerLines(capdesk: string): number {
  return readFileSync(path.join(capdesk, "ledger.jsonl"), "utf8")
    .split("\n")
    .filter((line) => line !== "").length;
}

function noLockFiles(dir: string): void {
  expect(existsSync(path.join(dir, "lock"))).toBe(false);
  expect(existsSync(path.join(dir, "lock.break"))).toBe(false);
}

function errorsOf(result: { ok: boolean; errors?: unknown }): unknown {
  expect(result.ok).toBe(false);
  return result.errors;
}

describe("CAP-064 T1: the writer's book check", () => {
  it("C1: a linked .capdesk gives NOT_A_BOOK and the outside copy is untouched", () => {
    const { root, copy } = linkedDir();
    expect(ledgerLines(copy)).toBe(1);
    noLockFiles(copy);
    const before = snapshot(copy);
    const commits = commitCount(root);
    const errors = errorsOf(applyChanges(root, ctx, writeA));
    expect(errors).toEqual(notABook(root));
    expect(errors).toMatchObject([{ code: "NOT_A_BOOK" }]);
    expect(snapshot(copy)).toEqual(before);
    expect(ledgerLines(copy)).toBe(1);
    noLockFiles(copy);
    expect(existsSync(path.join(root, "a.txt"))).toBe(false);
    expect(commitCount(root)).toBe(commits);
  });

  it("C2: a linked ledger gives NOT_A_BOOK; the target is byte-identical and no lock is made", () => {
    const root = makeBook();
    const target = path.join(tempDir(), "ledger.jsonl");
    const ledgerPath = path.join(root, ".capdesk/ledger.jsonl");
    renameSync(ledgerPath, target);
    symlinkSync(target, ledgerPath);
    const bytes = readFileSync(target);
    const errors = errorsOf(applyChanges(root, ctx, writeA));
    expect(errors).toEqual(notABook(root));
    expect(readFileSync(target).equals(bytes)).toBe(true);
    noLockFiles(path.join(root, ".capdesk"));
    expect(existsSync(path.join(root, "a.txt"))).toBe(false);
  });

  describe("C3: every entry through onLockedBook", () => {
    it("applyChanges", () => {
      const { root, copy } = linkedDir();
      const before = snapshot(copy);
      expect(errorsOf(applyChanges(root, ctx, writeA))).toEqual(notABook(root));
      expect(snapshot(copy)).toEqual(before);
    });

    it("applyChangesOrUnchanged gives NOT_A_BOOK, not NO_CHANGE", () => {
      const { root, copy } = linkedDir();
      const before = snapshot(copy);
      expect(
        errorsOf(applyChangesOrUnchanged(root, ctx, unchangedBuild)),
      ).toEqual(notABook(root));
      expect(snapshot(copy)).toEqual(before);
    });

    it("storeScopedVersion gives NOT_A_BOOK and adds nothing under positions/", () => {
      const { root, copy } = linkedDir();
      const before = snapshot(copy);
      const positions = readdirSync(path.join(root, "positions"));
      expect(errorsOf(storeScopedVersion(root, ctx, scoped))).toEqual(
        notABook(root),
      );
      expect(snapshot(copy)).toEqual(before);
      expect(readdirSync(path.join(root, "positions"))).toEqual(positions);
    });

    it("positive row: an ordinary book writes, 1 ledger line and 1 commit", () => {
      const root = makeBook();
      const lines = ledger(root).length;
      const commits = commitCount(root);
      expect(applyChanges(root, ctx, writeA).ok).toBe(true);
      expect(ledger(root)).toHaveLength(lines + 1);
      expect(commitCount(root)).toBe(commits + 1);
      expect(existsSync(path.join(root, "a.txt"))).toBe(true);
    });
  });

  it("order row: NOT_A_BOOK comes before PROFILE_DENIED", () => {
    const { root, copy } = linkedDir();
    const before = snapshot(copy);
    const errors = errorsOf(
      applyChanges(root, { ...ctx, profile: "readonly" }, writeA),
    );
    expect(errors).toEqual(notABook(root));
    expect(errors).toMatchObject([{ code: "NOT_A_BOOK" }]);
    expect(snapshot(copy)).toEqual(before);
  });

  it("an empty directory gives NOT_A_BOOK and nothing is created in it", () => {
    const root = tempDir();
    expect(errorsOf(applyChanges(root, ctx, writeA))).toEqual(notABook(root));
    expect(existsSync(path.join(root, ".capdesk"))).toBe(false);
  });
});
