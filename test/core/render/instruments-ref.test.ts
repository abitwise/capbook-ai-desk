// CAP-030 T2, criterion 14 at library level (ADR-0010 derived refs; ADR-0034
// decision 1): the one master read also returns the `instruments=` ref, the
// SHA-256 of the canonical JSON of the master entries whose id is held or a
// policy vehicle, sorted by id, each exposure share as its numberText string.
// The expected refs hash hand-written JSON literals. Synthetic data only.
import { createHash } from "node:crypto";
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  readHeldInstruments,
  readInstruments,
} from "../../../src/core/instruments/master.js";
import { tempDir } from "../../helpers/book.js";

const hashOf = (json: string) =>
  `sha256:${createHash("sha256").update(json, "utf8").digest("hex")}`;

const HELD_A = {
  id: "HELD-A",
  name: "Held A",
  type: "etf",
  currency: "EUR",
  sleeve: "core",
  exposures: { sector: { tech: 0.27, other: 0.73 }, currency: { EUR: 1 } },
};
const HELD_B = { id: "HELD-B", name: "Held B", type: "fund", currency: "USD" };
const VEHICLE = {
  id: "VEH-1",
  name: "Vehicle",
  type: "etf",
  currency: "EUR",
  sleeve: "core",
};
const OTHER = { id: "OTHER-1", name: "Other", type: "bond", currency: "EUR" };

/** The hand-written canonical JSON of [HELD-A, HELD-B, VEH-1], by id. */
const EXPECTED =
  '[{"currency":"EUR","exposures":{"currency":{"EUR":"1"},"sector":{"other":"0.73","tech":"0.27"}},"id":"HELD-A","name":"Held A","sleeve":"core","type":"etf"},' +
  '{"currency":"USD","id":"HELD-B","name":"Held B","type":"fund"},' +
  '{"currency":"EUR","id":"VEH-1","name":"Vehicle","sleeve":"core","type":"etf"}]';

function masterBook(entries: unknown[] | string): string {
  const root = tempDir();
  mkdirSync(root, { recursive: true });
  writeFileSync(
    path.join(root, "instruments.yaml"),
    typeof entries === "string" ? entries : `${JSON.stringify(entries)}\n`,
  );
  return root;
}

const HELD = new Set(["HELD-A", "HELD-B"]);
const REF_IDS = new Set(["HELD-A", "HELD-B", "VEH-1"]);

function refOf(root: string): string | undefined {
  const r = readHeldInstruments(root, HELD, REF_IDS);
  if (!r.ok) throw new Error(JSON.stringify(r.errors));
  return r.instrumentsRef;
}

describe("readHeldInstruments with refIds: the instruments= ref (criterion 14)", () => {
  it("equals the hash of the hand-written canonical JSON, entries by id, shares as strings", () => {
    // File order is not id order, and an unheld non-vehicle entry is present.
    const root = masterBook([VEHICLE, OTHER, HELD_B, HELD_A]);
    expect(refOf(root)).toBe(hashOf(EXPECTED));
  });

  it("the held result is unchanged by refIds, and has no ref without them", () => {
    const root = masterBook([VEHICLE, OTHER, HELD_B, HELD_A]);
    const without = readHeldInstruments(root, HELD);
    const withRef = readHeldInstruments(root, HELD, REF_IDS);
    if (!without.ok || !withRef.ok) throw new Error("read failed");
    expect(withRef.instruments).toEqual(without.instruments);
    expect(without.instrumentsRef).toBeUndefined();
    expect(without.instruments.map((i) => i.id)).toEqual(["HELD-B", "HELD-A"]);
  });

  it("an added entry neither held nor a vehicle leaves the ref unchanged", () => {
    const base = refOf(masterBook([HELD_A, HELD_B, VEHICLE]));
    const added = refOf(
      masterBook([HELD_A, HELD_B, VEHICLE, OTHER, { ...OTHER, id: "OTHER-2" }]),
    );
    expect(base).toMatch(/^sha256:[0-9a-f]{64}$/);
    expect(added).toBe(base);
  });

  it("a held entry's name, or one share in its last digit, moves the ref", () => {
    const base = refOf(masterBook([HELD_A, HELD_B, VEHICLE]));
    const renamed = refOf(
      masterBook([{ ...HELD_A, name: "Held A2" }, HELD_B, VEHICLE]),
    );
    // 0.27 + 2^-54 is the next double: same sum within 1e-9, other text.
    const nudged = 0.27 + 2 ** -54;
    expect(String(nudged)).not.toBe("0.27");
    const reshared = refOf(
      masterBook([
        {
          ...HELD_A,
          exposures: {
            ...HELD_A.exposures,
            sector: { tech: nudged, other: 0.73 },
          },
        },
        HELD_B,
        VEHICLE,
      ]),
    );
    expect(base).toMatch(/^sha256:[0-9a-f]{64}$/);
    expect(renamed).not.toBe(base);
    expect(reshared).not.toBe(base);
    expect(reshared).not.toBe(renamed);
  });

  it("a damaged master gives readInstruments' one FILE_* fault", () => {
    const root = masterBook("- id: [\n");
    const got = readHeldInstruments(root, HELD, REF_IDS);
    expect(got).toEqual(readInstruments(root));
    expect(got.ok).toBe(false);
  });
});
