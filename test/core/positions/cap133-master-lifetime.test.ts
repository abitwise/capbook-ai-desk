// CAP-133 (R-123-1, Security/NFR 441193c1 section 4, F-074-1): the parsed
// instrument master that `readMaster` returns is no longer reachable when
// `planScoped` reads the head. A heap query inside the synchronous import sees
// it: after gc(), v8.queryObjects counts the objects built on a marker
// prototype (a WeakRef cannot, ECMAScript KeepDuringJob keeps its target alive
// until the job ends). A plain wrapper puts the markers on readMaster's result
// and its entries array; a plain readHeads wrapper counts them at each head
// read made by planScoped. Wrappers are plain functions, never vi.fn, because
// call records would keep the master alive. The result with the wrappers armed
// must equal the result without them. Wall time is never asserted. Synthetic
// data only.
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
  class TrackedMaster {}
  // Species is Array, so a map or filter on the entries makes plain arrays.
  class TrackedEntries extends Array<unknown> {
    static override get [Symbol.species]() {
      return Array;
    }
  }
  return {
    TrackedMaster,
    TrackedEntries,
    armed: false,
    gc: undefined as undefined | (() => void),
    masters: 0,
    reads: [] as { master: number; entries: number }[],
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
        probe.masters += 1;
        Object.setPrototypeOf(result, probe.TrackedMaster.prototype);
        Object.setPrototypeOf(result.entries, probe.TrackedEntries.prototype);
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
      // The frame above this one is the caller; expectHead and the writer also read heads.
      const caller = new Error().stack?.split("\n")[2] ?? "";
      if (
        probe.armed &&
        probe.gc !== undefined &&
        /\bplanScoped\b/.test(caller)
      ) {
        probe.gc();
        probe.reads.push({
          master: v8.queryObjects(probe.TrackedMaster, { format: "count" }),
          entries: v8.queryObjects(probe.TrackedEntries, { format: "count" }),
        });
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

/** gc() for the heap query: the flag set at run time, read through a new context. */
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

/** One run of `go` on a fresh copy of `book`, armed or not; returns what it left. */
async function runOn(
  book: string,
  armed: boolean,
  go: (root: string) => Promise<{ code: number; stdout: string }>,
) {
  const root = tempDir();
  cpSync(book, root, { recursive: true });
  probe.reads = [];
  probe.masters = 0;
  probe.armed = armed;
  try {
    const r = await go(root);
    return {
      code: r.code,
      stdout: r.stdout.replaceAll(root, "<book>"),
      // The git commit id carries the wall-clock commit time, so it is left out.
      state: { ...state(root), head: null },
      reads: probe.reads,
      masters: probe.masters,
    };
  } finally {
    probe.armed = false;
  }
}

describe("CAP-133 the master is unreachable at planScoped's head read", () => {
  probe.gc = exposeGc();

  it.each([
    ["dry run", (root: string) => dryRun(root, FILE)],
    ["apply", (root: string) => apply(root, FILE)],
  ])(
    "%s: no TrackedMaster or TrackedEntries at the head read, and the result is unchanged",
    async (_mode, go) => {
      const book = importBook(MASTER);
      const plain = await runOn(book, false, go);
      const seen = await runOn(book, true, go);
      expect(plain.code, plain.stdout).toBe(0);
      // The head read happened, so a refusal at the master read cannot pass.
      expect(seen.masters).toBeGreaterThanOrEqual(1);
      expect(seen.reads.length).toBeGreaterThanOrEqual(1);
      // The master is reachable at the head read if either count is above 0.
      expect(
        seen.reads,
        "readMaster's master (or its entries) is reachable at planScoped's head read",
      ).toEqual(seen.reads.map(() => ({ master: 0, entries: 0 })));
      // The observer changes nothing: output and every book byte are equal.
      expect(seen.code).toBe(plain.code);
      expect(seen.stdout).toBe(plain.stdout);
      expect(seen.state).toEqual(plain.state);
    },
    60_000,
  );
});
