// CAP-024 T1: the shared selection read (ADR-0030 decision 2; criteria 12 and 19
// at the core). readSelectionId gives compute's selection id and compute's single
// error for the same fault, and never reads instruments.yaml. Synthetic data.
import { describe, expect, it } from "vitest";
import { readHeads } from "../../../src/core/book/versions.js";
import { compute } from "../../../src/core/compute/command.js";
import { readSelectionId } from "../../../src/core/compute/inputs.js";
import { AS_OF, before } from "../../helpers/compute-book.js";
import { testWrite } from "../../helpers/doctor.js";
import { crit12Book } from "../../helpers/run-book.js";

function heads(root: string): [string, string] {
  const h = readHeads(root);
  if (!h.ok || h.policy === null || h.positions === null) {
    throw new Error("heads");
  }
  return [h.policy, h.positions];
}

describe("readSelectionId (ADR-0030 decision 2)", () => {
  it("criterion 12 book: the id equals compute's data.inputs.prices", () => {
    const root = crit12Book();
    const c = compute(root, AS_OF);
    expect(c.ok).toBe(true);
    expect(readSelectionId(root, ...heads(root), AS_OF)).toEqual({
      ok: true,
      id: (c.data.inputs as { prices: string }).prices,
    });
  });

  it("a ledgered prices file on or before d that is not YAML: its single error equals compute's", () => {
    const root = crit12Book();
    testWrite(root, { [`prices/${before(3)}.yaml`]: "closes: [\n" });
    const c = compute(root, AS_OF);
    const r = readSelectionId(root, ...heads(root), AS_OF);
    expect(r.ok).toBe(false);
    expect(c.errors).toHaveLength(1);
    expect(r.ok ? [] : r.errors).toEqual(c.errors);
  });

  it("a damaged instruments.yaml: readSelectionId succeeds while compute refuses", () => {
    const root = crit12Book();
    const want = readSelectionId(root, ...heads(root), AS_OF);
    testWrite(root, { "instruments.yaml": "[\n" });
    expect(compute(root, AS_OF).ok).toBe(false);
    expect(readSelectionId(root, ...heads(root), AS_OF)).toEqual(want);
  });
});
