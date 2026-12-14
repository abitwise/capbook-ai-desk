// CAP-023 T1: the held read of instruments.yaml for `compute` (NFR-15, ADR-0006).
// Only held ids are kept, each exposure map as [name, share] pairs in code-unit
// order; a damaged master gives readMaster's one problem, unchanged.
import { writeFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  readHeldInstruments,
  readInstruments,
} from "../../../src/core/instruments/master.js";
import { tempDir } from "../../helpers/book.js";

function book(content: string): string {
  const root = tempDir();
  writeFileSync(path.join(root, "instruments.yaml"), content);
  return root;
}

const entry = (id: string, extra: Record<string, unknown> = {}) => ({
  id,
  name: "n",
  type: "fund",
  currency: "USD",
  ...extra,
});

describe("readHeldInstruments", () => {
  it("keeps only held ids, each map in code-unit order, not parse order", () => {
    const root = book(
      JSON.stringify([
        entry("A", { exposures: { sector: { x: 1 } } }),
        entry("B", {
          sleeve: "growth",
          exposures: {
            sector: { "9": 0.5, "10": 0.5 },
            country: { US: 1 },
            currency: { USD: 1 },
          },
        }),
        entry("C"),
      ]),
    );
    expect(readHeldInstruments(root, new Set(["B"]))).toEqual({
      ok: true,
      instruments: [
        {
          id: "B",
          sleeve: "growth",
          sector: [
            ["10", 0.5],
            ["9", 0.5],
          ],
          country: [["US", 1]],
          currency: [["USD", 1]],
        },
      ],
    });
  });

  it("an entry with no exposures has no map fields, and the master currency is not one", () => {
    const root = book(JSON.stringify([entry("A", { sleeve: null })]));
    const read = readHeldInstruments(root, new Set(["A"]));
    expect(read).toEqual({ ok: true, instruments: [{ id: "A" }] });
    expect(read.ok && Object.keys(read.instruments[0] ?? {})).toEqual(["id"]);
  });

  it.each([
    ["not valid YAML", "[{\n"],
    ["outside the schema", JSON.stringify([{ id: "A" }])],
  ])("a damaged master (%s) gives readInstruments' result", (_, text) => {
    const root = book(text);
    expect(readHeldInstruments(root, new Set(["A"]))).toEqual(
      readInstruments(root),
    );
    expect(readHeldInstruments(root, new Set(["A"])).ok).toBe(false);
  });
});
