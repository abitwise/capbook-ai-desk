// CI47 QE gap G-1: a control for the CAP-133 heap probe. The two CAP-133 files
// assert a count of 0 after the drained gc() (CI47 E-1, E-2). A probe that went
// blind, by a Node or V8 change to v8.queryObjects or to %FinalizeOptimization,
// would leave both of them green. Here the same probe must count the objects
// the program still holds: through a live local, and through the context of a
// hot closure, the shape the drain settles. Synthetic data only.
import v8 from "node:v8";
import vm from "node:vm";
import { describe, expect, it } from "vitest";

class Tracked {
  constructor(readonly id: string) {}
}

const N = 200;

/** The probe of CI47 E-1 and E-2, the same code: drain the compile jobs, then gc(). */
function exposeGc(): () => void {
  v8.setFlagsFromString("--expose-gc");
  const gc = vm.runInNewContext("gc") as unknown;
  if (typeof gc !== "function") throw new TypeError("gc is not reachable");
  v8.setFlagsFromString("--allow-natives-syntax");
  const settle = vm.runInNewContext(
    "(function () { %FinalizeOptimization(); })",
  ) as () => void;
  return () => {
    settle();
    (gc as () => void)();
  };
}

const count = () => v8.queryObjects(Tracked, { format: "count" });

const marked = () =>
  Array.from({ length: N }, (_, i) => new Tracked(`I-${String(i)}`));

/** An index like indexMaster: a closure over the entries, made hot so V8 compiles it. */
function hotLookup(): (id: string) => Tracked | undefined {
  const entries = marked();
  const by = () => {
    const map = new Map<string, Tracked>();
    for (const e of entries) map.set(e.id, e);
    return (id: string) => map.get(id);
  };
  let lookup = by();
  let hits = 0;
  for (let round = 0; round < 2000; round += 1) {
    lookup = by();
    if (lookup(`I-${String(round % N)}`) !== undefined) hits += 1;
  }
  if (hits !== 2000) throw new Error(`hotLookup: ${String(hits)} hits`);
  return lookup;
}

/** Marked objects held by a local of this frame while the probe runs. */
function heldByLocal(gc: () => void): number {
  const entries = marked();
  gc();
  const seen = count();
  expect(entries).toHaveLength(N);
  return seen;
}

describe("CI47 QE: the drained heap probe still counts what the program holds", () => {
  const gc = exposeGc();

  it("nothing held: the count is 0", () => {
    gc();
    expect(count()).toBe(0);
  });

  it("a live local: the count is every marked object", () => {
    expect(heldByLocal(gc)).toBe(N);
    gc();
    expect(count()).toBe(0);
  });

  it("a hot closure the program keeps: the count is every entry", () => {
    const lookup = hotLookup();
    gc();
    expect(count()).toBe(N);
    expect(lookup("I-0")?.id).toBe("I-0");
  });
});
