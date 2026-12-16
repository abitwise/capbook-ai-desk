// CAP-026 criterion 4(e), second half (ADR-0032 decision 4b): a stored pack is in
// the writer's immutable set, exactly as a proposal is (NFR-10).
import { describe, expect, it } from "vitest";
import { applyChanges, type ChangeSet } from "../../../src/core/book/writer.js";
import { HOST, ledger, makeBook, NOW, snapshot } from "../../helpers/book.js";

const put = (root: string, changes: ChangeSet) =>
  applyChanges(
    root,
    {
      command: "test write",
      profile: "interactive",
      run: null,
      now: NOW,
      pid: process.pid,
      host: HOST,
    },
    () => changes,
  );
const text = (s: string) => new TextEncoder().encode(s);

describe.each([
  "runs/0001-status/packs/r-0123456789abcdef.md",
  "runs/0001-status/proposals/0123456789abcdef.yaml",
])("%s", (file) => {
  it("refuses other bytes and a delete with 1 FILE_IMMUTABLE, book unchanged; the same bytes pass", () => {
    const root = makeBook();
    expect(put(root, new Map([[file, text("one\n")]])).ok).toBe(true);
    const was = snapshot(root);
    for (const bytes of [text("two\n"), null]) {
      const r = put(root, new Map([[file, bytes]]));
      expect(r.ok ? [] : r.errors.map((e) => [e.code, e.file])).toEqual([
        ["FILE_IMMUTABLE", file],
      ]);
      expect(snapshot(root)).toEqual(was);
    }
    const n = ledger(root).length;
    expect(put(root, new Map([[file, text("one\n")]])).ok).toBe(true);
    expect(ledger(root)).toHaveLength(n + 1);
  });
});
