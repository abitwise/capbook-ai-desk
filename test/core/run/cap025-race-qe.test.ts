// CAP-025 QE: the open-run checks run under the book lock (S24-2, SN145-3, ADR-0030
// decisions 12 and 13). node:fs is wrapped so that a whole other command runs just
// before the command under test creates its lock: the other one wins, and the one
// under test must see what it wrote. A check made before the lock would miss it.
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

const { abandonRun, finishRun, startRun } =
  await import("../../../src/core/run/commands.js");
const { runIds, listRuns, readManifest } =
  await import("../../../src/core/run/manifest.js");
const { ledger, makeBook } = await import("../../helpers/book.js");
const { ctx, ID, openBook } = await import("../../helpers/cap025.js");
const { AS_OF } = await import("../../helpers/compute-book.js");

beforeEach(() => {
  race.lock = "";
  race.first = undefined;
});

const begin = (root: string) =>
  startRun(root, ctx("run start"), {
    asOf: AS_OF,
    workflow: "status",
    dispatch: "role-load",
    harness: null,
    coreVersion: "0.0.0",
  });
const finish = (root: string) => finishRun(root, AS_OF, ctx("run finish"), ID);
const abandon = (root: string) =>
  abandonRun(root, AS_OF, ctx("run abandon"), ID, "lost");

/** Runs `cmd` with the whole of `other` just before `cmd` takes the lock. */
function after<T>(root: string, other: () => { ok: boolean }, cmd: () => T): T {
  let won = false;
  race.lock = path.join(root, ".capdesk/lock");
  race.first = () => {
    won = other().ok;
  };
  const out = cmd();
  expect(won).toBe(true);
  return out;
}

describe("two commands at once", () => {
  it("two run starts: the second is RUN_OPEN naming the first's run, and one run exists", () => {
    const root = makeBook();
    const r = after(
      root,
      () => begin(root),
      () => begin(root),
    );
    expect(r.errors.map((e) => e.code)).toEqual(["RUN_OPEN"]);
    expect(r.data["run"]).toBe(ID);
    const runs = listRuns(root);
    expect(runs.ok && runIds(runs.names)).toEqual([ID]);
  });

  it.each([
    ["run finish after run abandon", abandon, finish, "abandoned"],
    ["run abandon after run finish", finish, abandon, "finished"],
    ["run finish after run finish", finish, finish, "finished"],
  ] as const)(
    "%s: RUN_NOT_OPEN, the first outcome kept, 1 ledger entry",
    async (_name, first, second, status) => {
      const root = await openBook();
      const entries = ledger(root).length;
      const r = after(
        root,
        () => first(root),
        () => second(root),
      );
      expect(r.errors.map((e) => e.code)).toEqual(["RUN_NOT_OPEN"]);
      const read = readManifest(root, ID);
      expect(read.ok && read.manifest.status).toBe(status);
      expect(ledger(root)).toHaveLength(entries + 1);
    },
  );
});
