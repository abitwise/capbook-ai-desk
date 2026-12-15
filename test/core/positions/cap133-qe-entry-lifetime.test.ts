// CAP-133 QE (R-123-1, F-074-1): no entry object of the parsed instrument
// master is reachable when `planScoped` reads the head. The engineer's file
// marks readMaster's result and its entries array. A copy of the array or an
// id index over the entries keeps every entry live but neither marked object,
// so that file passes on it. Here each entry object is marked too, and the
// same heap query (gc(), then v8.queryObjects) counts them at each head read
// made by planScoped. Wrappers are plain functions, never vi.fn. The result
// with the wrappers armed must equal the result without them. Synthetic data
// only.
import { cpSync } from "node:fs";
import v8 from "node:v8";
import vm from "node:vm";
import { describe, expect, it, vi } from "vitest";
import { tempDir } from "../../helpers/book.js";
import {
  apply,
  dryRun,
  entry,
  importBook,
  csv,
  pos,
  cash,
  state,
} from "../../helpers/import-book.js";

const probe = vi.hoisted(() => {
  class TrackedEntry {}
  return {
    TrackedEntry,
    armed: false,
    gc: undefined as undefined | (() => void),
    marked: 0,
    reads: [] as number[],
  };
});

vi.mock("../../../src/core/instruments/master.js", async (importOriginal) => {
  const real =
    await importOriginal<
      typeof import("../../../src/core/instruments/master.js")
    >();
  return {
    ...real,
    readMaster: (root: string) => {
      const result = real.readMaster(root);
      if (probe.armed && result.ok) {
        for (const e of result.entries) {
          Object.setPrototypeOf(e, probe.TrackedEntry.prototype);
        }
        probe.marked += result.entries.length;
      }
      return result;
    },
  };
});

vi.mock("../../../src/core/book/versions.js", async (importOriginal) => {
  const real =
    await importOriginal<typeof import("../../../src/core/book/versions.js")>();
  return {
    ...real,
    readHeads: (root: string) => {
      const caller = new Error().stack?.split("\n")[2] ?? "";
      if (
        probe.armed &&
        probe.gc !== undefined &&
        /\bplanScoped\b/.test(caller)
      ) {
        probe.gc();
        probe.reads.push(
          v8.queryObjects(probe.TrackedEntry, { format: "count" }),
        );
      }
      return real.readHeads(root);
    },
  };
});

const COUNT = 1200;
const id = (i: number) => `I-${String(i).padStart(4, "0")}`;
const MASTER = Array.from({ length: COUNT }, (_, i) =>
  entry(id(i), `ZZ0T${String(i).padStart(8, "0")}`, `S${i}`),
);
const FILE = csv(
  pos("A", { instrument: id(0) }),
  pos("A", { instrument: id(COUNT - 1) }, "5", "250.00"),
  cash("A", "100.00"),
);

function exposeGc(): () => void {
  v8.setFlagsFromString("--expose-gc");
  const gc = vm.runInNewContext("gc") as unknown;
  if (typeof gc !== "function") throw new TypeError("gc is not reachable");
  // A pending V8 compile job holds the function it compiles, and so that
  // function's context, until the main thread installs the code. For a hot
  // closure over the entries that is a root the import does not own, and it
  // lasts as long as the background compile takes (ci47). Finish those jobs
  // first, so the query sees only what the program itself keeps.
  v8.setFlagsFromString("--allow-natives-syntax");
  const settle = vm.runInNewContext(
    "(function () { %FinalizeOptimization(); })",
  ) as () => void;
  return () => {
    settle();
    (gc as () => void)();
  };
}

async function runOn(
  book: string,
  armed: boolean,
  go: (root: string) => Promise<{ code: number; stdout: string }>,
) {
  const root = tempDir();
  cpSync(book, root, { recursive: true });
  probe.reads = [];
  probe.marked = 0;
  probe.armed = armed;
  try {
    const r = await go(root);
    return {
      code: r.code,
      stdout: r.stdout.replaceAll(root, "<book>"),
      // The git commit id carries the wall-clock commit time, so it is left out.
      state: { ...state(root), head: null },
      reads: probe.reads,
      marked: probe.marked,
    };
  } finally {
    probe.armed = false;
  }
}

describe("CAP-133 QE no master entry is reachable at planScoped's head read", () => {
  probe.gc = exposeGc();

  it.each([
    ["dry run", (root: string) => dryRun(root, FILE)],
    ["apply", (root: string) => apply(root, FILE)],
  ])(
    "%s: no TrackedEntry at the head read, and the result is unchanged",
    async (_mode, go) => {
      const book = importBook(MASTER);
      const plain = await runOn(book, false, go);
      const seen = await runOn(book, true, go);
      expect(plain.code, plain.stdout).toBe(0);
      expect(seen.marked).toBeGreaterThanOrEqual(COUNT);
      expect(seen.reads.length).toBeGreaterThanOrEqual(1);
      expect(
        seen.reads,
        "an entry of readMaster's master is reachable at planScoped's head read",
      ).toEqual(seen.reads.map(() => 0));
      expect(seen.code).toBe(plain.code);
      expect(seen.stdout).toBe(plain.stdout);
      expect(seen.state).toEqual(plain.state);
    },
    60_000,
  );
});
