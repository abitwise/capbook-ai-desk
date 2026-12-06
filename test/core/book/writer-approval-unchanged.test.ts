// Security/NFR M1 (CAP-012 after CAP-015): group 4 sits in the writer's shared
// locked-book step, so applyChangesOrUnchanged and its wrapper storeScopedVersion
// run the approval check too (ADR-0012, ADR-0026 gf-arch13 and gf-arch22 item 4).
import { describe, expect, it, vi } from "vitest";
import type {
  ApprovalInput,
  ApprovalItem,
} from "../../../src/core/book/approval.js";
import type { WarningCode } from "../../../src/core/codes.js";
import {
  applyChangesOrUnchanged,
  type WriteContext,
} from "../../../src/core/book/writer.js";
import type { Problem } from "../../../src/core/result.js";
import { storeScopedVersion } from "../../../src/core/positions/store.js";
import type { ScopedChange } from "../../../src/core/positions/version.js";
import { HOST, ledger, makeBook, NOW, snapshot } from "../../helpers/book.js";
import { importOrigin } from "../../helpers/versions.js";

const ctx: WriteContext = {
  command: "test gated",
  profile: "interactive",
  run: null,
  now: NOW,
  pid: process.pid,
  host: HOST,
};
const NO_CHANGE: Problem<WarningCode> = {
  code: "NO_CHANGE",
  message: "no change; nothing was written",
};
const items = (): ApprovalItem[] => [
  { kind: "positions", id: `sha256:${"b".repeat(64)}` },
];
const gated = (input: ApprovalInput | undefined): WriteContext => ({
  ...ctx,
  approval: { input, items },
});

const change: ScopedChange = {
  account: "A",
  asOf: "2026-01-31",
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

describe("group 4 in applyChangesOrUnchanged (M1)", () => {
  it("gated, no approval, a build that answers unchanged: exactly APPROVAL_REQUIRED, not NO_CHANGE; no entry", () => {
    const root = makeBook();
    const before = snapshot(root);
    const entries = ledger(root).length;
    const build = vi.fn(() => ({ unchanged: NO_CHANGE }));
    const result = applyChangesOrUnchanged(root, gated(undefined), build);
    expect(result).toMatchObject({
      ok: false,
      errors: [{ code: "APPROVAL_REQUIRED" }],
    });
    if (result.ok) return;
    expect(result.errors).toHaveLength(1);
    expect(result.warnings).toEqual([]);
    expect(build).not.toHaveBeenCalled();
    expect(ledger(root)).toHaveLength(entries);
    expect(snapshot(root)).toEqual(before);
  });

  it("gated with an approval, a build that answers unchanged: NO_CHANGE and no entry", () => {
    const root = makeBook();
    const before = snapshot(root);
    const entries = ledger(root).length;
    const result = applyChangesOrUnchanged(
      root,
      gated({ text: "yes, import it" }),
      () => ({ unchanged: NO_CHANGE }),
    );
    expect(result).toEqual({ ok: true, entry: null, warnings: [NO_CHANGE] });
    expect(ledger(root)).toHaveLength(entries);
    expect(snapshot(root)).toEqual(before);
  });

  it("a blank instruction is refused before the build, as in applyChanges", () => {
    const root = makeBook();
    const before = snapshot(root);
    const build = vi.fn(() => ({ unchanged: NO_CHANGE }));
    const result = applyChangesOrUnchanged(root, gated({ text: "  " }), build);
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.errors.map((e) => e.code)).toEqual(["APPROVAL_REQUIRED"]);
    expect(build).not.toHaveBeenCalled();
    expect(snapshot(root)).toEqual(before);
  });
});

describe("group 4 through storeScopedVersion (M1)", () => {
  it("gated with no approval: exactly APPROVAL_REQUIRED and the book byte-identical", () => {
    const root = makeBook();
    const before = snapshot(root);
    const result = storeScopedVersion(root, gated(undefined), change);
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.errors.map((e) => e.code)).toEqual(["APPROVAL_REQUIRED"]);
    expect(snapshot(root)).toEqual(before);
  });

  it("gated with an approval: stores the version and records the instruction in its entry", () => {
    const root = makeBook();
    const entries = ledger(root).length;
    const result = storeScopedVersion(
      root,
      gated({ text: "yes, import account A" }),
      change,
    );
    expect(result).toMatchObject({ ok: true });
    const after = ledger(root);
    expect(after).toHaveLength(entries + 1);
    expect(after.at(-1)).toMatchObject({
      approval: {
        instruction: "yes, import account A",
        items: items(),
        mode: "chat",
      },
    });
  });
});
