// CAP-050: recordProposal, the recorder of the gated dry runs (criterion 9; ADR-0021
// decision 2, ADR-0025, ADR-0030 decisions 5 to 7). The commands' own cases are in
// test/cli/dry-run-proposal.test.ts. Synthetic bytes only.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { abandonRun } from "../../../src/core/run/commands.js";
import {
  proposalEntry,
  recordProposal,
  type ProposalItem,
} from "../../../src/core/run/proposals.js";
import { ledger, recordHandEdit, snapshot } from "../../helpers/book.js";
import { ctx, hashOf, ID, MANIFEST, openBook } from "../../helpers/cap025.js";
import { AS_OF } from "../../helpers/compute-book.js";
import { sha256Hex } from "../../helpers/doctor.js";
import { manifestOf } from "../../helpers/run-book.js";

const bytes = (text: string) => new TextEncoder().encode(text);
const POSITIONS: ProposalItem = {
  kind: "positions",
  bytes: bytes("the version\n"),
};
const mapping = (source: string): ProposalItem => ({
  kind: "mapping",
  bytes: bytes("the mapping\n"),
  source,
});
const fileOf = (kind: string, text: string) =>
  `runs/${ID}/proposals/${kind}-${sha256Hex(text).slice(0, 16)}.yaml`;
const POSITIONS_ENTRY = {
  kind: "positions",
  id: hashOf("the version\n"),
  path: fileOf("positions", "the version\n"),
};
const mappingEntry = (source: string) => ({
  kind: "mapping",
  id: `imports/mappings/${source}.yaml@${hashOf("the mapping\n")}`,
  path: fileOf("mapping", "the mapping\n"),
  source,
});

const record = (root: string, items: ProposalItem[], run = ID, opts = {}) =>
  recordProposal(root, ctx("test dry run"), run, () => ({ items }), opts);
const codes = (r: { ok: boolean; errors?: { code: string }[] }) =>
  r.errors?.map((e) => e.code);
const proposals = (root: string) => manifestOf(root, ID).proposals;
const lastFiles = (root: string) =>
  (ledger(root).at(-1) as { files: { path: string }[] }).files.map(
    (f) => f.path,
  );

describe("criterion 9: two proposals in one change set", () => {
  it("a positions and a mapping proposal: 2 files, 2 entries, 1 ledger entry; only the mapping carries its source", async () => {
    const root = await openBook();
    const n = ledger(root).length;
    const r = record(root, [POSITIONS, mapping("broker-x")]);
    const entries = [POSITIONS_ENTRY, mappingEntry("broker-x")];
    expect(r).toEqual({ ok: true, proposals: entries, warnings: [] });
    expect(proposals(root)).toEqual(entries);
    expect(ledger(root)).toHaveLength(n + 1);
    expect(ledger(root).at(-1)).toMatchObject({
      run: ID,
      command: "test dry run",
    });
    expect(lastFiles(root)).toEqual([
      MANIFEST,
      ...entries.map((e) => e.path).sort(),
    ]);
    const read = (p: string) => readFileSync(path.join(root, p), "utf8");
    expect(read(POSITIONS_ENTRY.path)).toBe("the version\n");
    expect(read(mappingEntry("broker-x").path)).toBe("the mapping\n");
  });
});

describe("what is already recorded", () => {
  it("the same mapping bytes for another source: 2 entries, 1 file, and the second ledger entry lists only the manifest", async () => {
    const root = await openBook();
    record(root, [mapping("broker-x")]);
    const n = ledger(root).length;
    expect(record(root, [mapping("broker-y")])).toEqual({
      ok: true,
      proposals: [mappingEntry("broker-y")],
      warnings: [],
    });
    expect(proposals(root)).toEqual([
      mappingEntry("broker-x"),
      mappingEntry("broker-y"),
    ]);
    expect(ledger(root)).toHaveLength(n + 1);
    expect(lastFiles(root)).toEqual([MANIFEST]);
  });

  it("one recorded item with one new item: 1 entry added, both returned", async () => {
    const root = await openBook();
    record(root, [POSITIONS]);
    const n = ledger(root).length;
    const r = record(root, [POSITIONS, mapping("broker-x")]);
    const entries = [POSITIONS_ENTRY, mappingEntry("broker-x")];
    expect(r).toMatchObject({ ok: true, proposals: entries });
    expect(proposals(root)).toEqual(entries);
    expect(ledger(root)).toHaveLength(n + 1);
    expect(lastFiles(root)).toEqual([MANIFEST, entries[1]?.path]);
  });

  it.each([
    ["a repeat", [POSITIONS], [POSITIONS_ENTRY]],
    ["no item", [], []],
  ])(
    "%s: ok with no warning, nothing written",
    async (_name, items, entries) => {
      const root = await openBook();
      record(root, [POSITIONS]);
      const was = snapshot(root);
      expect(record(root, items)).toEqual({
        ok: true,
        proposals: entries,
        warnings: [],
      });
      expect(snapshot(root)).toEqual(was);
    },
  );

  it("a kind's bytes recorded for another kind are a new proposal", async () => {
    const root = await openBook();
    record(root, [POSITIONS]);
    record(root, [{ kind: "policy", bytes: POSITIONS.bytes }]);
    expect(proposals(root)).toEqual([
      POSITIONS_ENTRY,
      {
        kind: "policy",
        id: POSITIONS_ENTRY.id,
        path: fileOf("policy", "the version\n"),
      },
    ]);
  });
});

describe("a file already at the proposal's path", () => {
  const placed = async (text: string) => {
    const root = await openBook();
    const file = path.join(root, POSITIONS_ENTRY.path);
    mkdirSync(path.dirname(file));
    writeFileSync(file, text);
    recordHandEdit(root, POSITIONS_ENTRY.path);
    return root;
  };

  it.each(["other bytes\n", "", "x".repeat(5000)])(
    "other bytes (case %#): 1 FILE_IMMUTABLE, nothing written",
    async (text) => {
      const root = await placed(text);
      const was = snapshot(root);
      const r = record(root, [POSITIONS]);
      expect(codes(r)).toEqual(["FILE_IMMUTABLE"]);
      expect(r).toMatchObject({
        errors: [{ file: POSITIONS_ENTRY.path }],
        data: {},
      });
      expect(snapshot(root)).toEqual(was);
    },
  );

  it("the same bytes: the entry is added and the file is not in the change set", async () => {
    const root = await placed("the version\n");
    expect(record(root, [POSITIONS]).ok).toBe(true);
    expect(proposals(root)).toEqual([POSITIONS_ENTRY]);
    expect(lastFiles(root)).toEqual([MANIFEST]);
  });
});

describe("refusals write nothing", () => {
  it("a manifest over the limit: 1 VERSION_TOO_LARGE, and the run can still be abandoned", async () => {
    const root = await openBook();
    const maxBytes = readFileSync(path.join(root, MANIFEST)).length + 10;
    const was = snapshot(root);
    const r = record(root, [POSITIONS], ID, {
      limits: { maxBytes, parseWorkBudget: 1e9 },
    });
    expect(codes(r)).toEqual(["VERSION_TOO_LARGE"]);
    expect(snapshot(root)).toEqual(was);
    expect(abandonRun(root, AS_OF, ctx("run abandon"), ID, null).ok).toBe(true);
  });

  it.each(["../x", "1-status", "", "0009-status"])(
    "run %j: RUN_NOT_FOUND, field run, and the build never runs",
    async (run) => {
      const root = await openBook();
      const was = snapshot(root);
      let built = false;
      const r = recordProposal(root, ctx("test dry run"), run, () => {
        built = true;
        return { items: [POSITIONS] };
      });
      expect(r).toMatchObject({
        ok: false,
        errors: [{ code: "RUN_NOT_FOUND", field: "run" }],
        data: { run },
      });
      expect(built).toBe(false);
      expect(snapshot(root)).toEqual(was);
      expect(existsSync(path.join(root, "runs/x"))).toBe(false);
    },
  );

  it("the build's own refusal passes through with its data", async () => {
    const root = await openBook();
    const was = snapshot(root);
    const error = { code: "VALUE_INVALID" as const, message: "no" };
    expect(
      recordProposal(root, ctx("test dry run"), ID, () => ({
        errors: [error],
        data: { errors_total: 1 },
      })),
    ).toEqual({
      ok: false,
      errors: [error],
      data: { errors_total: 1 },
      warnings: [],
    });
    expect(snapshot(root)).toEqual(was);
  });
});

it("proposalEntry names the content hash in every id and path", () => {
  expect(proposalEntry(ID, POSITIONS)).toEqual(POSITIONS_ENTRY);
  expect(proposalEntry(ID, mapping("broker-x"))).toEqual(
    mappingEntry("broker-x"),
  );
});
