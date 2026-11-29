// CAP-015 T8: storeScopedVersion refuses a built version that does not fit
// position version schema 1 before anything is written (G1), and each NO_CHANGE
// result is its own object (G2). The book is made by init and written through
// the real writer and git.
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { NO_CHANGE, type WriteContext } from "../../../src/core/book/writer.js";
import { parseBook } from "../../../src/core/model/yaml.js";
import { storeScopedVersion } from "../../../src/core/positions/store.js";
import type { ScopedChange } from "../../../src/core/positions/version.js";
import {
  commitCount,
  git,
  HOST,
  ledger,
  makeBook,
  NOW,
  snapshot,
} from "../../helpers/book.js";
import { importOrigin } from "../../helpers/versions.js";

const MESSAGE =
  "storeScopedVersion: the built version does not fit position version schema 1";

const ctx: WriteContext = {
  command: "test store guard",
  profile: "interactive",
  run: null,
  now: NOW,
  pid: process.pid,
  host: HOST,
};

type Position = ScopedChange["positions"][number];
type Cash = ScopedChange["cash"][number];

function position(account: string, over: Partial<Position> = {}): Position {
  return {
    account,
    instrument: "ETF-WORLD",
    quantity: "12.5",
    cost_basis: "1234.56",
    currency: "EUR",
    ...over,
  };
}

function cash(account: string, over: Partial<Cash> = {}): Cash {
  return { account, currency: "EUR", amount: "500.00", ...over };
}

function change(
  account: string,
  asOf: string,
  positions: Position[] = [position(account)],
  cashRows: Cash[] = [cash(account)],
): ScopedChange {
  return {
    account,
    asOf,
    positions,
    cash: cashRows,
    origin: importOrigin(account),
  };
}

function changeB(asOf: string): ScopedChange {
  return change(
    "B",
    asOf,
    [
      position("B", {
        instrument: "BOND-EU",
        quantity: "3",
        cost_basis: "300.00",
      }),
    ],
    [cash("B", { currency: "USD", amount: "10" })],
  );
}

function stored(root: string, c: ScopedChange): { id: string; file: string } {
  const r = storeScopedVersion(root, ctx, c);
  if (!r.ok || r.id === undefined || r.file === undefined) {
    throw new Error("store failed");
  }
  return { id: r.id, file: r.file };
}

const positionsListing = (root: string): string[] => {
  try {
    return readdirSync(path.join(root, "positions")).sort();
  } catch {
    return [];
  }
};

function parentOf(root: string, rel: string): unknown {
  const r = parseBook(readFileSync(path.join(root, rel), "utf8"));
  if (!r.ok) throw new Error(`not YAML: ${rel}`);
  return (r.value as { parent: unknown }).parent;
}

/** V1 = positions/0002-<id16>.yaml, built by two valid stores (A, then B). */
function bookWithAB(): { root: string; head: { id: string; file: string } } {
  const root = makeBook();
  stored(root, change("A", "2026-11-01"));
  return { root, head: stored(root, changeB("2026-11-02")) };
}

/** Row values a leaking message could hold; one-letter accounts are skipped. */
function rowValues(c: ScopedChange): string[] {
  const values = [
    c.account,
    c.asOf,
    ...c.positions.flatMap((r) => Object.values(r)),
    ...c.cash.flatMap((r) => Object.values(r)),
  ];
  return [...new Set(values)].filter((v) => v.length >= 2);
}

/** The store throws the fixed TypeError; the message names no row value (C3). */
function expectFixedThrow(root: string, bad: ScopedChange): void {
  let thrown: unknown;
  try {
    storeScopedVersion(root, ctx, bad);
  } catch (e) {
    thrown = e;
  }
  expect(thrown).toBeInstanceOf(TypeError);
  const message = (thrown as Error).message;
  expect(message).toBe(MESSAGE);
  for (const value of rowValues(bad)) {
    expect(message).not.toContain(value);
  }
}

const cases: { name: string; bad: ScopedChange }[] = [
  {
    name: 'quantity "abc" on the ETF-WORLD row',
    bad: change("A", "2026-11-03", [position("A", { quantity: "abc" })]),
  },
  {
    name: 'position row currency "eur"',
    bad: change("A", "2026-11-03", [position("A", { currency: "eur" })]),
  },
  {
    name: 'instrument "etf"',
    bad: change("A", "2026-11-03", [position("A", { instrument: "etf" })]),
  },
  {
    name: "duplicate position rows (A, ETF-WORLD)",
    bad: change("A", "2026-11-03", [
      position("A", { quantity: "1" }),
      position("A", { quantity: "2" }),
    ]),
  },
  {
    name: "duplicate cash rows (A, EUR)",
    bad: change(
      "A",
      "2026-11-03",
      [position("A")],
      [cash("A", { amount: "1" }), cash("A", { amount: "2" })],
    ),
  },
  {
    name: 'asOf "2026-02-30" on a new account C',
    bad: change("C", "2026-02-30"),
  },
  {
    name: 'asOf "yesterday" on a new account C',
    bad: change("C", "yesterday"),
  },
  {
    name: 'empty account ""',
    bad: change("", "2026-11-03"),
  },
];

describe("storeScopedVersion schema guard (CAP-015 T8, G1)", () => {
  it.each(cases)(
    "refuses $name with a fixed TypeError and writes nothing",
    ({ bad }) => {
      const { root, head } = bookWithAB();
      expect(head.file).toMatch(/^positions\/0002-[0-9a-f]{16}\.yaml$/);
      const before = snapshot(root);
      const entries = ledger(root).length;
      const rev = git(root, "rev-parse", "HEAD");
      const listing = positionsListing(root);

      expectFixedThrow(root, bad);

      expect(snapshot(root)).toEqual(before);
      expect(Object.keys(before.files)).not.toContain(".capdesk/lock");
      expect(ledger(root)).toHaveLength(entries);
      expect(git(root, "rev-parse", "HEAD")).toBe(rev);
      expect(positionsListing(root)).toEqual(listing);

      // The head is still readable and the lock is free.
      const next = stored(root, change("A", "2026-11-03", [position("A")]));
      expect(next.file).toMatch(/^positions\/0003-[0-9a-f]{16}\.yaml$/);
      expect(parentOf(root, next.file)).toBe(head.id);
    },
  );

  it('refuses quantity "abc" on a book with no head and writes nothing', () => {
    const root = makeBook();
    const bad = change("A", "2026-11-01", [position("A", { quantity: "abc" })]);
    const before = snapshot(root);
    const rev = git(root, "rev-parse", "HEAD");
    const commits = commitCount(root);
    expect(ledger(root)).toHaveLength(1);
    expect(positionsListing(root)).toEqual([]);

    expectFixedThrow(root, bad);

    expect(snapshot(root)).toEqual(before);
    expect(Object.keys(before.files)).not.toContain(".capdesk/lock");
    expect(ledger(root)).toHaveLength(1);
    expect(git(root, "rev-parse", "HEAD")).toBe(rev);
    expect(commitCount(root)).toBe(commits);
    expect(positionsListing(root)).toEqual([]);

    const next = stored(root, change("A", "2026-11-01"));
    expect(next.file).toMatch(/^positions\/0001-[0-9a-f]{16}\.yaml$/);
    expect(parentOf(root, next.file)).toBeNull();
  });
});

describe("storeScopedVersion NO_CHANGE result (CAP-015 T8, G2)", () => {
  it("returns a fresh NO_CHANGE warning each time; mutating one leaves the next and the constant intact", () => {
    const { root } = bookWithAB();
    const same = () => change("A", "2026-11-01");

    const r1 = storeScopedVersion(root, ctx, same());
    if (!r1.ok) throw new Error("expected ok");
    const w1 = r1.warnings[0];
    if (w1 === undefined) throw new Error("expected a warning");
    expect(() => {
      w1.message = "MUTATED";
    }).not.toThrow();

    const r2 = storeScopedVersion(root, ctx, same());
    expect(r2).toEqual({
      ok: true,
      warnings: [
        { code: "NO_CHANGE", message: "no change; nothing was written" },
      ],
    });
    if (!r2.ok) throw new Error("expected ok");
    expect(r1.warnings[0]).not.toBe(r2.warnings[0]);
    expect(NO_CHANGE.message).toBe("no change; nothing was written");
  });
});
