// `compute [--as-of <d>]` in the core (CAP-022; ADR-0017 decisions 9 and 11 to 14,
// ADR-0026). A read: no lock, no write. The read order is fixed and the first
// fault is the only error (ADR-0017 decision 14): `.capdesk/state.yaml`, the
// policy version, the positions version, `instruments.yaml`, the `prices/`
// listing, then the prices files by date. Memory (NFR-15): each document is
// parsed, reduced to what the figures need and dropped before the next read.
import type { ErrorCode, WarningCode } from "../codes.js";
import { readHeads } from "../book/versions.js";
import { readHeldInstruments } from "../instruments/master.js";
import { fail, succeed, type CliResult, type Problem } from "../result.js";
import type { Exposures } from "./concentration.js";
import { computeFigures, type ComputeData } from "./figures.js";
import { loadPolicy, loadPositions, readPriceInputs } from "./inputs.js";

export const COMPUTE_COMMAND = "compute";

type Errors = [Problem<ErrorCode>, ...Problem<ErrorCode>[]];

/** What `compute` reads and computes, before its envelope (CAP-030: `render` shares it). */
export type ComputeRead =
  | {
      ok: true;
      data: ComputeData;
      warnings: Problem<WarningCode>[];
      /** The `instruments=` ref (ADR-0010), only when asked for; else null. */
      instrumentsRef: string | null;
    }
  | { ok: false; errors: Errors; data: Record<string, unknown> };

/** `compute`: the figures of the heads at `asOf`, or exactly the first read fault. */
export function compute(root: string, asOf: string): CliResult {
  const r = computeRead(root, asOf, false);
  return r.ok
    ? succeed(COMPUTE_COMMAND, asOf, r.data, r.warnings)
    : fail(COMPUTE_COMMAND, asOf, r.errors, r.data);
}

/**
 * The one read path of `compute` and `render` (ADR-0017 decisions 12 to 14):
 * the reads in order, the first fault as the only error, then the figures. With
 * `withInstrumentsRef`, the one master read also builds the `instruments=` ref
 * over the held instruments and every policy vehicle.
 */
export function computeRead(
  root: string,
  asOf: string,
  withInstrumentsRef: boolean,
): ComputeRead {
  const refuse = (
    errors: Errors,
    data: Record<string, unknown> = {},
  ): ComputeRead => ({ ok: false, errors, data });

  const heads = readHeads(root);
  if (!heads.ok) return refuse(heads.errors);
  const none: Problem<ErrorCode>[] = [];
  if (heads.policy === null) {
    none.push({
      code: "POLICY_HEAD_NONE",
      message: "the book has no policy head",
      hint: "set a policy with capdesk policy set <file> --approval <text>",
    });
  }
  if (heads.positions === null) {
    none.push({
      code: "POSITIONS_HEAD_NONE",
      message: "the book holds no position version yet",
      hint: "load positions with capdesk positions import",
    });
  }
  const [first, ...rest] = none;
  if (first !== undefined) return refuse([first, ...rest]);
  const policyId = heads.policy as string;
  const positionsId = heads.positions as string;

  const pol = loadPolicy(root, policyId);
  if (!pol.ok) return refuse(pol.errors, pol.data);
  const pos = loadPositions(root, positionsId);
  if (!pos.ok) return refuse(pos.errors, pos.data);
  const { policy, file: policyFile } = pol;
  const { positions, cash, accounts } = pos.version;

  const held = new Set(positions.map((r) => r.instrument));
  const refIds = withInstrumentsRef
    ? new Set([
        ...held,
        ...policy.sleeves.flatMap((s) =>
          (s.vehicles ?? []).map((v) => v.instrument),
        ),
      ])
    : undefined;
  const master = readHeldInstruments(root, held, refIds);
  if (!master.ok) return refuse(master.errors);
  const sleeveOf = new Map<string, string>();
  const exposuresOf = new Map<string, Exposures>();
  for (const i of master.instruments) {
    if (i.sleeve !== undefined) sleeveOf.set(i.id, i.sleeve);
    const { sector, country, currency } = i;
    const x = exposuresOf.get(i.id) ?? {};
    if (sector !== undefined) x.sector = sector;
    if (country !== undefined) x.country = country;
    if (currency !== undefined) x.currency = currency;
    exposuresOf.set(i.id, x);
  }

  const latest = readPriceInputs(root, asOf, held, policy.base_currency);
  if (!latest.ok) return refuse(latest.errors);

  const { data, warnings } = computeFigures({
    asOf,
    heads: { policy: policyId, positions: positionsId },
    policy,
    policyFile,
    positions,
    cash,
    accounts,
    sleeveOf,
    exposuresOf,
    latestCloses: latest.closes,
    latestRates: latest.rates,
  });
  return {
    ok: true,
    data,
    warnings,
    instrumentsRef: master.instrumentsRef ?? null,
  };
}
