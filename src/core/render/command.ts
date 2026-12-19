// `render <kind> [--as-of <d>]` in the core (CAP-030; ADR-0003, ADR-0010,
// ADR-0033 decision 1, ADR-0034 decision 2). A pure read: no run, no lock, no
// write. The six valuation kinds, `stale` and `inbox` read through `compute`'s one
// read path and show its figures (ADR-0017 decisions 12 to 14, ADR-0036 decision
// 2); `unknowns` and `inbox` read `unknowns.yaml` through the shared reader
// (ADR-0009 gf-arch76); `changes` is changes.ts (CAP-046). A refusal passes through
// unchanged, so `data` is `{}` or only what the failing read returns.
import { readUnknowns } from "../book/unknowns.js";
import type { WarningCode } from "../codes.js";
import { computeRead } from "../compute/command.js";
import { sha256Canonical } from "../model/hash.js";
import { fail, succeed, type CliResult, type Problem } from "../result.js";
import {
  blockOf,
  bodyOf,
  inboxBody,
  kindWarnings,
  staleBody,
  unknownsBody,
  type BlockKind,
} from "./blocks.js";
import { renderChanges } from "./changes.js";

/** The envelope's command name for a kind (ADR-0034 decision 2). */
export const renderCommandName = (kind: BlockKind) => `render ${kind}`;

/**
 * What `inbox` and the Desk Lead's pack keep of `compute`'s read: the figures are
 * unreachable on return (NFR-15).
 */
export function unvaluedRead(root: string, asOf: string) {
  const r = computeRead(root, asOf, false);
  if (!r.ok) return r;
  const { inputs, unvalued } = r.data;
  return {
    ok: true as const,
    inputs,
    unvalued: unvalued.positions.length + unvalued.cash.length,
    warnings: r.warnings,
  };
}

/**
 * `render <kind>`: data `{kind, refs, body, block}` on every exit 0 (ADR-0033
 * decision 1). `since` is `render changes --since`, for that kind only.
 */
export function render(
  root: string,
  asOf: string,
  kind: BlockKind,
  since?: string,
): CliResult {
  const command = renderCommandName(kind);
  const done = (
    refs: Record<string, string>,
    text: string,
    warnings: readonly Problem<WarningCode>[] = [],
  ) => {
    const { block, body } = blockOf(kind, asOf, refs, text);
    return succeed(
      command,
      asOf,
      { kind, refs, body, block },
      kindWarnings(kind, warnings),
    );
  };
  if (kind === "unknowns") {
    const read = readUnknowns(root);
    if (!read.ok) return fail(command, asOf, read.errors);
    const refs = { unknowns: sha256Canonical(read.unknowns) };
    return done(refs, unknownsBody(read.unknowns));
  }
  if (kind === "changes") {
    const r = renderChanges(root, since);
    return r.ok
      ? done(r.refs, r.body)
      : fail(command, asOf, r.errors, r.data ?? {});
  }
  if (kind === "inbox") {
    const r = unvaluedRead(root, asOf);
    if (!r.ok) return fail(command, asOf, r.errors, r.data);
    const read = readUnknowns(root);
    if (!read.ok) return fail(command, asOf, read.errors);
    const refs = { ...r.inputs, unknowns: sha256Canonical(read.unknowns) };
    return done(refs, inboxBody(read.unknowns.length, r.unvalued), r.warnings);
  }
  if (kind === "stale") {
    const r = computeRead(root, asOf, false);
    if (!r.ok) return fail(command, asOf, r.errors, r.data);
    return done({ ...r.data.inputs }, staleBody(r.data), r.warnings);
  }
  const r = computeRead(root, asOf, true);
  if (!r.ok) return fail(command, asOf, r.errors, r.data);
  const refs = { instruments: r.instrumentsRef as string, ...r.data.inputs };
  return done(refs, bodyOf(kind, r.data), r.warnings);
}
