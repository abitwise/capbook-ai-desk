// `compute [--as-of <d>]` in the core (CAP-022; ADR-0017 decisions 9 and 11 to 14,
// ADR-0026). A read: no lock, no write. The read order is fixed and the first
// fault is the only error (ADR-0017 decision 14): `.capdesk/state.yaml`, the
// policy version, the positions version, `instruments.yaml`, the `prices/`
// listing, then the prices files by date. Memory (NFR-15): each document is
// parsed, reduced to what the figures need and dropped before the next read.
import type { ErrorCode } from "../codes.js";
import { readHeads, readVersion } from "../book/versions.js";
import { readHeldInstruments } from "../instruments/master.js";
import { readStoredPolicy, type Policy } from "../policy/schema.js";
import { parseVersion, type PositionVersion } from "../positions/version.js";
import { listPriceDates, readLatestPrices } from "../prices/file.js";
import { fail, succeed, type CliResult, type Problem } from "../result.js";
import type { Exposures } from "./concentration.js";
import { computeFigures } from "./figures.js";

export const COMPUTE_COMMAND = "compute";

type Errors = [Problem<ErrorCode>, ...Problem<ErrorCode>[]];
type Refused = { ok: false; errors: Errors; data?: Record<string, unknown> };

/** The policy head, parsed; its bytes are dropped on return. */
function loadPolicy(
  root: string,
  id: string,
): { ok: true; policy: Policy; file: string } | Refused {
  const read = readVersion(root, "policy", id, "policy");
  if (!read.ok) return read;
  const stored = readStoredPolicy(read.bytes, read.file);
  return stored.ok
    ? { ok: true, policy: stored.policy, file: read.file }
    : { ok: false, errors: [stored.error] };
}

/** The positions head, parsed; its bytes are dropped on return. */
function loadPositions(
  root: string,
  id: string,
): { ok: true; version: PositionVersion } | Refused {
  const read = readVersion(root, "positions", id, "positions");
  if (!read.ok) return read;
  const parsed = parseVersion(read.bytes, read.file);
  return parsed.ok
    ? { ok: true, version: parsed.version }
    : { ok: false, errors: [parsed.error] };
}

/** `compute`: the figures of the heads at `asOf`, or exactly the first read fault. */
export function compute(root: string, asOf: string): CliResult {
  const refuse = (errors: Errors, data: Record<string, unknown> = {}) =>
    fail(COMPUTE_COMMAND, asOf, errors, data);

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
  const { positions, cash } = pos.version;

  const held = new Set(positions.map((r) => r.instrument));
  const master = readHeldInstruments(root, held);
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

  const listed = listPriceDates(root, asOf);
  if (!listed.ok) return refuse(listed.errors);
  const latest = readLatestPrices(
    root,
    listed.dates,
    held,
    policy.base_currency,
  );
  if (!latest.ok) return refuse(latest.errors);

  const { data, warnings } = computeFigures({
    asOf,
    heads: { policy: policyId, positions: positionsId },
    policy,
    policyFile,
    positions,
    cash,
    sleeveOf,
    exposuresOf,
    latestCloses: latest.closes,
    latestRates: latest.rates,
  });
  return succeed(COMPUTE_COMMAND, asOf, data, warnings);
}
