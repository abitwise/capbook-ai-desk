// `render <kind> [--as-of <d>]` in the core (CAP-030; ADR-0003, ADR-0010,
// ADR-0033 decision 1, ADR-0034 decision 2). A pure read: no run, no lock, no
// write. The six valuation kinds read through `compute`'s one read path and show
// its figures (ADR-0017 decisions 12 to 14); `unknowns` reads `unknowns.yaml`
// through the shared reader (ADR-0009 gf-arch76). A refusal passes through
// unchanged, so `data` is `{}` or only what the failing read returns.
import { readUnknowns } from "../book/unknowns.js";
import { computeRead } from "../compute/command.js";
import { sha256Canonical } from "../model/hash.js";
import { fail, succeed, type CliResult } from "../result.js";
import {
  blockOf,
  bodyOf,
  kindWarnings,
  unknownsBody,
  type BlockKind,
} from "./blocks.js";

/** The envelope's command name for a kind (ADR-0034 decision 2). */
export const renderCommandName = (kind: BlockKind) => `render ${kind}`;

/** `render <kind>`: data `{kind, refs, body, block}` on every exit 0 (ADR-0033 decision 1). */
export function render(root: string, asOf: string, kind: BlockKind): CliResult {
  const command = renderCommandName(kind);
  if (kind === "unknowns") {
    const read = readUnknowns(root);
    if (!read.ok) return fail(command, asOf, read.errors);
    const refs = { unknowns: sha256Canonical(read.unknowns) };
    const { block, body } = blockOf(
      kind,
      asOf,
      refs,
      unknownsBody(read.unknowns),
    );
    return succeed(command, asOf, { kind, refs, body, block });
  }
  const r = computeRead(root, asOf, true);
  if (!r.ok) return fail(command, asOf, r.errors, r.data);
  const refs = {
    instruments: r.instrumentsRef as string,
    policy: r.data.inputs.policy,
    positions: r.data.inputs.positions,
    prices: r.data.inputs.prices,
  };
  const { block, body } = blockOf(kind, asOf, refs, bodyOf(kind, r.data));
  return succeed(
    command,
    asOf,
    { kind, refs, body, block },
    kindWarnings(kind, r.warnings),
  );
}
