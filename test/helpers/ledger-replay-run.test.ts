// CAP-051: the replay helper that lists each gated write in a run with no PASS on
// the same content hash (NFR-03; for CAP-037 and CAP-038). The clean book is real;
// the planted entry cannot come from the writer, so it is made by hand.
import { describe, expect, it } from "vitest";
import { makeEntry, readLedger } from "../../src/core/book/ledger.js";
import { applyChanges } from "../../src/core/book/writer.js";
import { readManifest } from "../../src/core/run/manifest.js";
import { NOW } from "./book.js";
import { add, ctx, hashOf, ID, openBook, verdictOn } from "./cap025.js";
import { ungatedEntries } from "./ledger-replay.js";

describe("ungatedEntries", () => {
  it("lists nothing for a reviewed write in a run, and exactly a planted unreviewed one", async () => {
    const root = await openBook();
    const text = "a: 1\n";
    const item = { kind: "policy", id: hashOf(text) } as const;
    add(root, ID, "verdicts", verdictOn(null, "PASS", [], [item]));
    const written = applyChanges(
      root,
      {
        ...ctx("test gated"),
        run: ID,
        approval: { input: { text: "yes" }, items: () => [item] },
      },
      () => new Map([["notes/a.txt", new TextEncoder().encode(text)]]),
    );
    expect(written.ok).toBe(true);
    const read = readManifest(root, ID);
    if (!read.ok) throw new Error("no manifest");
    const manifests = new Map([[ID, read.manifest]]);
    const entries = readLedger(root);
    expect(ungatedEntries(entries, manifests)).toEqual([]);

    const planted = makeEntry(entries.at(-1), {
      at: NOW,
      command: "test gated",
      profile: "interactive",
      run: ID,
      files: [],
      approval: {
        instruction: "yes",
        items: [item, { kind: "positions", id: item.id }],
        mode: "chat",
      },
    });
    expect(ungatedEntries([...entries, planted], manifests)).toEqual([planted]);
  });
});
