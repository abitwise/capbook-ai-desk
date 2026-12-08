// CAP-015 QE delta (cap-015-qe2) for the T8 fix: inputs schema 1 refuses that
// the T8 tests do not list, the refusal at the NO_CHANGE boundary, repeated
// refusals, the TypeError carrying no book text (Compliance C3), and NO_CHANGE
// results sharing nothing. The book is made by init and written through the
// real writer and git.
import { readdirSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { NO_CHANGE, type WriteContext } from "../../../src/core/book/writer.js";
import { storeScopedVersion } from "../../../src/core/positions/store.js";
import type { ScopedChange } from "../../../src/core/positions/version.js";
import {
  git,
  HOST,
  ledger,
  makeBook,
  NOW,
  snapshot,
} from "../../helpers/book.js";
import { IMPORT_FILE, importOrigin } from "../../helpers/versions.js";

const MESSAGE =
  "storeScopedVersion: the built version does not fit position version schema 1";

const ctx: WriteContext = {
  command: "test store qe2",
  profile: "interactive",
  run: null,
  now: NOW,
  pid: process.pid,
  host: HOST,
};

type Position = ScopedChange["positions"][number];
type Cash = ScopedChange["cash"][number];
type ImportOrigin = Extract<ScopedChange["origin"], { kind: "import" }>;

function origin(
  account: string,
  over: Partial<ImportOrigin> = {},
): ImportOrigin {
  return {
    kind: "import",
    account,
    file: IMPORT_FILE,
    format: "csv",
    source: "generic",
    ...over,
  };
}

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

function stored(root: string, c: ScopedChange): { id: string; file: string } {
  const r = storeScopedVersion(root, ctx, c);
  if (!r.ok || r.id === undefined || r.file === undefined) {
    throw new Error("store failed");
  }
  return { id: r.id, file: r.file };
}

const listing = (root: string): string[] =>
  readdirSync(path.join(root, "positions")).sort();

/** Head V1 = positions/0002-<id16>.yaml: A at 2026-11-01, then B at 2026-11-02. */
function bookWithAB(): string {
  const root = makeBook();
  stored(root, change("A", "2026-11-01"));
  stored(
    root,
    change(
      "B",
      "2026-11-02",
      [position("B", { instrument: "BOND-EU", quantity: "3" })],
      [cash("B", { currency: "USD", amount: "10" })],
    ),
  );
  return root;
}

function thrownBy(fn: () => unknown): unknown {
  try {
    fn();
  } catch (e) {
    return e;
  }
  return undefined;
}

/** The fixed TypeError, with nothing attached beyond its message. */
function expectFixedTypeError(e: unknown): void {
  expect(e).toBeInstanceOf(TypeError);
  const err = e as TypeError;
  expect(err.message).toBe(MESSAGE);
  expect(String(err)).toBe(`TypeError: ${MESSAGE}`);
  expect(err.cause).toBeUndefined();
  expect(Object.keys(err)).toEqual([]);
}

/** Refused before any write: same snapshot, ledger, HEAD and listing. */
function expectRefusedUnchanged(root: string, bad: ScopedChange): void {
  const before = snapshot(root);
  const entries = ledger(root).length;
  const rev = git(root, "rev-parse", "HEAD");
  const files = listing(root);

  expectFixedTypeError(thrownBy(() => storeScopedVersion(root, ctx, bad)));

  expect(snapshot(root)).toEqual(before);
  expect(Object.keys(snapshot(root).files)).not.toContain(".capdesk/lock");
  expect(ledger(root)).toHaveLength(entries);
  expect(git(root, "rev-parse", "HEAD")).toBe(rev);
  expect(listing(root)).toEqual(files);
}

// Values a caller can pass at run time despite the types (an untyped CSV row).
const loose = <T>(v: unknown): T => v as T;

const cases: { name: string; bad: ScopedChange }[] = [
  ...["1e3", "12.", ".5", "01", "1,5", " 12.5", "+1", "", "NaN", "--1"].map(
    (q) => ({
      name: `quantity ${JSON.stringify(q)}`,
      bad: change("A", "2026-11-03", [position("A", { quantity: q })]),
    }),
  ),
  {
    name: "quantity as the number 12.5",
    bad: change("A", "2026-11-03", [
      position("A", { quantity: loose<string>(12.5) }),
    ]),
  },
  {
    name: "quantity missing",
    bad: change("A", "2026-11-03", [
      position("A", { quantity: loose<string>(undefined) }),
    ]),
  },
  {
    name: 'cost_basis "abc"',
    bad: change("A", "2026-11-03", [position("A", { cost_basis: "abc" })]),
  },
  {
    name: 'cash amount "1.000,00"',
    bad: change("A", "2026-11-03", undefined, [
      cash("A", { amount: "1.000,00" }),
    ]),
  },
  ...["EU", "EURO", "", "E1R", "ÉUR"].map((c) => ({
    name: `position currency ${JSON.stringify(c)}`,
    bad: change("A", "2026-11-03", [position("A", { currency: c })]),
  })),
  {
    name: 'cash currency "usd"',
    bad: change("A", "2026-11-03", undefined, [cash("A", { currency: "usd" })]),
  },
  {
    name: 'instrument "-ETF"',
    bad: change("A", "2026-11-03", [position("A", { instrument: "-ETF" })]),
  },
  {
    name: "missing asOf on a new account C",
    bad: change("C", loose<string>(undefined)),
  },
  {
    name: 'asOf "" on a new account C',
    bad: change("C", ""),
  },
  {
    name: 'asOf "2026-11-3" on a new account C',
    bad: change("C", "2026-11-3"),
  },
  {
    name: 'asOf "2026-11-03T00:00:00Z" on A',
    bad: change("A", "2026-11-03T00:00:00Z"),
  },
  {
    name: "origin file that is not a full id",
    bad: {
      ...change("A", "2026-11-03"),
      origin: origin("A", { file: "sha256:1" }),
    },
  },
  {
    name: 'origin source ""',
    bad: {
      ...change("A", "2026-11-03"),
      origin: origin("A", { source: "" }),
    },
  },
  {
    name: "manual origin with no accounts",
    bad: {
      ...change("A", "2026-11-03"),
      origin: {
        kind: "manual",
        accounts: [],
        file: IMPORT_FILE,
        format: "trades",
      },
    },
  },
];

describe("storeScopedVersion guard, inputs beyond the T8 list (cap-015-qe2)", () => {
  it.each(cases)(
    "refuses $name before any write; a valid store follows",
    ({ bad }) => {
      const root = bookWithAB();
      const head = listing(root).at(-1);
      expect(head).toMatch(/^0002-[0-9a-f]{16}\.yaml$/);

      expectRefusedUnchanged(root, bad);

      const next = stored(root, change("A", "2026-11-03"));
      expect(next.file).toMatch(/^positions\/0003-[0-9a-f]{16}\.yaml$/);
    },
  );
});

describe("storeScopedVersion guard, sequences (cap-015-qe2)", () => {
  it("refuses a bad row at the head's own as-of instead of NO_CHANGE", () => {
    const root = bookWithAB();
    expectRefusedUnchanged(
      root,
      change("A", "2026-11-01", [position("A", { quantity: "abc" })]),
    );
  });

  it("three refusals in a row leave the lock free; NO_CHANGE and a valid store follow", () => {
    const root = bookWithAB();
    const bad = change("A", "2026-11-03", [position("A", { currency: "eur" })]);
    for (let i = 0; i < 3; i += 1) expectRefusedUnchanged(root, bad);

    const before = snapshot(root);
    const same = storeScopedVersion(root, ctx, change("A", "2026-11-01"));
    expect(same).toEqual({ ok: true, warnings: [{ ...NO_CHANGE }] });
    expect(snapshot(root)).toEqual(before);

    const next = stored(root, change("A", "2026-11-03"));
    expect(next.file).toMatch(/^positions\/0003-[0-9a-f]{16}\.yaml$/);
    expect(ledger(root)).toHaveLength(4);
  }, 10_000);

  it("the thrown error's message and stack hold no book text (C3)", () => {
    const root = makeBook();
    const account = "QEACCOUNTMARKER";
    const bad: ScopedChange = {
      account,
      asOf: "2026-11-01",
      positions: [
        position(account, {
          instrument: "QEINSTRUMENTMARKER",
          quantity: "QEQUANTITYMARKER",
          cost_basis: "987654.321",
        }),
      ],
      cash: [cash(account, { amount: "13579.24680" })],
      origin: origin(account, {
        source: "QESOURCEMARKER",
        format: "QEFORMATMARKER",
      }),
    };
    const e = thrownBy(() => storeScopedVersion(root, ctx, bad));
    expectFixedTypeError(e);
    const text = `${String(e)}\n${(e as Error).stack ?? ""}`;
    for (const v of [
      account,
      "QEINSTRUMENTMARKER",
      "QEQUANTITYMARKER",
      "987654.321",
      "13579.24680",
      "QESOURCEMARKER",
      "QEFORMATMARKER",
      root,
    ]) {
      expect(text).not.toContain(v);
    }
    // No book file name; the source path src/core/positions/ may appear.
    expect(text).not.toMatch(/positions\/[0-9]{4}-/);
  });
});

describe("storeScopedVersion NO_CHANGE results share nothing (cap-015-qe2)", () => {
  it("each result has its own warnings array and warning object", () => {
    const root = bookWithAB();
    const same = () => change("A", "2026-11-01");
    const r1 = storeScopedVersion(root, ctx, same());
    const r2 = storeScopedVersion(root, ctx, same());
    expect(r1).toEqual({ ok: true, warnings: [{ ...NO_CHANGE }] });
    expect(r1.warnings).not.toBe(r2.warnings);
    expect(r1.warnings[0]).not.toBe(r2.warnings[0]);
    expect(r1.warnings[0]).not.toBe(NO_CHANGE);

    r1.warnings.push({ code: "NO_CHANGE", message: "extra" });
    const w1 = r1.warnings[0];
    if (w1 === undefined) throw new Error("expected a warning");
    w1.code = loose<typeof w1.code>("MUTATED");
    Object.assign(w1, { hint: "MUTATED" });

    const r3 = storeScopedVersion(root, ctx, same());
    expect(r2).toEqual({ ok: true, warnings: [{ ...NO_CHANGE }] });
    expect(r3).toEqual({
      ok: true,
      warnings: [
        { code: "NO_CHANGE", message: "no change; nothing was written" },
      ],
    });
    expect(NO_CHANGE).toEqual({
      code: "NO_CHANGE",
      message: "no change; nothing was written",
    });
  });
});
