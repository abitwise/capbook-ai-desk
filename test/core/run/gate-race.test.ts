// CAP-051: both run checks of a gated write run under the book lock. node:fs is
// wrapped as in cap025-race-qe.test.ts: a whole other command runs just before the
// gated write creates its lock, so a check made before the lock would miss it.
import path from "node:path";
import { beforeEach, describe, expect, it, vi } from "vitest";

type RealFs = typeof import("node:fs");

const race = vi.hoisted(() => ({
  lock: "",
  first: undefined as (() => void) | undefined,
}));

vi.mock("node:fs", async (importOriginal) => {
  const real = await importOriginal<RealFs>();
  const wrapped = {
    ...real,
    openSync: ((p: string, flags: unknown, ...rest: unknown[]) => {
      if (String(p) === race.lock && flags === "wx") {
        const other = race.first;
        race.first = undefined;
        other?.();
      }
      return (real.openSync as (...a: unknown[]) => number)(p, flags, ...rest);
    }) as RealFs["openSync"],
  };
  return { ...wrapped, default: wrapped };
});

const { applyChanges } = await import("../../../src/core/book/writer.js");
const { abandonRun, startRun } =
  await import("../../../src/core/run/commands.js");
const { makeBook, snapshot } = await import("../../helpers/book.js");
const { add, ctx, hashOf, ID, openBook, verdictOn } =
  await import("../../helpers/cap025.js");
const { AS_OF } = await import("../../helpers/compute-book.js");

beforeEach(() => {
  race.lock = "";
  race.first = undefined;
});

const TEXT = "a: 1\n";
const ITEM = { kind: "policy", id: hashOf(TEXT) } as const;

/** The gated write, with the whole of `other` just before it takes the lock. */
function applyAfter(root: string, run: string | null, other: () => void) {
  let after: unknown;
  race.lock = path.join(root, ".capdesk/lock");
  race.first = () => {
    other();
    after = snapshot(root);
  };
  const r = applyChanges(
    root,
    {
      ...ctx("test gated"),
      run,
      approval: { input: { text: "yes" }, items: () => [ITEM] },
    },
    () => new Map([["notes/a.txt", new TextEncoder().encode(TEXT)]]),
  );
  expect(after).toBeDefined();
  expect(snapshot(root)).toEqual(after);
  return r.ok ? { codes: [] } : { codes: r.errors.map((e) => e.code), ...r };
}

describe("a gated write beside another command", () => {
  it("a run start completes first: RUN_FLAG_REQUIRED naming it", () => {
    const root = makeBook();
    const r = applyAfter(root, null, () => {
      const started = startRun(root, ctx("run start"), {
        asOf: AS_OF,
        workflow: "status",
        dispatch: "role-load",
        harness: null,
        coreVersion: "0.0.0",
      });
      expect(started.ok).toBe(true);
    });
    expect(r).toMatchObject({
      codes: ["RUN_FLAG_REQUIRED"],
      data: { run: ID },
    });
  });

  it("a run abandon completes first: RUN_NOT_OPEN, though the run held a PASS", async () => {
    const root = await openBook();
    add(root, ID, "verdicts", verdictOn(null, "PASS", [], [ITEM]));
    const r = applyAfter(root, ID, () => {
      const closed = abandonRun(root, AS_OF, ctx("run abandon"), ID, null);
      expect(closed.ok).toBe(true);
    });
    expect(r).toMatchObject({ codes: ["RUN_NOT_OPEN"], data: { run: ID } });
  });

  it("a FAIL is recorded over the PASS first: VERDICT_REQUIRED naming FAIL", async () => {
    const root = await openBook();
    add(root, ID, "verdicts", verdictOn(null, "PASS", [], [ITEM]));
    const r = applyAfter(root, ID, () =>
      add(root, ID, "verdicts", verdictOn(null, "FAIL", ["late"], [ITEM])),
    );
    expect(r).toMatchObject({
      codes: ["VERDICT_REQUIRED"],
      data: { run: ID, items: [{ ...ITEM, verdict: "FAIL" }] },
    });
  });
});
