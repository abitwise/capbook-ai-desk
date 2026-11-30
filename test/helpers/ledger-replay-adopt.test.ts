// The ledger-replay helper's adopt branch (CAP-009 C3-T10, G1; ADR-0011
// gf-arch52, ADR-0012): a `ledger adopt` entry needs an adopt item
// `<path>@sha256:<hex>` for every path it writes.
import { describe, expect, it } from "vitest";
import type { Approval } from "../../src/core/book/approval.js";
import {
  makeEntry,
  type LedgerEntry,
  type LedgerFile,
} from "../../src/core/book/ledger.js";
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
        at: "2026-11-30T12:00:00.000Z",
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

const init = {
  command: "init",
  files: [
    write(".capdesk/config.yaml", hex("1")),
    write("strategy.md", hex("2")),
  ],
};

const approval = (items: Approval["items"]): Approval => ({
  instruction: "yes",
  items,
  mode: "chat",
});

const adopt = (files: LedgerFile[], items?: Approval["items"]) => ({
  command: "ledger adopt",
  files,
  ...(items === undefined ? {} : { approval: approval(items) }),
});

describe("unapprovedEntries on ledger adopt entries (G1)", () => {
  it("strategy.md adopted with its adopt item: 0; without it: exactly that entry", () => {
    const ok = chain([
      init,
      adopt(
        [write("strategy.md", hex("a"))],
        [{ kind: "adopt", id: `strategy.md@sha256:${hex("a")}` }],
      ),
    ]);
    expect(unapprovedEntries(ok)).toEqual([]);
    const bad = chain([init, adopt([write("strategy.md", hex("a"))], [])]);
    expect(unapprovedEntries(bad)).toEqual([bad[1]]);
    const none = chain([init, adopt([write("strategy.md", hex("a"))])]);
    expect(unapprovedEntries(none)).toEqual([none[1]]);
  });

  it("the config adopted with its adopt item: 0; without it: exactly that entry", () => {
    const file = write(".capdesk/config.yaml", hex("b"));
    const ok = chain([
      init,
      adopt(
        [file],
        [{ kind: "adopt", id: `.capdesk/config.yaml@sha256:${hex("b")}` }],
      ),
    ]);
    expect(unapprovedEntries(ok)).toEqual([]);
    const bad = chain([init, adopt([file], [])]);
    expect(unapprovedEntries(bad)).toEqual([bad[1]]);
  });

  it("an artifact-kind item with the right id on an adopt entry is flagged", () => {
    const entries = chain([
      init,
      adopt(
        [write("strategy.md", hex("a"))],
        [{ kind: "artifact", id: `strategy.md@sha256:${hex("a")}` }],
      ),
    ]);
    expect(unapprovedEntries(entries)).toEqual([entries[1]]);
  });

  it("two paths need two items: one named, one not, is flagged", () => {
    const entries = chain([
      init,
      adopt(
        [
          write("strategy.md", hex("a")),
          write(".capdesk/config.yaml", hex("b")),
        ],
        [{ kind: "adopt", id: `strategy.md@sha256:${hex("a")}` }],
      ),
    ]);
    expect(unapprovedEntries(entries)).toEqual([entries[1]]);
  });

  it("an item naming other bytes, or a delete, is flagged", () => {
    const stale = chain([
      init,
      adopt(
        [write("strategy.md", hex("a"))],
        [{ kind: "adopt", id: `strategy.md@sha256:${hex("c")}` }],
      ),
    ]);
    expect(unapprovedEntries(stale)).toEqual([stale[1]]);
    const deleted = chain([
      init,
      adopt(
        [{ op: "delete", path: "strategy.md", sha256: null }],
        [{ kind: "adopt", id: "strategy.md@sha256:null" }],
      ),
    ]);
    expect(unapprovedEntries(deleted)).toEqual([deleted[1]]);
  });
});
