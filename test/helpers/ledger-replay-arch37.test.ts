// The replay helper's artifact paths after ADR-0006 (gf-arch37): a strategy-digest
// or profile artifact is reports/<kind>/<as-of>-<NNNN>.md and needs an approval;
// only strategy.md is a root artifact, so a root profile.md is not gated.
import { describe, expect, it } from "vitest";
import type { Approval } from "../../src/core/book/approval.js";
import {
  makeEntry,
  type LedgerEntry,
  type LedgerFile,
} from "../../src/core/book/ledger.js";
import { unapprovedEntries } from "./ledger-replay.js";

const hex = (c: string) => c.repeat(64);

function entries(files: string[], approval?: Approval): LedgerEntry[] {
  const init = makeEntry(undefined, {
    at: "2026-11-29T12:00:00.000Z",
    command: "init",
    profile: "interactive",
    run: null,
    files: [{ op: "write", path: "instruments.yaml", sha256: hex("1") }],
  });
  const written: LedgerFile[] = files.map((p) => ({
    op: "write",
    path: p,
    sha256: hex("a"),
  }));
  return [
    init,
    makeEntry(init, {
      at: "2026-11-29T12:00:00.000Z",
      command: "artifact submit",
      profile: "interactive",
      run: null,
      files: written,
      ...(approval === undefined ? {} : { approval }),
    }),
  ];
}

const approvalFor = (p: string): Approval => ({
  instruction: "yes",
  items: [{ kind: "artifact", id: `${p}@sha256:${hex("a")}` }],
  mode: "chat",
});

describe("ledger replay artifact paths (ADR-0006 gf-arch37)", () => {
  for (const p of [
    "reports/strategy-digest/2026-11-29-0001.md",
    "reports/profile/2026-11-29-0001.md",
  ]) {
    it(`${p} without an approval is reported; with its artifact item it is not`, () => {
      expect(unapprovedEntries(entries([p])).map((e) => e.seq)).toEqual([2]);
      expect(unapprovedEntries(entries([p], approvalFor(p)))).toEqual([]);
    });
  }

  it("strategy.md stays gated", () => {
    expect(
      unapprovedEntries(entries(["strategy.md"])).map((e) => e.seq),
    ).toEqual([2]);
  });

  it("a root profile.md or strategy-digest.md is not gated", () => {
    expect(unapprovedEntries(entries(["profile.md"]))).toEqual([]);
    expect(unapprovedEntries(entries(["strategy-digest.md"]))).toEqual([]);
  });

  it("reports/strategy/ is not an artifact path", () => {
    expect(
      unapprovedEntries(entries(["reports/strategy/2026-11-29-0001.md"])),
    ).toEqual([]);
  });
});
