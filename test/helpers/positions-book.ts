// Books with stored position versions for the positions diff tests (CAP-062 T6).
// Each version goes through the guarded writer as one change set (the version
// file and `.capdesk/state.yaml`), so the book is ledgered and stays clean when
// CAP-009's read-side scan lands. Synthetic data only.
import { applyChanges } from "../../src/core/book/writer.js";
import {
  nextNumber,
  STATE_YAML,
  stateYaml,
} from "../../src/core/book/versions.js";
import {
  buildScoped,
  serializeVersion,
  type PositionVersion,
} from "../../src/core/positions/version.js";
import { HOST, makeBook, NOW } from "./book.js";
import { importOrigin, v1 } from "./versions.js";

export interface Stored {
  id: string;
  file: string;
  bytes: Uint8Array;
}

/**
 * V1: `v1()` (accounts A and B, `parent: null`) plus a second position in A, so
 * a change scoped to A can add, remove and change one position each.
 */
export function V1(): PositionVersion {
  const v = v1();
  return {
    ...v,
    positions: [
      ...v.positions,
      {
        account: "A",
        instrument: "ETF-EM",
        quantity: "4",
        cost_basis: "80.00",
        currency: "EUR",
      },
    ],
  };
}

/**
 * V2: V1 with a change scoped to A. It adds GOLD-ETC, removes ETF-EM, changes
 * ETF-WORLD's quantity, changes A's EUR cash amount and moves A's as_of from
 * 2026-11-01 to 2026-11-05. Nothing of B changes.
 */
export function V2(base: PositionVersion, baseId: string): PositionVersion {
  const built = buildScoped(base, baseId, {
    account: "A",
    asOf: "2026-11-05",
    positions: [
      {
        account: "A",
        instrument: "ETF-WORLD",
        quantity: "13",
        cost_basis: "1234.56",
        currency: "EUR",
      },
      {
        account: "A",
        instrument: "GOLD-ETC",
        quantity: "2",
        cost_basis: "310.00",
        currency: "EUR",
      },
    ],
    cash: [{ account: "A", currency: "EUR", amount: "450.00" }],
    origin: importOrigin("A"),
  });
  if (built.kind !== "version") throw new Error("V2: not a version");
  return built.version;
}

/** Stores `v` as the next `positions/<NNNN>-<id16>.yaml` and makes it the head. */
export function storeLedgered(root: string, v: PositionVersion): Stored {
  const { bytes, id } = serializeVersion(v);
  const next = nextNumber(root, "positions");
  if (typeof next !== "string") throw new Error("storeLedgered: unlistable");
  const file = `positions/${next}-${id.slice(7, 23)}.yaml`;
  const result = applyChanges(
    root,
    {
      command: "test store",
      profile: "interactive",
      run: null,
      now: NOW,
      pid: process.pid,
      host: HOST,
    },
    () =>
      new Map([
        [file, bytes],
        [
          STATE_YAML,
          new TextEncoder().encode(stateYaml({ policy: null, positions: id })),
        ],
      ]),
  );
  if (!result.ok) throw new Error(`storeLedgered: ${result.errors[0].code}`);
  return { id, file, bytes };
}

/** A book whose only version is `v` (default V1), the head. */
export function bookV1(v: PositionVersion = V1()): {
  root: string;
  s1: Stored;
  version: PositionVersion;
} {
  const root = makeBook();
  return { root, s1: storeLedgered(root, v), version: v };
}

/** A book with V1 and V2, V2 the head. */
export function bookV1V2(): {
  root: string;
  s1: Stored;
  s2: Stored;
  v1: PositionVersion;
  v2: PositionVersion;
} {
  const root = makeBook();
  const a = V1();
  const s1 = storeLedgered(root, a);
  const b = V2(a, s1.id);
  const s2 = storeLedgered(root, b);
  return { root, s1, s2, v1: a, v2: b };
}
