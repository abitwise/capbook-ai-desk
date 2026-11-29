// CAP-015 T5: the NO_CHANGE path of the guarded writer (ADR-0026 gf-arch22 item 4).
// applyChangesOrUnchanged runs ADR-0004 steps 1 to 3 like applyChanges; a build that
// answers `unchanged` writes no file, no ledger entry and makes no git call.
import { existsSync, writeFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import path from "node:path";
import { describe, expect, it } from "vitest";
import type { WarningCode } from "../../../src/core/codes.js";
import {
  applyChangesOrUnchanged,
  type WriteContext,
} from "../../../src/core/book/writer.js";
import type { Problem } from "../../../src/core/result.js";
import {
  commitCount,
  HOST,
  ledger,
  makeBook,
  NOW,
  snapshot,
} from "../../helpers/book.js";

const ctx: WriteContext = {
  command: "test write",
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
const lockFile = (root: string) => path.join(root, ".capdesk/lock");

describe("applyChangesOrUnchanged (CAP-015 T5)", () => {
  it("unchanged: ok, entry null, the warning, and the book byte-identical with the lock released", () => {
    const root = makeBook();
    const before = snapshot(root);
    const entries = ledger(root).length;
    let lockedDuringBuild = false;
    const result = applyChangesOrUnchanged(root, ctx, () => {
      lockedDuringBuild = existsSync(lockFile(root));
      return { unchanged: NO_CHANGE };
    });
    expect(result).toEqual({ ok: true, entry: null, warnings: [NO_CHANGE] });
    expect(lockedDuringBuild).toBe(true);
    expect(existsSync(lockFile(root))).toBe(false);
    expect(ledger(root)).toHaveLength(entries);
    expect(snapshot(root)).toEqual(before);
  });

  it("appends the warning after the lock's own warnings", () => {
    const root = makeBook();
    const dead = spawnSync(process.execPath, ["-e", ""]).pid;
    writeFileSync(lockFile(root), `{"host":"${HOST}","pid":${String(dead)}}\n`);
    const commits = commitCount(root);
    const result = applyChangesOrUnchanged(root, ctx, () => ({
      unchanged: NO_CHANGE,
    }));
    expect(result).toMatchObject({
      ok: true,
      entry: null,
      warnings: [{ code: "LOCK_BROKEN" }, NO_CHANGE],
    });
    expect(commitCount(root)).toBe(commits);
  });

  it("a change set is written as applyChanges writes it: 1 entry, 1 commit", () => {
    const root = makeBook();
    const entries = ledger(root).length;
    const commits = commitCount(root);
    const result = applyChangesOrUnchanged(
      root,
      ctx,
      () => new Map([["a.txt", new TextEncoder().encode("1")]]),
    );
    expect(result).toMatchObject({ ok: true, warnings: [] });
    expect(result.ok && result.entry?.files).toEqual([
      expect.objectContaining({ op: "write", path: "a.txt" }),
    ]);
    expect(ledger(root)).toHaveLength(entries + 1);
    expect(commitCount(root)).toBe(commits + 1);
  });

  it("a build's errors refuse with the book byte-identical", () => {
    const root = makeBook();
    const before = snapshot(root);
    const result = applyChangesOrUnchanged(root, ctx, () => ({
      errors: [{ code: "AS_OF_BEFORE_HEAD", message: "m", field: "as-of" }],
    }));
    expect(result).toEqual({
      ok: false,
      errors: [{ code: "AS_OF_BEFORE_HEAD", message: "m", field: "as-of" }],
      warnings: [],
    });
    expect(snapshot(root)).toEqual(before);
  });

  it("readonly is denied before the build runs", () => {
    const root = makeBook();
    let built = false;
    const result = applyChangesOrUnchanged(
      root,
      { ...ctx, profile: "readonly" },
      () => {
        built = true;
        return { unchanged: NO_CHANGE };
      },
    );
    expect(result).toMatchObject({
      ok: false,
      errors: [{ code: "PROFILE_DENIED" }],
    });
    expect(built).toBe(false);
  });
});
