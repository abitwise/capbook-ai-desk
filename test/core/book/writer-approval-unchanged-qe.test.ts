// QE break tests for Security/NFR M1 (CAP-012 after CAP-015, subtask cap-012-qe2):
// group 4 runs in the writer's shared locked-book step, so the approval check
// comes after the profile, lock and config checks and before any build, also on
// the path that may answer unchanged and through storeScopedVersion, where the
// build reads the stored head (ADR-0012, ADR-0026 gf-arch13, gf-arch22 item 4).
import { spawn } from "node:child_process";
import { rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import type {
  ApprovalInput,
  ApprovalItem,
} from "../../../src/core/book/approval.js";
import type { WarningCode } from "../../../src/core/codes.js";
import {
  applyChangesOrUnchanged,
  type ChangeSet,
  type WriteContext,
} from "../../../src/core/book/writer.js";
import { stringifyBook } from "../../../src/core/model/yaml.js";
import type { Problem } from "../../../src/core/result.js";
import { storeScopedVersion } from "../../../src/core/positions/store.js";
import type { ScopedChange } from "../../../src/core/positions/version.js";
import {
  HOST,
  ledger,
  makeBook,
  NOW,
  recordHandEdit,
  snapshot,
} from "../../helpers/book.js";
import { importOrigin } from "../../helpers/versions.js";

const children: { kill(): void }[] = [];
afterEach(() => {
  for (const child of children.splice(0)) child.kill();
});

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
const ITEM: ApprovalItem = {
  kind: "positions",
  id: `sha256:${"c".repeat(64)}`,
};

function gated(
  input: ApprovalInput | undefined,
  items: (changes: ChangeSet) => ApprovalItem[] = () => [ITEM],
): WriteContext {
  return { ...ctx, approval: { input, items } };
}

function holdLock(root: string): void {
  const child = spawn(process.execPath, ["-e", "setTimeout(() => {}, 60000)"]);
  children.push(child);
  writeFileSync(
    path.join(root, ".capdesk/lock"),
    `{"host":"${HOST}","pid":${String(child.pid)}}\n`,
  );
}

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

/** A book whose positions head is `change`, stored through a gated, approved write. */
function bookWithHead(): { root: string; file: string } {
  const root = makeBook();
  const first = storeScopedVersion(root, gated({ text: "yes" }), change);
  if (!first.ok || first.file === undefined) throw new Error("setup store");
  return { root, file: first.file };
}

describe("applyChangesOrUnchanged: the checks before group 4 still win (M1)", () => {
  it("an invalid config and no approval: only the config error; the build never runs", () => {
    const root = makeBook();
    writeFileSync(
      path.join(root, ".capdesk/config.yaml"),
      stringifyBook({
        schema: 1,
        approval_mode: "chat",
        dispatch: "auto",
        git: { autocommit: true },
        extra: 1,
      }),
    );
    // CAP-009 class A: the hand edit is recorded, so step 2a passes and the
    // config check under test runs.
    recordHandEdit(root, ".capdesk/config.yaml");
    const before = snapshot(root);
    const build = vi.fn(() => ({ unchanged: NO_CHANGE }));
    const result = applyChangesOrUnchanged(root, gated(undefined), build);
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.errors.map((e) => [e.code, e.field])).toEqual([
      ["CONFIG_INVALID", "extra"],
    ]);
    expect(build).not.toHaveBeenCalled();
    expect(snapshot(root)).toEqual(before);
  });

  it("a held lock: BOOK_LOCKED only; the build never runs", () => {
    const root = makeBook();
    holdLock(root);
    const build = vi.fn(() => ({ unchanged: NO_CHANGE }));
    const result = applyChangesOrUnchanged(root, gated(undefined), build);
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.errors.map((e) => e.code)).toEqual(["BOOK_LOCKED"]);
    expect(build).not.toHaveBeenCalled();
  });

  it("readonly: PROFILE_DENIED only; the build never runs", () => {
    const root = makeBook();
    const build = vi.fn(() => ({ unchanged: NO_CHANGE }));
    const result = applyChangesOrUnchanged(
      root,
      { ...gated(undefined), profile: "readonly" },
      build,
    );
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.errors.map((e) => e.code)).toEqual(["PROFILE_DENIED"]);
    expect(build).not.toHaveBeenCalled();
  });

  it("a build refusal after an accepted approval: the build's error only, no entry", () => {
    const root = makeBook();
    const before = snapshot(root);
    const result = applyChangesOrUnchanged(
      root,
      gated({ text: "yes" }),
      () => ({
        errors: [{ code: "FILE_MISSING", message: "probe" }],
      }),
    );
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.errors.map((e) => e.code)).toEqual(["FILE_MISSING"]);
    expect(snapshot(root)).toEqual(before);
  });

  it("an ungated ctx answering unchanged: NO_CHANGE, no APPROVAL_REQUIRED", () => {
    const root = makeBook();
    const result = applyChangesOrUnchanged(root, ctx, () => ({
      unchanged: NO_CHANGE,
    }));
    expect(result).toEqual({ ok: true, entry: null, warnings: [NO_CHANGE] });
  });

  it("an ungated ctx that writes: one entry with no approval key", () => {
    const root = makeBook();
    const entries = ledger(root).length;
    const result = applyChangesOrUnchanged(
      root,
      ctx,
      () => new Map([["policy.yaml", new TextEncoder().encode("a: 1\n")]]),
    );
    expect(result.ok).toBe(true);
    const after = ledger(root);
    expect(after).toHaveLength(entries + 1);
    expect(Object.hasOwn(after.at(-1) ?? {}, "approval")).toBe(false);
  });

  it("a gated write: items() gets the exact built change set, once", () => {
    const root = makeBook();
    const built: ChangeSet = new Map([
      ["policy.yaml", new TextEncoder().encode("a: 1\n")],
    ]);
    const items = vi.fn(() => [ITEM]);
    const result = applyChangesOrUnchanged(
      root,
      gated({ text: "yes" }, items),
      () => built,
    );
    expect(result.ok).toBe(true);
    expect(items).toHaveBeenCalledTimes(1);
    expect(items).toHaveBeenCalledWith(built);
  });
});

describe("storeScopedVersion: group 4 before the build reads the head (M1)", () => {
  it("a change equal to the head, no approval: exactly APPROVAL_REQUIRED, not NO_CHANGE", () => {
    const { root } = bookWithHead();
    const before = snapshot(root);
    const entries = ledger(root).length;
    const result = storeScopedVersion(root, gated(undefined), change);
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.errors.map((e) => e.code)).toEqual(["APPROVAL_REQUIRED"]);
    expect(result.warnings).toEqual([]);
    expect(ledger(root)).toHaveLength(entries);
    expect(snapshot(root)).toEqual(before);
  });

  it("a change equal to the head, with an approval: NO_CHANGE, no entry, items() never called", () => {
    const { root } = bookWithHead();
    const before = snapshot(root);
    const entries = ledger(root).length;
    const items = vi.fn(() => [ITEM]);
    const result = storeScopedVersion(
      root,
      gated({ text: "yes" }, items),
      change,
    );
    expect(result).toEqual({ ok: true, warnings: [NO_CHANGE] });
    expect(items).not.toHaveBeenCalled();
    expect(ledger(root)).toHaveLength(entries);
    expect(snapshot(root)).toEqual(before);
  });

  it("a missing head file, no approval: APPROVAL_REQUIRED only, no FILE_MISSING and no data", () => {
    const { root, file } = bookWithHead();
    rmSync(path.join(root, file));
    // CAP-009 class A: the hand delete is recorded, so step 2a passes and
    // group 4 runs before the build would read the missing head.
    recordHandEdit(root, file);
    const before = snapshot(root);
    const result = storeScopedVersion(root, gated(undefined), change);
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.errors.map((e) => e.code)).toEqual(["APPROVAL_REQUIRED"]);
    expect(Object.hasOwn(result, "data")).toBe(false);
    expect(snapshot(root)).toEqual(before);
  });

  it("a missing head file, with an approval: the build runs and reports FILE_MISSING", () => {
    const { root, file } = bookWithHead();
    rmSync(path.join(root, file));
    const result = storeScopedVersion(root, gated({ text: "yes" }), change);
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.errors.map((e) => e.code)).toEqual(["FILE_MISSING"]);
  });

  it("a blank instruction: APPROVAL_REQUIRED with field approval, book unchanged", () => {
    const root = makeBook();
    const before = snapshot(root);
    const result = storeScopedVersion(root, gated({ text: "\t \n" }), change);
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.errors).toMatchObject([
      { code: "APPROVAL_REQUIRED", field: "approval" },
    ]);
    expect(result.errors).toHaveLength(1);
    expect(snapshot(root)).toEqual(before);
  });

  it("two approved stores of different changes: each entry holds its own instruction", () => {
    const { root } = bookWithHead();
    const second: ScopedChange = {
      ...change,
      cash: [{ account: "A", currency: "EUR", amount: "750.00" }],
    };
    const result = storeScopedVersion(
      root,
      gated({ text: "yes, the second one" }),
      second,
    );
    expect(result).toMatchObject({ ok: true });
    const approvals = ledger(root)
      .map(
        (e) =>
          (e.approval as { instruction?: string } | undefined)?.instruction,
      )
      .filter((i) => i !== undefined);
    expect(approvals).toEqual(["yes", "yes, the second one"]);
  });
});
