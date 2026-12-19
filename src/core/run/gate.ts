// The two run checks of a gated write (CAP-051; ADR-0021 decision 5, ADR-0026
// gf-arch13, ADR-0030 decision 12). The guarded writer calls both under the lock.
import type { ApprovalItem } from "../book/approval.js";
import type { Errors } from "../result.js";
import { findOpenRun, listRuns, readOpenRun } from "./manifest.js";

/** The last verdict on each item, keyed by kind and content hash. */
export type ItemVerdicts = ReadonlyMap<string, "PASS" | "FAIL">;

/** A refusal of either check; `data` names the run, and the items of group 6. */
export interface GateRefusal {
  errors: Errors;
  data?: Record<string, unknown>;
}

/**
 * An item's kind and the content hash of its id, the part after the last `@` (the
 * whole id when there is none). A path never counts: an old PASS on a path must not
 * cover new bytes (S25-2), so latestVerdict is not used here.
 */
const itemKey = (item: { kind: string; id: string }) =>
  JSON.stringify([item.kind, item.id.slice(item.id.lastIndexOf("@") + 1)]);

/**
 * Group 2. With a run id, the run must be open, and its item verdicts are returned;
 * the manifest itself is let go before the build (NFR-15). With none, no run may be
 * open, and `verdicts: null` means none is needed. A fault in finding the run
 * refuses the write; it is never read as "no run".
 */
export function checkRunState(
  root: string,
  run: string | null,
): { ok: true; verdicts: ItemVerdicts | null } | ({ ok: false } & GateRefusal) {
  if (run !== null) {
    const read = readOpenRun(root, run, "run");
    if (!read.ok) return read;
    const verdicts = new Map<string, "PASS" | "FAIL">();
    for (const v of read.manifest.verdicts) {
      for (const item of v.items) verdicts.set(itemKey(item), v.verdict);
    }
    return { ok: true, verdicts };
  }
  const runs = listRuns(root);
  if (!runs.ok) return runs;
  const found = findOpenRun(root, runs.names);
  if (!found.ok) return found;
  if (found.open === null) return { ok: true, verdicts: null };
  return {
    ok: false,
    errors: [
      {
        code: "RUN_FLAG_REQUIRED",
        message: "a run is open, so this write needs --run",
        field: "run",
        hint: "pass `--run <id>`, or `capdesk run abandon <id>`",
      },
    ],
    data: { run: found.open.run },
  };
}

/** Group 6: each item's latest verdict in the run is PASS, or one refusal listing all. */
export function checkVerdicts(
  run: string | null,
  verdicts: ItemVerdicts,
  items: readonly ApprovalItem[],
): GateRefusal | undefined {
  const latest = items.map(({ kind, id }) => ({
    kind,
    id,
    verdict: verdicts.get(itemKey({ kind, id })) ?? "none",
  }));
  if (latest.every((i) => i.verdict === "PASS")) return undefined;
  return {
    errors: [
      {
        code: "VERDICT_REQUIRED",
        message:
          "this write needs a PASS verdict in the run on every item it approves",
        hint: "record the change with --dry-run --run <id>, have Compliance review that proposal, then apply the same file",
      },
    ],
    data: { run, items: latest },
  };
}
