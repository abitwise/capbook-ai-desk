// Ledger replay (CAP-012 T9, ADR-0012 "Checking it"): every entry that writes a
// file needing the owner's approval must carry an `approval` whose items name that
// file. A test assertion and a Compliance input, not a doctor check (M0). CAP-037
// runs it after a scripted setup.
import type { LedgerEntry, LedgerFile } from "../../src/core/book/ledger.js";

// UNKNOWN - verify (Architect gf-arch37): ADR-0006 lines 36-37 store
// strategy-digest.md and profile.md at the book root, line 162 stores the
// non-strategy kinds under reports/<kind>/. Both readings are matched here.
const ARTIFACT =
  /^(strategy\.md|strategy-digest\.md|profile\.md|reports\/(strategy|strategy-digest|profile)\/[^/]+)$/;
const MAPPING = /^imports\/mappings\/[^/]+\.yaml$/;

/** The item id that names this file, or undefined when it needs no approval. */
function nameFor(file: LedgerFile): string | undefined {
  const { path: p, sha256 } = file;
  if (file.op !== "write" || sha256 === null) return undefined;
  if (ARTIFACT.test(p) || MAPPING.test(p)) return `${p}@sha256:${sha256}`;
  if (
    p.startsWith("policy/") ||
    p.startsWith("positions/") ||
    p === "policy.yaml" || // gf-arch22
    p === "instruments.yaml"
  ) {
    return `sha256:${sha256}`;
  }
  return undefined;
}

/** The entries whose approval is missing or does not name a gated file they write. */
export function unapprovedEntries(
  entries: readonly LedgerEntry[],
): LedgerEntry[] {
  return entries.filter((entry) => {
    // init's layout entry holds no owner content (ADR-0012).
    if (entry.seq === 1 && entry.command === "init") return false;
    const named = new Set((entry.approval?.items ?? []).map((i) => i.id));
    return entry.files.some((file) => {
      const name = nameFor(file);
      return name !== undefined && !named.has(name);
    });
  });
}
