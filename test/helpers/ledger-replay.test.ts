// The ledger-replay helper (CAP-012 T9, criterion 5; ADR-0012 "Checking it").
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

/** Builds a hash-chained ledger from (command, files, approval?) rows. */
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

const init = {
  command: "init",
  files: [
    write(".capdesk/config.yaml", hex("1")),
    write("instruments.yaml", hex("2")),
  ],
};

const approval = (items: Approval["items"]): Approval => ({
  instruction: "yes",
  items,
  mode: "chat",
});

describe("unapprovedEntries (criterion 5)", () => {
  it("two gated writes, one missing its approval: reports exactly that entry", () => {
    const entries = chain([
      init,
      {
        command: "policy set",
        files: [
          write("policy.yaml", hex("a")),
          write("policy/0001-aaaaaaaaaaaaaaaa.yaml", hex("a")),
        ],
        approval: approval([{ kind: "policy", id: `sha256:${hex("a")}` }]),
      },
      {
        command: "positions import",
        files: [write("positions/0001-bbbbbbbbbbbbbbbb.yaml", hex("b"))],
      },
    ]);
    expect(unapprovedEntries(entries).map((e) => e.seq)).toEqual([3]);
  });

  it("both gated writes approved: reports none", () => {
    const entries = chain([
      init,
      {
        command: "policy set",
        files: [write("policy/0001-aaaaaaaaaaaaaaaa.yaml", hex("a"))],
        approval: approval([{ kind: "policy", id: `sha256:${hex("a")}` }]),
      },
      {
        command: "instruments set",
        files: [write("instruments.yaml", hex("c"))],
        approval: approval([{ kind: "instruments", id: `sha256:${hex("c")}` }]),
      },
    ]);
    expect(unapprovedEntries(entries)).toEqual([]);
  });

  it("init's layout entry is exempt, though it writes instruments.yaml", () => {
    expect(unapprovedEntries(chain([init]))).toEqual([]);
  });

  it("an approval whose items do not name the file is reported", () => {
    const entries = chain([
      init,
      {
        command: "policy set",
        files: [
          write("policy.yaml", hex("a")),
          write("policy/0001-aaaaaaaaaaaaaaaa.yaml", hex("a")),
        ],
        approval: approval([{ kind: "policy", id: `sha256:${hex("d")}` }]),
      },
    ]);
    expect(unapprovedEntries(entries).map((e) => e.seq)).toEqual([2]);
  });

  it("a mapping file needs a mapping item named <path>@sha256:<hex> (ADR-0025)", () => {
    const mapping = "imports/mappings/broker.yaml";
    const named = chain([
      init,
      {
        command: "positions import",
        files: [write(mapping, hex("e"))],
        approval: approval([
          { kind: "mapping", id: `${mapping}@sha256:${hex("e")}` },
        ]),
      },
    ]);
    const bare = chain([
      init,
      {
        command: "positions import",
        files: [write(mapping, hex("e"))],
        approval: approval([{ kind: "positions", id: `sha256:${hex("e")}` }]),
      },
    ]);
    expect(unapprovedEntries(named)).toEqual([]);
    expect(unapprovedEntries(bare).map((e) => e.seq)).toEqual([2]);
  });

  it("a strategy-digest artifact needs an artifact item; a status pack needs none", () => {
    const digest = "strategy-digest.md";
    const entries = chain([
      init,
      {
        command: "artifact submit",
        files: [write(digest, hex("f"))],
        approval: approval([
          { kind: "artifact", id: `${digest}@sha256:${hex("f")}` },
        ]),
      },
      {
        command: "artifact submit",
        files: [write("reports/profile/2026-11-29-0001.md", hex("9"))],
      },
      {
        command: "artifact submit",
        files: [write("reports/status-pack/2026-11-29-0001.md", hex("8"))],
      },
    ]);
    expect(unapprovedEntries(entries).map((e) => e.seq)).toEqual([3]);
  });

  it("files outside the gated set need no approval", () => {
    const entries = chain([
      init,
      {
        command: "prices set",
        files: [write("prices/2026-11-29.yaml", hex("7"))],
      },
    ]);
    expect(unapprovedEntries(entries)).toEqual([]);
  });
});
