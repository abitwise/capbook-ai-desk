// Proposals (CAP-050; ADR-0021 decision 2, ADR-0025, ADR-0026 gf-arch22 item 4): a
// gated command's dry run with `--run <id>` records the exact bytes its apply would
// store as `runs/<id>/proposals/<kind>-<id16>.yaml`, in one ledger entry with the
// manifest's `proposals[]`. No head moves, and nothing reads a proposal as book state.
import { readBookFile } from "../book/read.js";
import {
  applyChangesOrUnchanged,
  NO_CHANGE,
  type ChangeSet,
} from "../book/writer.js";
import type { WarningCode } from "../codes.js";
import { sha256 } from "../model/hash.js";
import type { Errors, Problem } from "../result.js";
import { checkedWrite, type RunContext, type RunOptions } from "./commands.js";
import {
  MANIFEST_RESERVE,
  readOpenRun,
  type ProposalEntry,
} from "./manifest.js";

/** The bytes one gated write would store, with the ADR-0012 item kind. */
export type ProposalItem =
  | { kind: "policy" | "instruments" | "positions"; bytes: Uint8Array }
  /** `source` is the import's ADR-0014 source: the bytes do not name it (ADR-0025). */
  | { kind: "mapping"; bytes: Uint8Array; source: string };

/**
 * The one place that builds an entry's id and path. `run` has passed RUN_ID. The
 * path takes the first 16 hex digits of the content hash, for every kind.
 */
export function proposalEntry(run: string, item: ProposalItem): ProposalEntry {
  const { kind } = item;
  const hash = sha256(item.bytes);
  const path = `runs/${run}/proposals/${kind}-${hash.slice(7, 23)}.yaml`;
  return kind === "mapping"
    ? {
        kind,
        id: `imports/mappings/${item.source}.yaml@${hash}`,
        path,
        source: item.source,
      }
    : { kind, id: hash, path };
}

type Refusal = { errors: Errors; data: Record<string, unknown> };

export type Recorded =
  | {
      ok: true;
      /** One entry per built item, recorded now or earlier; none when it built none. */
      proposals: ProposalEntry[];
      warnings: Problem<WarningCode>[];
    }
  | ({ ok: false; warnings: Problem<WarningCode>[] } & Refusal);

/**
 * Records what `build` gives in the open run `run`: one change set, one ledger
 * entry, the reserve tier. Under the lock: the open-run check (group 2; addToRun
 * has none), the build (group 5), then the manifest write check. An item the run
 * already holds is left out; with none left nothing is written. A file already at
 * a new entry's path is left out when it holds those bytes; other bytes go to the
 * writer, which refuses them (FILE_IMMUTABLE). The writer's NO_CHANGE is dropped:
 * a repeat gives none, and a command equal to its head adds its own.
 */
export function recordProposal(
  root: string,
  ctx: RunContext,
  run: string,
  build: () => { items: ProposalItem[] } | Refusal,
  opts: RunOptions = {},
): Recorded {
  let proposals: ProposalEntry[] = [];
  let data: Record<string, unknown> = {};
  const result = applyChangesOrUnchanged(root, { ...ctx, run }, () => {
    const read = readOpenRun(root, run, "run");
    if (!read.ok) {
      data = read.data ?? {};
      return { errors: read.errors };
    }
    const built = build();
    if ("errors" in built) {
      data = built.data;
      return { errors: built.errors };
    }
    const m = read.manifest;
    const all = built.items.map((item) => ({
      entry: proposalEntry(run, item),
      bytes: item.bytes,
    }));
    proposals = all.map((a) => a.entry);
    const added = all.filter(
      ({ entry }) =>
        !m.proposals.some((p) => p.kind === entry.kind && p.id === entry.id),
    );
    if (added.length === 0) return { unchanged: NO_CHANGE };
    const changes = checkedWrite(
      { ...m, proposals: [...m.proposals, ...added.map((a) => a.entry)] },
      opts.limits ?? MANIFEST_RESERVE,
    );
    if (!(changes instanceof Map)) return changes;
    for (const { entry, bytes } of added) {
      const there = readBookFile(root, entry.path, bytes.length);
      // Every id ends with the content hash.
      if (!there.ok || !entry.id.endsWith(there.sha256)) {
        changes.set(entry.path, bytes);
      }
    }
    return changes;
  });
  if (!result.ok) {
    return {
      ok: false,
      errors: result.errors,
      data,
      warnings: result.warnings,
    };
  }
  const warnings = result.warnings.filter((w) => w.code !== NO_CHANGE.code);
  return { ok: true, proposals, warnings };
}

/** The bytes a built change set writes at `file`, as a proposal records them. */
export function builtBytes(changes: ChangeSet, file: string): Uint8Array {
  const bytes = changes.get(file);
  if (!bytes) throw new TypeError("builtBytes: the change set lacks the file");
  return bytes;
}

/** A command's built plan (group 5): refused, equal to the head, or a change set. */
type Plan = { kind: "unchanged" | "write" } | ({ kind: "refused" } & Refusal);
type Passed<P> = Exclude<P, { kind: "refused" }>;

/**
 * The dry run of a gated command. With no `run`: the plan alone, with no lock and
 * no write, and no `proposal` key. With `run`: a write that records `items(plan)`;
 * `data.proposal` is the first item's entry, or null when there is none (the plan
 * equals the head). `warnings` are the writer's, to go before the command's own.
 */
export function dryRun<P extends Plan>(
  root: string,
  ctx: RunContext,
  run: string | undefined,
  plan: () => P,
  items: (plan: Passed<P>) => ProposalItem[],
):
  | {
      ok: true;
      plan: Passed<P>;
      warnings: Problem<WarningCode>[];
      data: { proposal?: ProposalEntry | null };
    }
  | Extract<Recorded, { ok: false }> {
  if (run === undefined) {
    const p = plan();
    return p.kind === "refused"
      ? { ok: false, errors: p.errors, data: p.data, warnings: [] }
      : { ok: true, plan: p as Passed<P>, warnings: [], data: {} };
  }
  let last: Passed<P> | undefined;
  const r = recordProposal(root, ctx, run, () => {
    const p = plan();
    if (p.kind === "refused") return { errors: p.errors, data: p.data };
    last = p as Passed<P>;
    return { items: items(last) };
  });
  if (!r.ok) return r;
  if (last === undefined) {
    throw new TypeError("dryRun: the writer succeeded without a plan");
  }
  return {
    ok: true,
    plan: last,
    warnings: r.warnings,
    data: { proposal: r.proposals[0] ?? null },
  };
}
