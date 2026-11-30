// CAP-015 QE (subtask cap-015-qe): break tests for the position store, the
// stored-version read and the diff (ADR-0006 gf-arch22/24/25, ADR-0014,
// ADR-0026 gf-arch22 items 1 to 4, ADR-0007 gf-arch22, ADR-0002 rules 3 and 4,
// NFR-01, NFR-10, NFR-14). Behaviour only; no production code is changed.
import { createHash } from "node:crypto";
import {
  chmodSync,
  readdirSync,
  readFileSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import path from "node:path";
import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { inEscapeSet } from "../../../src/core/model/escape.js";
import { sha256 } from "../../../src/core/model/hash.js";
import { byCodeUnit } from "../../../src/core/model/order.js";
import { parseBook, stringifyBook } from "../../../src/core/model/yaml.js";
import { readVersion } from "../../../src/core/book/versions.js";
import type { WriteContext } from "../../../src/core/book/writer.js";
import { diffVersions } from "../../../src/core/positions/diff.js";
import { storeScopedVersion } from "../../../src/core/positions/store.js";
import {
  parseVersion,
  serializeVersion,
  type CashRow,
  type PositionRow,
  type PositionVersion,
  type ScopedChange,
} from "../../../src/core/positions/version.js";
import {
  commitCount,
  HOST,
  ledger,
  makeBook,
  NOW,
  recordHandEdit,
  snapshot,
  tempDir,
} from "../../helpers/book.js";
import { importOrigin, IMPORT_FILE } from "../../helpers/versions.js";

const ctx: WriteContext = {
  command: "test store qe",
  profile: "interactive",
  run: null,
  now: NOW,
  pid: process.pid,
  host: HOST,
};

const isRoot = process.getuid?.() === 0;

const fileHash = (root: string, rel: string) =>
  `sha256:${createHash("sha256")
    .update(readFileSync(path.join(root, rel)))
    .digest("hex")}`;

function change(
  account: string,
  asOf: string,
  rows: { quantity?: string; amount?: string; reversed?: boolean } = {},
): ScopedChange {
  const positions: PositionRow[] = [
    {
      account,
      instrument: "ETF-WORLD",
      quantity: rows.quantity ?? "12.5",
      cost_basis: "1234.56",
      currency: "EUR",
    },
    {
      account,
      instrument: "BOND-EU",
      quantity: "3",
      cost_basis: "300.00",
      currency: "EUR",
    },
  ];
  const cash: CashRow[] = [
    { account, currency: "EUR", amount: rows.amount ?? "500.00" },
    { account, currency: "USD", amount: "10" },
  ];
  return {
    account,
    asOf,
    positions: rows.reversed ? [...positions].reverse() : positions,
    cash: rows.reversed ? [...cash].reverse() : cash,
    origin: importOrigin(account),
  };
}

function store(root: string, c: ScopedChange): { id: string; file: string } {
  const r = storeScopedVersion(root, ctx, c);
  if (!r.ok || r.id === undefined || r.file === undefined) {
    throw new Error("store failed");
  }
  return { id: r.id, file: r.file };
}

const stateText = (root: string) =>
  readFileSync(path.join(root, ".capdesk/state.yaml"), "utf8");

function headOf(root: string): unknown {
  const r = parseBook(stateText(root));
  if (!r.ok) throw new Error("state.yaml is not YAML");
  return (r.value as { positions: unknown }).positions;
}

describe("CAP-015 QE: immutability and the parent chain", () => {
  it("never rewrites a stored version: earlier files keep their bytes, each named by its own hash, parents chain to null", () => {
    const root = makeBook();
    const v1 = store(root, change("A", "2026-11-01"));
    const v2 = store(root, change("B", "2026-11-02"));
    const before = [fileHash(root, v1.file), fileHash(root, v2.file)];
    const v3 = store(root, change("A", "2026-11-03", { quantity: "13" }));
    expect([fileHash(root, v1.file), fileHash(root, v2.file)]).toEqual(before);
    for (const v of [v1, v2, v3]) {
      expect(fileHash(root, v.file)).toBe(v.id);
      expect(v.file).toBe(
        `positions/${v.file.slice(10, 14)}-${v.id.slice(7, 23)}.yaml`,
      );
    }
    const parentOf = (f: string) => {
      const p = parseVersion(readFileSync(path.join(root, f)), f);
      if (!p.ok) throw new Error("not a version");
      return p.version.parent;
    };
    expect(parentOf(v3.file)).toBe(v2.id);
    expect(parentOf(v2.file)).toBe(v1.id);
    expect(parentOf(v1.file)).toBeNull();
    expect(headOf(root)).toBe(v3.id);
    expect(readdirSync(path.join(root, "positions")).sort()).toEqual(
      [v1.file, v2.file, v3.file].map((f) => f.slice(10)).sort(),
    );
  });

  it("takes the head only from state.yaml: a hand edit to an older intact version makes it the parent, numbering follows the highest", () => {
    const root = makeBook();
    const v1 = store(root, change("A", "2026-11-01"));
    store(root, change("A", "2026-11-02", { quantity: "13" }));
    writeFileSync(
      path.join(root, ".capdesk/state.yaml"),
      stringifyBook({ policy: null, positions: v1.id }),
    );
    // CAP-009 class A: the hand edit is recorded, so step 2a passes.
    recordHandEdit(root, ".capdesk/state.yaml");
    const v3 = store(root, change("A", "2026-11-05", { quantity: "14" }));
    expect(v3.file.startsWith("positions/0003-")).toBe(true);
    const p = parseVersion(readFileSync(path.join(root, v3.file)), v3.file);
    expect(p.ok && p.version.parent).toBe(v1.id);
  });
});

describe("CAP-015 QE: NO_CHANGE (criterion 5, ADR-0026 gf-arch22 item 4)", () => {
  it("rows given in another order, with another origin, are still NO_CHANGE: nothing written", () => {
    const root = makeBook();
    store(root, change("A", "2026-11-01"));
    const before = snapshot(root);
    const entries = ledger(root).length;
    const same = change("A", "2026-11-01", { reversed: true });
    same.origin = { ...importOrigin("A"), file: `sha256:${"2".repeat(64)}` };
    const r = storeScopedVersion(root, ctx, same);
    expect(r).toEqual({
      ok: true,
      warnings: [
        { code: "NO_CHANGE", message: "no change; nothing was written" },
      ],
    });
    expect(snapshot(root)).toEqual(before);
    expect(ledger(root)).toHaveLength(entries);
  });

  it.each([
    ["cash amount", { amount: "500.0" }],
    ["quantity", { quantity: "12.500" }],
  ])(
    "a %s equal in value but not as a string stores a new version, no warning",
    (_name, rows) => {
      const root = makeBook();
      const v1 = store(root, change("A", "2026-11-01"));
      const r = storeScopedVersion(root, ctx, change("A", "2026-11-01", rows));
      expect(r.ok && r.warnings).toEqual([]);
      expect(r.ok && r.id).not.toBe(v1.id);
      expect(headOf(root)).toBe(r.ok ? r.id : null);
    },
  );
});

describe("CAP-015 QE: AS_OF_BEFORE_HEAD (criterion 6)", () => {
  it("one day earlier with rows equal to the head is AS_OF_BEFORE_HEAD, not NO_CHANGE, and the book is unchanged", () => {
    const root = makeBook();
    store(root, change("A", "2026-11-02"));
    const before = snapshot(root);
    const r = storeScopedVersion(root, ctx, change("A", "2026-11-01"));
    expect(r.ok).toBe(false);
    expect(!r.ok && r.errors.map((e) => [e.code, e.field])).toEqual([
      ["AS_OF_BEFORE_HEAD", "as-of"],
    ]);
    expect(snapshot(root)).toEqual(before);
  });

  it("compares with the scoped account's as-of only: B earlier than A's is stored, A keeps its as-of", () => {
    const root = makeBook();
    store(root, change("A", "2026-11-20"));
    const v2 = store(root, change("B", "2026-11-01"));
    const p = parseVersion(readFileSync(path.join(root, v2.file)), v2.file);
    expect(p.ok && p.version.accounts).toEqual([
      { account: "A", as_of: "2026-11-20" },
      { account: "B", as_of: "2026-11-01" },
    ]);
  });
});

describe("CAP-015 QE: the head read under the lock refuses and writes nothing", () => {
  it("an intact head named by its own hash that fails schema 1 is one FILE_MODIFIED naming it (R1), the book unchanged", () => {
    const root = makeBook();
    const bytes = new TextEncoder().encode(
      stringifyBook({ schema: 2, parent: null }),
    );
    const id = sha256(bytes);
    const file = `positions/0001-${id.slice(7, 23)}.yaml`;
    writeFileSync(path.join(root, file), bytes);
    writeFileSync(
      path.join(root, ".capdesk/state.yaml"),
      stringifyBook({ policy: null, positions: id }),
    );
    // CAP-009 class A: the hand edits are recorded, so step 2a passes and the
    // head read under test runs.
    recordHandEdit(root, file, ".capdesk/state.yaml");
    const before = snapshot(root);
    const r = storeScopedVersion(root, ctx, change("A", "2026-11-01"));
    expect(!r.ok && r.errors.map((e) => [e.code, e.file])).toEqual([
      ["FILE_MODIFIED", file],
    ]);
    expect(snapshot(root)).toEqual(before);
  });

  it("a head file swapped for a symlink to an intact copy is FILE_MODIFIED, never followed", () => {
    const root = makeBook();
    const v1 = store(root, change("A", "2026-11-01"));
    const copy = path.join(tempDir(), "copy.yaml");
    writeFileSync(copy, readFileSync(path.join(root, v1.file)));
    rmSync(path.join(root, v1.file));
    symlinkSync(copy, path.join(root, v1.file));
    const before = snapshot(root);
    const r = storeScopedVersion(root, ctx, change("A", "2026-11-02"));
    expect(!r.ok && r.errors.map((e) => [e.code, e.file])).toEqual([
      ["FILE_MODIFIED", v1.file],
    ]);
    expect(snapshot(root)).toEqual(before);
  });

  it("a live lock held by another process is BOOK_LOCKED, the book unchanged", () => {
    const root = makeBook();
    store(root, change("A", "2026-11-01"));
    writeFileSync(
      path.join(root, ".capdesk/lock"),
      `{"host":"${HOST}","pid":${String(process.ppid)}}\n`,
    );
    const before = snapshot(root);
    const r = storeScopedVersion(root, ctx, change("A", "2026-11-09"));
    expect(!r.ok && r.errors.map((e) => e.code)).toEqual(["BOOK_LOCKED"]);
    expect(snapshot(root)).toEqual(before);
  });

  it("the readonly profile is PROFILE_DENIED, the book unchanged", () => {
    const root = makeBook();
    const before = snapshot(root);
    const r = storeScopedVersion(
      root,
      { ...ctx, profile: "readonly" },
      change("A", "2026-11-01"),
    );
    expect(!r.ok && r.errors.map((e) => e.code)).toEqual(["PROFILE_DENIED"]);
    expect(snapshot(root)).toEqual(before);
  });
});

describe("CAP-015 QE: positions/ on disk (NFR-14)", () => {
  it.skipIf(isRoot)(
    "a head file it cannot read (mode 000) is one FILE_MODIFIED naming it, with the errno, no bytes; the store writes nothing",
    () => {
      const root = makeBook();
      const v1 = store(root, change("A", "2026-11-01"));
      chmodSync(path.join(root, v1.file), 0o000);
      try {
        const r = readVersion(root, "positions", v1.id, "positions");
        expect(r).toEqual({
          ok: false,
          errors: [
            {
              code: "FILE_MODIFIED",
              message: "the stored version cannot be read (EACCES)",
              file: v1.file,
              hint: "restore the file from git; positions/*, policy/* and state.yaml cannot be adopted",
            },
          ],
        });
        // snapshot() cannot read a mode-000 file, so compare what a write would touch.
        const state = () => ({
          heads: stateText(root),
          files: readdirSync(path.join(root, "positions")).sort(),
          entries: ledger(root).length,
          commits: commitCount(root),
        });
        const before = state();
        const s = storeScopedVersion(root, ctx, change("A", "2026-11-02"));
        expect(!s.ok && s.errors.map((e) => [e.code, e.file])).toEqual([
          ["FILE_MODIFIED", v1.file],
        ]);
        expect(state()).toEqual(before);
      } finally {
        chmodSync(path.join(root, v1.file), 0o644);
      }
    },
  );

  it("positions/ as a symlink out of the book is PATH_REFUSED: nothing written there or in the book", () => {
    const root = makeBook();
    const outside = tempDir();
    rmSync(path.join(root, "positions"), { recursive: true, force: true });
    symlinkSync(outside, path.join(root, "positions"));
    const before = snapshot(root);
    const r = storeScopedVersion(root, ctx, change("A", "2026-11-01"));
    // CAP-009 class A: step 2a meets the untracked symlink first and refuses
    // under the lock (ADR-0011 gf-arch52 Q1); a symlink cannot be recorded.
    // The claim, nothing written there or in the book, is unchanged.
    expect(!r.ok && r.errors.map((e) => [e.code, e.file])).toEqual([
      ["FILE_UNTRACKED", "positions"],
    ]);
    expect(readdirSync(outside)).toEqual([]);
    expect(snapshot(root)).toEqual(before);
  });

  it("a missing positions/ (a clone without empty dirs) is created by the store", () => {
    const root = makeBook();
    rmSync(path.join(root, "positions"), { recursive: true, force: true });
    const v1 = store(root, change("A", "2026-11-01"));
    expect(v1.file.startsWith("positions/0001-")).toBe(true);
    expect(fileHash(root, v1.file)).toBe(v1.id);
  });
});

// Hostile and YAML-looking account ids; ADR-0006 gf-arch25 says any non-empty string.
const NASTY = [
  "NO",
  "null",
  "~",
  "true",
  "0x1F",
  "1e3",
  "- a",
  "#c",
  "a: b",
  "'",
  '"',
  "\\",
  " lead",
  "trail ",
  "\t",
  "\n",
  "\r\n",
  String.fromCodePoint(0x2028),
  String.fromCodePoint(0xfeff),
  String.fromCodePoint(0x1f600),
  String.fromCodePoint(0xffff),
  `X${String.fromCodePoint(0x202e, 0x200b, 0x85)}Y`,
];

const account = fc.oneof(
  fc.constantFrom(...NASTY),
  fc.string({ minLength: 1, maxLength: 6 }),
);
const decimal = fc.constantFrom("0", "1", "12.5", "12.50", "-3", "0.0001");
const instrument = fc.constantFrom("ETF-WORLD", "BOND-EU", "A1", "Z.9");
const currencyArb = fc.constantFrom("EUR", "USD", "CHF");
const date = fc.constantFrom("2026-01-01", "2026-11-01", "2026-12-31");

/** A schema-valid version: unique keys, every row's account has an accounts entry. */
const versionArb: fc.Arbitrary<PositionVersion> = fc
  .uniqueArray(account, { minLength: 1, maxLength: 4 })
  .chain((accounts) =>
    fc.record({
      accounts: fc.tuple(
        ...accounts.map((a) => date.map((d) => ({ account: a, as_of: d }))),
      ),
      positions: fc.uniqueArray(
        fc.record({
          account: fc.constantFrom(...accounts),
          instrument,
          quantity: decimal,
          cost_basis: decimal,
          currency: currencyArb,
        }),
        { selector: (r) => JSON.stringify([r.account, r.instrument]) },
      ),
      cash: fc.uniqueArray(
        fc.record({
          account: fc.constantFrom(...accounts),
          currency: currencyArb,
          amount: decimal,
        }),
        { selector: (r) => JSON.stringify([r.account, r.currency]) },
      ),
      as_of: date,
    }),
  )
  .map((v) => ({
    schema: 1 as const,
    parent: null,
    origin: {
      kind: "import" as const,
      account: v.accounts[0]?.account ?? "A",
      file: IMPORT_FILE,
      format: "csv",
      source: "generic",
    },
    as_of: v.as_of,
    accounts: [...v.accounts],
    positions: v.positions,
    cash: v.cash,
  }));

describe("CAP-015 QE: canonical bytes (NFR-01, ADR-0002 rule 4)", () => {
  it("serialise, parse, serialise is a fixed point; the id is the SHA-256 of the bytes; no escape-set code point is raw; 300 cases", () => {
    fc.assert(
      fc.property(versionArb, (v) => {
        const first = serializeVersion(v);
        expect(first.id).toBe(sha256(first.bytes));
        const back = parseVersion(first.bytes, "positions/x.yaml");
        expect(back.ok).toBe(true);
        if (!back.ok) return;
        const again = serializeVersion(back.version);
        expect(again.id).toBe(first.id);
        expect(Buffer.from(again.bytes).equals(Buffer.from(first.bytes))).toBe(
          true,
        );
        const accounts = new Set(back.version.accounts.map((a) => a.account));
        expect(accounts).toEqual(new Set(v.accounts.map((a) => a.account)));
        const text = new TextDecoder().decode(first.bytes);
        const raw = [...text].filter((ch) =>
          inEscapeSet(ch.codePointAt(0) as number),
        );
        expect(raw).toEqual([]);
      }),
      { numRuns: 300 },
    );
  }, 30_000);
});

type Lists = ReturnType<typeof diffVersions>;
const keyOf = (r: object, keys: readonly string[]) =>
  keys.map((k) => (r as Record<string, string>)[k] as string);
const sortedByKey = (rows: readonly object[], keys: readonly string[]) =>
  rows.every((r, i) => {
    if (i === 0) return true;
    const a = keyOf(rows[i - 1] as object, keys);
    const b = keyOf(r, keys);
    for (let j = 0; j < keys.length; j++) {
      const c = byCodeUnit(a[j] as string, b[j] as string);
      if (c !== 0) return c < 0;
    }
    return false;
  });

const KEYS = {
  positions: ["account", "instrument"],
  cash: ["account", "currency"],
  accounts: ["account"],
} as const;

function shuffled(v: PositionVersion): PositionVersion {
  return {
    ...v,
    accounts: [...v.accounts].reverse(),
    positions: [...v.positions].reverse(),
    cash: [...v.cash].reverse(),
  };
}

describe("CAP-015 QE: diff symmetry and order (ADR-0007 gf-arch22, ADR-0002 rule 3)", () => {
  it("swapping the inputs swaps added/removed and from/to inside changed; every list is code-unit sorted and unique; input order does not matter; 300 cases", () => {
    fc.assert(
      fc.property(versionArb, versionArb, (a, b) => {
        const ids = {
          base: `sha256:${"a".repeat(64)}`,
          other: `sha256:${"b".repeat(64)}`,
        };
        const ab = diffVersions(a, b, ids);
        const ba = diffVersions(b, a, { base: ids.other, other: ids.base });
        expect(ba.from).toEqual(ab.to);
        expect(ba.to).toEqual(ab.from);
        for (const list of ["positions", "cash", "accounts"] as const) {
          const x = ab[list] as Lists["positions"];
          const y = ba[list] as Lists["positions"];
          expect(y.added).toEqual(x.removed);
          expect(y.removed).toEqual(x.added);
          expect(y.changed).toEqual(
            x.changed.map((c) => ({ ...c, from: c.to, to: c.from })),
          );
          for (const rows of [x.added, x.removed, x.changed]) {
            expect(sortedByKey(rows, KEYS[list])).toBe(true);
          }
        }
        expect(diffVersions(shuffled(a), shuffled(b), ids)).toEqual(ab);
        const self = diffVersions(a, a, { base: ids.base, other: ids.base });
        for (const list of ["positions", "cash", "accounts"] as const) {
          expect(self[list]).toEqual({ added: [], removed: [], changed: [] });
        }
      }),
      { numRuns: 300 },
    );
  }, 30_000);

  it("orders by UTF-16 code unit, not code point or locale: U+1F600 before U+FFFF, 'B' before 'a', 'z' before U+00E9", () => {
    const accounts = [
      String.fromCodePoint(0xffff),
      String.fromCodePoint(0x1f600),
      "a",
      "B",
      String.fromCodePoint(0xe9),
      "z",
    ];
    const other: PositionVersion = {
      schema: 1,
      parent: null,
      origin: importOrigin("a"),
      as_of: "2026-11-01",
      accounts: accounts.map((a) => ({ account: a, as_of: "2026-11-01" })),
      positions: [],
      cash: accounts.map((a) => ({ account: a, currency: "EUR", amount: "1" })),
    };
    const d = diffVersions(null, other, {
      base: null,
      other: `sha256:${"c".repeat(64)}`,
    });
    const want = [
      "B",
      "a",
      "z",
      String.fromCodePoint(0xe9),
      String.fromCodePoint(0x1f600),
      String.fromCodePoint(0xffff),
    ];
    expect(d.accounts.added.map((r) => r.account)).toEqual(want);
    expect(d.cash.added.map((r) => r.account)).toEqual(want);
    expect(d.from).toBeNull();
  });
});
