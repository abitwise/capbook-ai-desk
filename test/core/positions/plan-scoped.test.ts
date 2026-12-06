// CAP-017 T3: planScoped, the read and build that storeScopedVersion runs under
// the lock and the import dry run runs without one. It gives the same id, file
// and bytes as the store, `unchanged` for an equal change, and the same
// AS_OF_BEFORE_HEAD. It writes nothing. Synthetic data only.
import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import type { WriteContext } from "../../../src/core/book/writer.js";
import {
  planScoped,
  storeScopedVersion,
} from "../../../src/core/positions/store.js";
import {
  serializeVersion,
  type ScopedChange,
} from "../../../src/core/positions/version.js";
import { HOST, NOW, snapshot } from "../../helpers/book.js";
import { bookV1 } from "../../helpers/positions-book.js";
import { importOrigin } from "../../helpers/versions.js";

const ctx: WriteContext = {
  command: "test store",
  profile: "interactive",
  run: null,
  now: NOW,
  pid: process.pid,
  host: HOST,
};

const change = (asOf: string, quantity = "14"): ScopedChange => ({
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
  cash: [],
  origin: importOrigin("A"),
});

describe("planScoped", () => {
  it("gives the same id, file and bytes as storeScopedVersion, and writes nothing", () => {
    const { root, s1 } = bookV1();
    const before = snapshot(root);
    const plan = planScoped(root, change("2026-11-03"));
    expect(snapshot(root)).toEqual(before);
    if (plan.kind !== "write") throw new Error(plan.kind);
    expect(plan.headId).toBe(s1.id);
    expect(plan.head && serializeVersion(plan.head).id).toBe(s1.id);
    const stored = storeScopedVersion(root, ctx, change("2026-11-03"));
    if (!stored.ok) throw new Error(stored.errors[0].code);
    expect(stored.id).toBe(plan.id);
    expect(stored.file).toBe(plan.file);
    expect(readFileSync(path.join(root, plan.file))).toEqual(
      Buffer.from(plan.changes.get(plan.file) ?? new Uint8Array()),
    );
    expect(plan.version.parent).toBe(s1.id);
    expect([...plan.changes.keys()].sort()).toEqual(
      [".capdesk/state.yaml", plan.file].sort(),
    );
  });

  it("an unchanged change gives `unchanged` with the head", () => {
    const { root, s1, version } = bookV1();
    const plan = planScoped(root, {
      account: "A",
      asOf: "2026-11-01",
      positions: version.positions.filter((r) => r.account === "A"),
      cash: version.cash.filter((r) => r.account === "A"),
      origin: importOrigin("A"),
    });
    expect(plan.kind).toBe("unchanged");
    if (plan.kind === "unchanged") expect(plan.headId).toBe(s1.id);
  });

  it("an earlier as-of gives the same AS_OF_BEFORE_HEAD as the store", () => {
    const { root } = bookV1();
    const plan = planScoped(root, change("2026-10-31"));
    const stored = storeScopedVersion(root, ctx, change("2026-10-31"));
    expect(plan.kind).toBe("refused");
    if (plan.kind !== "refused" || stored.ok) throw new Error("not refused");
    expect(plan.errors).toEqual(stored.errors);
    expect(plan.errors.map((e) => e.code)).toEqual(["AS_OF_BEFORE_HEAD"]);
  });
});
