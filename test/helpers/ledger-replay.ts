// Ledger replay (CAP-012 T9, ADR-0012 "Checking it"): every entry that writes a
// file needing the owner's approval must carry an `approval` whose items name that
// file. A test assertion and a Compliance input, not a doctor check (M0). CAP-037
// runs it after a scripted setup.
import type { LedgerEntry, LedgerFile } from "../../src/core/book/ledger.js";
import type { Manifest } from "../../src/core/run/manifest.js";

// ADR-0006 (gf-arch37): only `strategy` is a root file; a strategy-digest or
// profile artifact is stored as reports/<kind>/<as-of>-<NNNN>.md.
const ARTIFACT = /^(strategy\.md|reports\/(strategy-digest|profile)\/[^/]+)$/;
const MAPPING = /^imports\/mappings\/[^/]+\.yaml$/;

/**
 * The item that names this file, kind and id (ADR-0012 items table, ADR-0006
 * gf-arch37), or undefined when it needs no approval.
 */
function nameFor(file: LedgerFile): { kind: string; id: string } | undefined {
  const { path: p, sha256 } = file;
  if (file.op !== "write" || sha256 === null) return undefined;
  if (ARTIFACT.test(p))
    return { kind: "artifact", id: `${p}@sha256:${sha256}` };
  if (MAPPING.test(p)) return { kind: "mapping", id: `${p}@sha256:${sha256}` };
  const id = `sha256:${sha256}`;
  if (p.startsWith("policy/") || p === "policy.yaml") {
    return { kind: "policy", id }; // gf-arch22
  }
  if (p.startsWith("positions/")) return { kind: "positions", id };
  if (p === "instruments.yaml") return { kind: "instruments", id };
  return undefined;
}

/**
 * The entries whose approval is missing, does not name a gated file they write
 * with its kind, or holds one item twice (CAP-010 criterion 22, Security/NFR G1).
 */
export function unapprovedEntries(
  entries: readonly LedgerEntry[],
): LedgerEntry[] {
  return entries.filter((entry) => {
    // init's layout entry holds no owner content (ADR-0012).
    if (entry.seq === 1 && entry.command === "init") return false;
    // G1: one [kind, id] item twice flags the entry, whatever its command.
    const items = (entry.approval?.items ?? []).map((i) =>
      JSON.stringify([i.kind, i.id]),
    );
    if (new Set(items).size !== items.length) return true;
    // G1 (CAP-009, ADR-0011 gf-arch52): a `ledger adopt` entry needs an adopt
    // item `<path>@sha256:<hex>` for every path it writes, whatever the path's
    // class; an item of another kind does not count, and a delete is never adopted.
    if (entry.command === "ledger adopt") {
      const adopted = new Set(
        (entry.approval?.items ?? [])
          .filter((i) => i.kind === "adopt")
          .map((i) => i.id),
      );
      return entry.files.some(
        (file) =>
          file.op !== "write" ||
          file.sha256 === null ||
          !adopted.has(`${file.path}@sha256:${file.sha256}`),
      );
    }
    return entry.files.some((file) => {
      const name = nameFor(file);
      return (
        name !== undefined &&
        !items.includes(JSON.stringify([name.kind, name.id]))
      );
    });
  });
}

const hashOfId = (id: string) => id.slice(id.lastIndexOf("@") + 1);

/**
 * The entries with an approval and a run id that name an item with no PASS on its
 * kind and content hash in that run's manifest (CAP-051, NFR-03). `ledger adopt`
 * records `run: null`, so it is never listed. `manifests` is keyed by run id; a run
 * with no manifest covers nothing. The order is not checked: a PASS that a FAIL
 * revoked before the write still counts (the writer's tests cover that).
 */
export function ungatedEntries(
  entries: readonly LedgerEntry[],
  manifests: ReadonlyMap<string, Pick<Manifest, "verdicts">>,
): LedgerEntry[] {
  return entries.filter((entry) => {
    if (entry.approval === undefined || entry.run === null) return false;
    const passed = (manifests.get(entry.run)?.verdicts ?? [])
      .filter((v) => v.verdict === "PASS")
      .flatMap((v) => v.items);
    return entry.approval.items.some(
      (item) =>
        !passed.some(
          (p) => p.kind === item.kind && hashOfId(p.id) === hashOfId(item.id),
        ),
    );
  });
}
