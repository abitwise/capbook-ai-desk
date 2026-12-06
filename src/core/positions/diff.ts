// The one diff of two position versions (ADR-0007 gf-arch22; CAP-015 T4). Pure.
// Rows are keyed by (account, instrument), (account, currency) and account, and
// compared field by field as stored strings, so "12.5" against "12.50" is a change.
// No deltas, no arithmetic (ADR-0002 rule 5), no rendering: each caller renders
// (CAP-062 the CLI lines, CAP-017 the dry run, CAP-046 the changes block).
import {
  byAccount,
  byCashKey,
  byPositionKey,
  type AccountEntry,
  type CashRow,
  type PositionRow,
  type PositionVersion,
} from "./version.js";

export interface VersionRef {
  id: string;
  parent: string | null;
  as_of: string;
}

export interface ListDiff<R, K> {
  added: R[];
  removed: R[];
  changed: (K & { from: R; to: R })[];
}

export interface VersionDiff {
  /** null exactly when there is no base (SA-Q65 option (a)). */
  from: VersionRef | null;
  to: VersionRef;
  positions: ListDiff<PositionRow, { account: string; instrument: string }>;
  cash: ListDiff<CashRow, { account: string; currency: string }>;
  accounts: ListDiff<AccountEntry, { account: string }>;
}

function diffList<R extends object, K extends object>(
  base: readonly R[],
  other: readonly R[],
  keyOf: (r: R) => K,
  order: (a: R, b: R) => number,
  fields: readonly (keyof R)[],
): ListDiff<R, K> {
  // JSON of the key tuple: no separator inside a key can make two keys collide.
  const id = (r: R) => JSON.stringify(Object.values(keyOf(r)));
  const before = new Map(base.map((r) => [id(r), r]));
  const after = new Map(other.map((r) => [id(r), r]));
  const added = other.filter((r) => !before.has(id(r))).sort(order);
  const removed = base.filter((r) => !after.has(id(r))).sort(order);
  const changed = other
    .filter((r) => {
      const old = before.get(id(r));
      return old !== undefined && fields.some((f) => old[f] !== r[f]);
    })
    .sort(order)
    .map((to) => ({ ...keyOf(to), from: before.get(id(to)) as R, to }));
  return { added, removed, changed };
}

const ref = (v: PositionVersion, id: string): VersionRef => ({
  id,
  parent: v.parent,
  as_of: v.as_of,
});

/** Compares `base` (possibly none) with `other`; a null base puts everything in added. */
export function diffVersions(
  base: PositionVersion | null,
  other: PositionVersion,
  ids: { base: string | null; other: string },
): VersionDiff {
  if ((base === null) !== (ids.base === null)) {
    throw new TypeError(
      "diffVersions: base and its id must both be given or both null",
    );
  }
  return {
    from: base === null ? null : ref(base, ids.base as string),
    to: ref(other, ids.other),
    positions: diffList(
      base?.positions ?? [],
      other.positions,
      (r) => ({ account: r.account, instrument: r.instrument }),
      byPositionKey,
      ["account", "instrument", "quantity", "cost_basis", "currency"],
    ),
    cash: diffList(
      base?.cash ?? [],
      other.cash,
      (r) => ({ account: r.account, currency: r.currency }),
      byCashKey,
      ["account", "currency", "amount"],
    ),
    accounts: diffList(
      base?.accounts ?? [],
      other.accounts,
      (r) => ({ account: r.account }),
      byAccount,
      ["account", "as_of"],
    ),
  };
}
