// CAP-017 T2: the writer's group-3 head check (WriteContext.headCheck). It runs
// under the lock, after the out-of-band scan and the config, and before the
// approval check: HEAD_MOVED beats APPROVAL_REQUIRED, and a pending edit beats
// HEAD_MOVED. Every refusal leaves the book byte-identical and no lock behind.
import { existsSync, writeFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  applyChanges,
  type WriteContext,
} from "../../../src/core/book/writer.js";
import type { Errors } from "../../../src/core/result.js";
import { HOST, ledger, makeBook, NOW, snapshot } from "../../helpers/book.js";

const MOVED: Errors = [
  {
    code: "HEAD_MOVED",
    message: "the positions head moved since the dry run",
    field: "expect-head",
  },
];

function ctx(
  headCheck: () => Errors | undefined,
  approval: string | undefined,
): WriteContext {
  return {
    command: "test write",
    profile: "interactive",
    run: null,
    now: NOW,
    pid: process.pid,
    host: HOST,
    headCheck,
    approval: {
      input: approval === undefined ? undefined : { text: approval },
      items: () => [],
    },
  };
}

const build = () => new Map([["notes/a.txt", new TextEncoder().encode("a\n")]]);

/** Runs the write and checks the book is unchanged with no lock left. */
function refusedCodes(root: string, c: WriteContext): string[] {
  const before = { ...snapshot(root), ledger: ledger(root) };
  const r = applyChanges(root, c, build);
  expect(r.ok).toBe(false);
  expect({ ...snapshot(root), ledger: ledger(root) }).toEqual(before);
  expect(existsSync(path.join(root, ".capdesk/lock"))).toBe(false);
  return r.ok ? [] : r.errors.map((e) => e.code);
}

describe("WriteContext.headCheck (group 3)", () => {
  it("a mismatch with an approval gives only HEAD_MOVED", () => {
    const root = makeBook();
    expect(
      refusedCodes(
        root,
        ctx(() => MOVED, "ok"),
      ),
    ).toEqual(["HEAD_MOVED"]);
  });

  it("a mismatch with no approval gives only HEAD_MOVED, not APPROVAL_REQUIRED", () => {
    const root = makeBook();
    expect(
      refusedCodes(
        root,
        ctx(() => MOVED, undefined),
      ),
    ).toEqual(["HEAD_MOVED"]);
  });

  it("a match with no approval gives APPROVAL_REQUIRED", () => {
    const root = makeBook();
    expect(
      refusedCodes(
        root,
        ctx(() => undefined, undefined),
      ),
    ).toEqual(["APPROVAL_REQUIRED"]);
  });

  it("a pending out-of-band edit is refused by the scan before the head check runs", () => {
    const root = makeBook();
    writeFileSync(path.join(root, ".gitattributes"), "* -text\n# edited\n");
    let called = 0;
    const codes = refusedCodes(
      root,
      ctx(() => {
        called++;
        return MOVED;
      }, "ok"),
    );
    expect(codes).not.toContain("HEAD_MOVED");
    expect(codes.length).toBeGreaterThan(0);
    expect(called).toBe(0);
  });

  it("the lock file exists while the head check runs", () => {
    const root = makeBook();
    let locked: boolean | undefined;
    refusedCodes(
      root,
      ctx(() => {
        locked = existsSync(path.join(root, ".capdesk/lock"));
        return MOVED;
      }, "ok"),
    );
    expect(locked).toBe(true);
  });

  it("a match with an approval writes, and a writer without headCheck behaves as before", () => {
    const root = makeBook();
    expect(
      applyChanges(
        root,
        ctx(() => undefined, "ok"),
        build,
      ).ok,
    ).toBe(true);
    const plain: WriteContext = { ...ctx(() => MOVED, "ok") };
    delete plain.headCheck;
    expect(
      applyChanges(
        root,
        plain,
        () => new Map([["notes/b.txt", new TextEncoder().encode("b\n")]]),
      ).ok,
    ).toBe(true);
  });
});
