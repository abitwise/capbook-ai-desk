// CAP-015 T4: the one pure diff of two position versions (ADR-0007 gf-arch22).
// Criterion 14 in library form, and SA-Q65 option (a) for a null base.
import { describe, expect, it } from "vitest";
import { diffVersions } from "../../../src/core/positions/diff.js";
import type { PositionVersion } from "../../../src/core/positions/version.js";
import { v1 } from "../../helpers/versions.js";

const ID1 = `sha256:${"1".repeat(64)}`;
const ID2 = `sha256:${"2".repeat(64)}`;

function lists(d: ReturnType<typeof diffVersions>) {
  return [d.positions, d.cash, d.accounts].flatMap((g) => [
    g.added,
    g.removed,
    g.changed,
  ]);
}

describe("diffVersions", () => {
  it('c14: "12.5" against "12.50" gives exactly 1 positions.changed entry, all else empty', () => {
    const a = v1();
    const b = v1();
    b.positions[0]!.quantity = "12.50";
    const d = diffVersions(a, b, { base: ID1, other: ID2 });
    expect(d.positions.changed).toEqual([
      {
        account: "A",
        instrument: "ETF-WORLD",
        from: a.positions[0],
        to: b.positions[0],
      },
    ]);
    expect(d.positions.changed[0]?.from.quantity).toBe("12.5");
    expect(d.positions.changed[0]?.to.quantity).toBe("12.50");
    expect(lists(d).filter((l) => l.length > 0)).toHaveLength(1);
  });

  it("c14: the same rows with a later as_of for A give only 1 accounts.changed entry", () => {
    const a = v1();
    const b = v1();
    b.accounts[0] = { account: "A", as_of: "2026-11-05" };
    b.as_of = "2026-11-05";
    const d = diffVersions(a, b, { base: ID1, other: ID2 });
    for (const g of [d.positions, d.cash]) {
      expect(g).toEqual({ added: [], removed: [], changed: [] });
    }
    expect(d.accounts).toEqual({
      added: [],
      removed: [],
      changed: [
        {
          account: "A",
          from: { account: "A", as_of: "2026-11-01" },
          to: { account: "A", as_of: "2026-11-05" },
        },
      ],
    });
  });

  it("gives from and to as {id, parent, as_of}", () => {
    const a = v1();
    const b = { ...v1(), parent: ID1, as_of: "2026-11-09" };
    const d = diffVersions(a, b, { base: ID1, other: ID2 });
    expect(d.from).toEqual({ id: ID1, parent: null, as_of: "2026-11-02" });
    expect(d.to).toEqual({ id: ID2, parent: ID1, as_of: "2026-11-09" });
  });

  it("add, remove and change in A give the right lists and nothing for B", () => {
    const a = v1();
    const b = v1();
    const added = {
      account: "A",
      instrument: "NEW",
      quantity: "1",
      cost_basis: "1",
      currency: "EUR",
    };
    b.positions.push(added);
    const removedCash = b.cash.splice(0, 1)[0]!;
    b.positions[0]!.cost_basis = "1.00";
    const d = diffVersions(a, b, { base: ID1, other: ID2 });
    expect(d.positions.added).toEqual([added]);
    expect(d.positions.removed).toEqual([]);
    expect(d.positions.changed.map((c) => [c.account, c.instrument])).toEqual([
      ["A", "ETF-WORLD"],
    ]);
    expect(d.cash).toEqual({ added: [], removed: [removedCash], changed: [] });
    expect(d.accounts).toEqual({ added: [], removed: [], changed: [] });
    expect(JSON.stringify(d)).not.toContain("BOND-EU");
  });

  it("an added or removed account shows in accounts", () => {
    const a = v1();
    const b = v1();
    b.accounts.push({ account: "C", as_of: "2026-11-03" });
    const d = diffVersions(a, b, { base: ID1, other: ID2 });
    expect(d.accounts.added).toEqual([{ account: "C", as_of: "2026-11-03" }]);
    const back = diffVersions(b, a, { base: ID2, other: ID1 });
    expect(back.accounts.removed).toEqual([
      { account: "C", as_of: "2026-11-03" },
    ]);
  });

  it("swapping the arguments swaps added with removed and from with to", () => {
    const a = v1();
    const b = v1();
    b.positions.splice(1, 1);
    b.cash.push({ account: "A", currency: "USD", amount: "2" });
    b.positions[0]!.quantity = "1";
    const ab = diffVersions(a, b, { base: ID1, other: ID2 });
    const ba = diffVersions(b, a, { base: ID2, other: ID1 });
    expect(ba.positions.added).toEqual(ab.positions.removed);
    expect(ba.positions.removed).toEqual(ab.positions.added);
    expect(ba.cash.removed).toEqual(ab.cash.added);
    expect(ba.positions.changed[0]?.from).toEqual(ab.positions.changed[0]?.to);
    expect(ba.from?.id).toBe(ab.to.id);
    expect(ba.to.id).toBe(ab.from?.id);
  });

  it("a null base puts every row and account in added (SA-Q65 option (a))", () => {
    const b = v1();
    const d = diffVersions(null, b, { base: null, other: ID2 });
    expect(d.from).toBeNull();
    expect(d.positions).toEqual({
      added: b.positions,
      removed: [],
      changed: [],
    });
    expect(d.cash).toEqual({ added: b.cash, removed: [], changed: [] });
    expect(d.accounts).toEqual({ added: b.accounts, removed: [], changed: [] });
    const normal = diffVersions(v1(), b, { base: ID1, other: ID2 });
    expect(Object.keys(d)).toEqual(Object.keys(normal));
  });

  it("two equal versions give 9 empty lists", () => {
    const d = diffVersions(v1(), v1(), { base: ID1, other: ID1 });
    const all = lists(d);
    expect(all).toHaveLength(9);
    for (const l of all) expect(l).toEqual([]);
  });

  it("sorts every list by its key fields in code-unit order, not locale order", () => {
    const empty: PositionVersion = {
      ...v1(),
      accounts: [],
      positions: [],
      cash: [],
    };
    const b: PositionVersion = {
      ...v1(),
      accounts: [
        { account: "a", as_of: "2026-11-01" },
        { account: "B", as_of: "2026-11-01" },
      ],
      positions: [
        {
          account: "a",
          instrument: "X",
          quantity: "1",
          cost_basis: "1",
          currency: "EUR",
        },
        {
          account: "B",
          instrument: "Z",
          quantity: "1",
          cost_basis: "1",
          currency: "EUR",
        },
        {
          account: "B",
          instrument: "Y",
          quantity: "1",
          cost_basis: "1",
          currency: "EUR",
        },
      ],
      cash: [
        { account: "a", currency: "EUR", amount: "1" },
        { account: "B", currency: "USD", amount: "1" },
        { account: "B", currency: "EUR", amount: "1" },
      ],
    };
    const d = diffVersions(empty, b, { base: ID1, other: ID2 });
    expect(d.accounts.added.map((x) => x.account)).toEqual(["B", "a"]);
    expect(
      d.positions.added.map((x) => `${x.account}/${x.instrument}`),
    ).toEqual(["B/Y", "B/Z", "a/X"]);
    expect(d.cash.added.map((x) => `${x.account}/${x.currency}`)).toEqual([
      "B/EUR",
      "B/USD",
      "a/EUR",
    ]);
  });

  it("does not confuse keys that would collide if joined with a separator", () => {
    const base: PositionVersion = {
      ...v1(),
      accounts: [],
      positions: [],
      cash: [],
    };
    const a = {
      ...base,
      cash: [{ account: "A|B", currency: "EUR", amount: "1" }],
    };
    const b = {
      ...base,
      cash: [{ account: "A", currency: "EUR", amount: "1" }],
    };
    const d = diffVersions(a, b, { base: ID1, other: ID2 });
    expect(d.cash.added).toHaveLength(1);
    expect(d.cash.removed).toHaveLength(1);
  });

  it("throws when the base and its id disagree", () => {
    expect(() => diffVersions(null, v1(), { base: ID1, other: ID2 })).toThrow(
      TypeError,
    );
    expect(() => diffVersions(v1(), v1(), { base: null, other: ID2 })).toThrow(
      TypeError,
    );
  });
});
