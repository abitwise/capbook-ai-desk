// QE break tests for the ledger-replay helper (CAP-012 T9, criterion 5; ADR-0012
// "Checking it"), subtask cap-012-qe. Entries are built with the real makeEntry,
// and the end-to-end case replays a ledger written through run().
import { describe, expect, it } from "vitest";
import type { Approval } from "../../src/core/book/approval.js";
import {
  makeEntry,
  type LedgerEntry,
  type LedgerFile,
} from "../../src/core/book/ledger.js";
import { DEFAULT_COMMANDS } from "../../src/cli/commands.js";
import { run } from "../../src/cli/main.js";
import { gatedCommand } from "./approval-commands.js";
import { HOST, ledger, makeBook, NOW } from "./book.js";
import { unapprovedEntries } from "./ledger-replay.js";

const hex = (c: string) => c.repeat(64);
const write = (p: string, sha: string): LedgerFile => ({
  op: "write",
  path: p,
  sha256: sha,
});

function chain(
  rows: { command: string; files: LedgerFile[]; approval?: Approval }[],
): LedgerEntry[] {
  const out: LedgerEntry[] = [];
  for (const row of rows) {
    out.push(
      makeEntry(out.at(-1), {
        at: "2026-11-29T12:00:00.000Z",
        command: row.command,
        profile: "interactive",
        run: null,
        files: row.files,
        ...(row.approval === undefined ? {} : { approval: row.approval }),
      }),
    );
  }
  return out;
}

const approval = (items: Approval["items"]): Approval => ({
  instruction: "yes",
  items,
  mode: "chat",
});

describe("QE: unapprovedEntries edges", () => {
  it("the init exemption is for init at seq 1 only: another command at seq 1, or init later, is checked", () => {
    const first = chain([
      { command: "ledger adopt", files: [write("policy.yaml", hex("a"))] },
    ]);
    expect(unapprovedEntries(first).map((e) => e.seq)).toEqual([1]);
    const later = chain([
      { command: "init", files: [write(".capdesk/config.yaml", hex("1"))] },
      { command: "init", files: [write("instruments.yaml", hex("2"))] },
    ]);
    expect(unapprovedEntries(later).map((e) => e.seq)).toEqual([2]);
  });

  it("an entry writing two gated files whose approval names only one is reported", () => {
    const entries = chain([
      { command: "init", files: [] },
      {
        command: "test gated",
        files: [
          write("policy.yaml", hex("a")),
          write("instruments.yaml", hex("b")),
        ],
        approval: approval([{ kind: "policy", id: `sha256:${hex("a")}` }]),
      },
    ]);
    expect(unapprovedEntries(entries).map((e) => e.seq)).toEqual([2]);
  });

  it("an approval naming the right file of an earlier version (other sha) is reported", () => {
    const entries = chain([
      { command: "init", files: [] },
      {
        command: "policy set",
        files: [write("policy/v2.yaml", hex("c"))],
        approval: approval([{ kind: "policy", id: `sha256:${hex("b")}` }]),
      },
    ]);
    expect(unapprovedEntries(entries).map((e) => e.seq)).toEqual([2]);
  });

  it("an artifact named by a bare sha256 id, without its path, is reported", () => {
    const entries = chain([
      { command: "init", files: [] },
      {
        command: "artifact submit",
        files: [write("strategy.md", hex("d"))],
        approval: approval([{ kind: "artifact", id: `sha256:${hex("d")}` }]),
      },
    ]);
    expect(unapprovedEntries(entries).map((e) => e.seq)).toEqual([2]);
  });

  it("near-miss paths need no approval: policyx/, positions.yaml, a nested instruments.yaml", () => {
    const entries = chain([
      { command: "init", files: [] },
      {
        command: "other",
        files: [
          write("policyx/a.yaml", hex("e")),
          write("positions.yaml", hex("f")),
          write("reports/status/instruments.yaml", hex("1")),
        ],
      },
    ]);
    expect(unapprovedEntries(entries)).toEqual([]);
  });

  it("a ledger written through run() by two gated applies replays clean", async () => {
    const root = makeBook();
    for (const words of ["one", "two"]) {
      const r = await run(
        ["test", "gated", "--approval", words, "--book", root, "--json"],
        { now: new Date(NOW), env: {}, cwd: "/", host: HOST, pid: process.pid },
        [...DEFAULT_COMMANDS, gatedCommand],
      );
      expect(r.code).toBe(0);
    }
    const entries = ledger(root) as unknown as LedgerEntry[];
    expect(entries).toHaveLength(3);
    expect(unapprovedEntries(entries)).toEqual([]);
    // Dropping the approval from the last entry is caught.
    const last = entries[2];
    expect(last).toBeDefined();
    if (last === undefined) return;
    const { approval: _gone, ...stripped } = last;
    expect(_gone).toBeDefined();
    expect(
      unapprovedEntries([...entries.slice(0, 2), stripped]).map((e) => e.seq),
    ).toEqual([3]);
  });
});
