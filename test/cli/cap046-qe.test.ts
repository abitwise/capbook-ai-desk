// CAP-046 QE (cap046-qe): cases beyond the engineer's tests. `render changes
// --since` on a short id two stored versions share (REF_AMBIGUOUS, criterion 11's
// codes; ADR-0026 gf-arch22): the real resolver runs, only its hash is replaced,
// through its own test option. Also: the rows of `changes` against `positions diff
// --json` (one diff function), the read order when base and head are both damaged
// (criterion 14, ADR-0036 decision 4), and the account threshold of a policy that
// does not hold the default 45 (criteria 18 and 19). Synthetic data only.
import { createHash } from "node:crypto";
import { readFileSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { ComputeData } from "../../src/core/compute/figures.js";
import { staleBody } from "../../src/core/render/blocks.js";
import { makeBook } from "../helpers/book.js";
import {
  AS_OF,
  cashRow,
  computeBook,
  policyOf,
  pos,
  versionOf,
} from "../helpers/compute-book.js";
import { bookV1V2, storeLedgered } from "../helpers/positions-book.js";
import { assertSafeBody } from "../helpers/render-body.js";
import { refused, runJson } from "../helpers/run-book.js";
import { put } from "../helpers/versions.js";

type Hash = (bytes: Uint8Array) => string;
const hook = vi.hoisted(() => ({ sha256: undefined as Hash | undefined }));

vi.mock("../../src/core/book/versions.js", async (importOriginal) => {
  const real =
    await importOriginal<typeof import("../../src/core/book/versions.js")>();
  return {
    ...real,
    resolveRef: (
      ...[root, kind, arg, field]: Parameters<typeof real.resolveRef>
    ) =>
      real.resolveRef(
        root,
        kind,
        arg,
        field,
        hook.sha256 === undefined ? {} : { sha256: hook.sha256 },
      ),
  };
});
afterEach(() => {
  hook.sha256 = undefined;
});

const RENDER = ["render", "changes", "--as-of", AS_OF];
const id16 = (id: string) => id.slice(7, 23);

/** One changed byte near the end of a stored file. */
function flip(root: string, file: string): void {
  const abs = path.join(root, file);
  const bytes = readFileSync(abs);
  bytes.writeUInt8(bytes.readUInt8(bytes.length - 2) ^ 1, bytes.length - 2);
  writeFileSync(abs, bytes);
}

describe("render changes --since: REF_AMBIGUOUS", () => {
  const ID16 = "0123456789abcdef";
  const FULL_A = `sha256:${ID16}${"a".repeat(48)}`;
  const FULL_B = `sha256:${ID16}${"b".repeat(48)}`;
  const fake: Hash = (b) => {
    const t = new TextDecoder().decode(b);
    if (t === "first\n") return FULL_A;
    if (t === "second\n") return FULL_B;
    return `sha256:${createHash("sha256").update(b).digest("hex")}`;
  };
  const collided = () => {
    const { root } = bookV1V2();
    // Listed in the other order than their full ids sort.
    put(root, `positions/0010-${ID16}.yaml`, "second\n");
    put(root, `positions/0011-${ID16}.yaml`, "first\n");
    hook.sha256 = fake;
    return root;
  };

  it("is 1 error on since with both full ids sorted, the shape of positions diff, and no byte changes", async () => {
    const root = collided();
    const body = await refused(root, ...RENDER, "--since", ID16);
    expect(body.errors.map((e) => [e.code, e.field, e.file])).toEqual([
      ["REF_AMBIGUOUS", "since", undefined],
    ]);
    expect(body.errors[0]?.message).not.toContain(ID16);
    expect(body.data).toEqual({
      refs: { since: ID16 },
      candidates: { since: [FULL_A, FULL_B] },
    });
    const diff = await refused(root, "positions", "diff", ID16, ID16);
    expect(diff.data.candidates).toMatchObject({ a: [FULL_A, FULL_B] });
    expect({ ...diff.errors[0], field: "since" }).toEqual(body.errors[0]);
  });

  it("a damaged file beside the two gives FILE_MODIFIED only, and no candidates", async () => {
    const root = collided();
    put(root, `positions/0012-${ID16}.yaml`, "broken\n");
    const body = await refused(root, ...RENDER, "--since", ID16);
    expect(body.errors.map((e) => [e.code, e.file])).toEqual([
      ["FILE_MODIFIED", `positions/0012-${ID16}.yaml`],
    ]);
    expect(body.data).toEqual({ refs: { since: ID16 } });
  });
});

describe("render changes against positions diff", () => {
  it("the rows are positions diff's added, removed and changed rows, in its order", async () => {
    const { root, s1, s2 } = bookV1V2();
    type Row = Record<string, string>;
    type Lists = {
      added: Row[];
      removed: Row[];
      changed: { from: Row; to: Row }[];
    };
    const d = await runJson(root, "positions", "diff", s1.id, s2.id);
    expect(d.code).toBe(0);
    const { positions, cash } = d.body.data as unknown as Record<
      "positions" | "cash",
      Lists
    >;
    const rows = (l: Lists, fields: string[]) => {
      const line = (kind: string, cells: (string | undefined)[]) =>
        `| ${[kind, ...cells].join(" | ")} |`;
      const plain = (kind: string) => (r: Row) =>
        line(
          kind,
          fields.map((f) => r[f]),
        );
      return [
        ...l.added.map(plain("added")),
        ...l.removed.map(plain("removed")),
        ...l.changed.map(({ from, to }) =>
          line(
            "changed",
            fields.map((f) =>
              from[f] === to[f] ? to[f] : `${from[f]} -> ${to[f]}`,
            ),
          ),
        ),
      ];
    };
    const want = [
      ...rows(positions, [
        "account",
        "instrument",
        "quantity",
        "cost_basis",
        "currency",
      ]),
      ...rows(cash, ["account", "currency", "amount"]),
    ];
    expect(want).toHaveLength(4);
    const r = await runJson(root, ...RENDER, "--since", s1.id);
    expect(r.code).toBe(0);
    const got = String(r.body.data.block)
      .split("\n")
      .filter((l) => /^\| (added|removed|changed) /.test(l));
    expect(got).toEqual(want);
  });
});

describe("render changes: the first fault is the only one", () => {
  const three = () => {
    const root = makeBook();
    const of = (q: string) =>
      storeLedgered(root, versionOf([pos("FUND", q)], []));
    return { root, p1: of("1"), p2: of("2") };
  };

  it("base and head both damaged: the base alone; then the head alone", async () => {
    const { root, p1, p2 } = three();
    const was = readFileSync(path.join(root, p1.file));
    flip(root, p1.file);
    flip(root, p2.file);
    const both = await refused(root, ...RENDER, "--since", id16(p1.id));
    expect(both.errors.map((e) => [e.code, e.file])).toEqual([
      ["FILE_MODIFIED", p1.file],
    ]);
    writeFileSync(path.join(root, p1.file), was);
    const head = await refused(root, ...RENDER, "--since", id16(p1.id));
    expect(head.errors.map((e) => [e.code, e.file])).toEqual([
      ["FILE_MODIFIED", p2.file],
    ]);
    expect(head.data).not.toHaveProperty("block");
  });

  it("the head named by --since and damaged is 1 FILE_MODIFIED; gone, data names the head", async () => {
    const { root, p1, p2 } = three();
    flip(root, p2.file);
    const bad = await refused(root, ...RENDER, "--since", p2.id);
    expect(bad.errors.map((e) => [e.code, e.file])).toEqual([
      ["FILE_MODIFIED", p2.file],
    ]);
    rmSync(path.join(root, p2.file));
    const gone = await refused(root, ...RENDER, "--since", p1.id);
    expect(gone.errors.map((e) => e.code)).toEqual(["FILE_MISSING"]);
    expect(gone.data).toEqual({ missing: { positions: p2.id } });
  });
});

describe("the account threshold is the policy's", () => {
  it.each([
    [10, "stale"],
    [11, "ok"],
    [60, "ok"],
  ])(
    "stale_positions_days %i, accounts 11 days old: %s",
    async (days, want) => {
      const policy = policyOf([["core", 1]]);
      const root = computeBook({
        cash: [cashRow("100.00")],
        accountsAsOf: "2026-11-16",
        policy: {
          ...policy,
          monitoring: { stale_price_days: 1, stale_positions_days: days },
        },
      });
      const c = await runJson(root, "compute", "--as-of", AS_OF);
      expect(c.body.data.accounts).toEqual([
        {
          account: "A",
          as_of: "2026-11-16",
          age: 11,
          stale: want === "stale",
        },
      ]);
      const r = await runJson(root, "render", "stale", "--as-of", AS_OF);
      expect(String(r.body.data.block)).toContain(
        `| A | 2026-11-16 | 11 | ${want} |\n`,
      );
    },
  );
});

// The id and currency forms hold no character mdInline changes today, so this is
// the plan's floor (every book string through mdInline) and not a reachable book.
it("stale: instrument ids and currencies go through mdInline too", () => {
  const bad = "a|b";
  const body = staleBody({
    base_currency: bad,
    prices: { closes: [], fx: [] },
    accounts: [],
    unvalued: {
      positions: [{ ...pos(bad, "1"), reason: "PRICE_NEVER" }],
      cash: [{ ...cashRow("1", bad), reason: "FX_NEVER" }],
    },
  } as unknown as ComputeData);
  assertSafeBody(body);
  const BS = String.fromCharCode(92);
  const safe = `a${BS}|b`;
  expect(body).toContain(`| ${safe} | none | none | missing |\n`);
  expect(body).toContain(`| ${safe}/${safe} | none | none | missing |\n`);
});
