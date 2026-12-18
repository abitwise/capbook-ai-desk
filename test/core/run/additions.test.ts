// CAP-024 T3: the library additions (criterion 6; ADR-0006, ADR-0021, ADR-0030
// decision 9). Each addition appends one entry with exactly the ADR-0006 keys,
// writes one ledger entry carrying the run id, and the manifest reads back.
import { describe, expect, it } from "vitest";
import { addToRun } from "../../../src/core/run/commands.js";
import { readManifest } from "../../../src/core/run/manifest.js";
import { HOST, ledger, makeBook, NOW } from "../../helpers/book.js";
import { AS_OF } from "../../helpers/compute-book.js";
import { start } from "../../helpers/run-book.js";

const ctx = {
  command: "test add",
  profile: "interactive" as const,
  now: NOW,
  pid: process.pid,
  host: HOST,
};

describe("addToRun (criterion 6)", () => {
  it("each of the 4 fields gets one entry with exactly its keys, 1 ledger entry each, and re-reads", async () => {
    const root = makeBook();
    await start(root);
    const id = "0001-status";
    const role = { role: "analyst", pack: "p1", pack_bytes: 10, omitted: [] };
    const artifact = {
      path: "reports/status-pack/x.md",
      kind: "status-pack",
      role: "analyst",
      supersedes: null,
      hash: `sha256:${"a".repeat(64)}`,
    };
    const proposal = { kind: "policy", id: "abc", path: "runs/x/proposals/p" };
    const mapping = {
      kind: "mapping",
      id: "def",
      path: "runs/x/proposals/m",
      source: "generic",
    };
    const verdict = {
      gate: "setup-1",
      artifact: null,
      items: [{ kind: "policy", id: "abc" }],
      verdict: "PASS" as const,
      reasons: ["fits"],
      record: "reports/compliance-verdict/v.md",
    };
    const adds = [
      ["roles", role],
      ["artifacts", artifact],
      ["proposals", proposal],
      ["proposals", mapping],
      ["verdicts", verdict],
    ] as const;
    for (const [field, entry] of adds) {
      const before = ledger(root).length;
      const r = addToRun(root, AS_OF, ctx, id, field, entry as never);
      expect(r.ok).toBe(true);
      const after = ledger(root);
      expect(after.length).toBe(before + 1);
      expect(after.at(-1)).toMatchObject({
        command: "test add",
        run: id,
        files: [{ op: "write", path: `runs/${id}/manifest.yaml` }],
      });
    }
    const read = readManifest(root, id);
    if (!read.ok) throw new Error("read");
    const m = read.manifest;
    expect(m.roles).toEqual([role]);
    expect(m.artifacts).toEqual([artifact]);
    expect(m.proposals).toEqual([proposal, mapping]);
    expect(m.verdicts).toEqual([verdict]);
    expect(Object.keys(m.verdicts[0] ?? {})).toEqual([
      "gate",
      "artifact",
      "items",
      "verdict",
      "reasons",
      "record",
    ]);
    expect(Object.keys(m.proposals[0] ?? {})).toEqual(["kind", "id", "path"]);
  });

  it("an unknown run: RUN_NOT_FOUND with data.run, nothing written", () => {
    const root = makeBook();
    const before = ledger(root).length;
    const r = addToRun(root, AS_OF, ctx, "0009-status", "roles", {
      role: "a",
      pack: "p",
      pack_bytes: 0,
      omitted: [],
    });
    expect(r.errors.map((e) => e.code)).toEqual(["RUN_NOT_FOUND"]);
    expect(r.data).toEqual({ run: "0009-status" });
    expect(ledger(root).length).toBe(before);
  });
});
