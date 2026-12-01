// CAP-010 criterion 22 (Security/NFR G1): the replay helper checks the item kind
// ADR-0012 fixes for each gated path (artifact paths per ADR-0006 gf-arch37) and
// flags an approval that holds the same item twice. Synthetic entries only.
import { describe, expect, it } from "vitest";
import type {
  ApprovalItem,
  ApprovalItemKind,
} from "../../src/core/book/approval.js";
import { makeEntry, type LedgerEntry } from "../../src/core/book/ledger.js";
import { unapprovedEntries } from "./ledger-replay.js";

const SHA = "a".repeat(64);
const AT = "2026-11-29T12:00:00.000Z";

/** init, then one entry writing `p` with the given approval items. */
function entries(p: string, items: ApprovalItem[]): LedgerEntry[] {
  const init = makeEntry(undefined, {
    at: AT,
    command: "init",
    profile: "interactive",
    run: null,
    files: [{ op: "write", path: "instruments.yaml", sha256: SHA }],
  });
  return [
    init,
    makeEntry(init, {
      at: AT,
      command: "gated",
      profile: "interactive",
      run: null,
      files: [{ op: "write", path: p, sha256: SHA }],
      approval: { instruction: "yes", items, mode: "chat" },
    }),
  ];
}

const bare = `sha256:${SHA}`;
const named = (p: string) => `${p}@${bare}`;

// [path, the ADR-0012 kind, the correct id]
const GATED: [string, ApprovalItemKind, string][] = [
  ["policy.yaml", "policy", bare],
  ["policy/0001-aaaaaaaaaaaaaaaa.yaml", "policy", bare],
  ["positions/0001-aaaaaaaaaaaaaaaa.yaml", "positions", bare],
  ["instruments.yaml", "instruments", bare],
  [
    "imports/mappings/broker.yaml",
    "mapping",
    named("imports/mappings/broker.yaml"),
  ],
  ["strategy.md", "artifact", named("strategy.md")],
  [
    "reports/strategy-digest/2026-11-29-0001.md",
    "artifact",
    named("reports/strategy-digest/2026-11-29-0001.md"),
  ],
  [
    "reports/profile/2026-11-29-0001.md",
    "artifact",
    named("reports/profile/2026-11-29-0001.md"),
  ],
];

describe("criterion 22: the item kind and duplicate checks (G1)", () => {
  it.each<[string, ApprovalItemKind]>([
    ["policy.yaml", "adopt"], // Security probe P3
    ["policy/0001-aaaaaaaaaaaaaaaa.yaml", "adopt"],
    ["positions/0001-aaaaaaaaaaaaaaaa.yaml", "policy"],
    ["instruments.yaml", "policy"],
    ["strategy.md", "policy"],
    ["reports/profile/2026-11-29-0001.md", "policy"],
    ["imports/mappings/broker.yaml", "artifact"],
  ])(
    "%s with the correct id but kind %s returns exactly that entry",
    (p, kind) => {
      const id = GATED.find(([q]) => q === p)?.[2] ?? "";
      const list = entries(p, [{ kind, id }]);
      expect(unapprovedEntries(list)).toEqual([list[1]]);
    },
  );

  it("policy.yaml carrying {kind: policy, id} twice returns exactly that entry", () => {
    const item: ApprovalItem = { kind: "policy", id: bare };
    const list = entries("policy.yaml", [item, { ...item }]);
    expect(unapprovedEntries(list)).toEqual([list[1]]);
  });

  it.each(GATED)(
    "%s with kind %s and no duplicate returns 0 entries",
    (p, kind, id) => {
      expect(unapprovedEntries(entries(p, [{ kind, id }]))).toEqual([]);
    },
  );
});
