// The shared selection read (ADR-0030 decision 2, ADR-0017 decisions 13 and 14;
// CAP-024 T1). `compute` and `run start` read the policy head, the positions head,
// the `prices/` listing and the prices files through these functions, so the
// selection id cannot drift between them. Memory (NFR-15): each document is
// parsed, reduced and dropped before the next read.
import type { ErrorCode } from "../codes.js";
import { readVersion } from "../book/versions.js";
import { readStoredPolicy, type Policy } from "../policy/schema.js";
import { parseVersion, type PositionVersion } from "../positions/version.js";
import {
  listPriceDates,
  readLatestPrices,
  type LatestPricesResult,
} from "../prices/file.js";
import { buildSelection } from "../prices/selection.js";
import type { Problem } from "../result.js";

type Errors = [Problem<ErrorCode>, ...Problem<ErrorCode>[]];
export type Refused = {
  ok: false;
  errors: Errors;
  data?: Record<string, unknown>;
};

/** The policy head, parsed; its bytes are dropped on return. */
export function loadPolicy(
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
export function loadPositions(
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

/**
 * The `prices/` listing at `asOf`, then the files by date, folded to the latest
 * close per held instrument and the latest rate X/`base`. The first fault is the
 * only error.
 */
export function readPriceInputs(
  root: string,
  asOf: string,
  held: ReadonlySet<string>,
  base: string,
): LatestPricesResult {
  const listed = listPriceDates(root, asOf);
  if (!listed.ok) return listed;
  return readLatestPrices(root, listed.dates, held, base);
}

/** Only the base currency: the parsed policy is unreachable on return (NFR-15). */
function policyBase(
  root: string,
  id: string,
): { ok: true; base: string } | Refused {
  const pol = loadPolicy(root, id);
  return pol.ok ? { ok: true, base: pol.policy.base_currency } : pol;
}

/** Only the held set and the cash currencies: the version is unreachable on return. */
function positionsHeld(
  root: string,
  id: string,
): { ok: true; held: string[]; cashCurrencies: string[] } | Refused {
  const pos = loadPositions(root, id);
  if (!pos.ok) return pos;
  return {
    ok: true,
    held: pos.version.positions.map((r) => r.instrument),
    cashCurrencies: pos.version.cash.map((r) => r.currency),
  };
}

/**
 * The price selection id of the two heads at `asOf` (ADR-0030 decision 2): the
 * policy, the positions, the `prices/` listing, then the files by date. No
 * `instruments.yaml` read. The first fault is the only error, as `compute` gives it.
 */
export function readSelectionId(
  root: string,
  policyId: string,
  positionsId: string,
  asOf: string,
): { ok: true; id: string } | Refused {
  const pol = policyBase(root, policyId);
  if (!pol.ok) return pol;
  const pos = positionsHeld(root, positionsId);
  if (!pos.ok) return pos;
  const latest = readPriceInputs(root, asOf, new Set(pos.held), pol.base);
  if (!latest.ok) return latest;
  return {
    ok: true,
    id: buildSelection({
      base: pol.base,
      held: pos.held,
      cashCurrencies: pos.cashCurrencies,
      latestCloses: latest.closes,
      latestRates: latest.rates,
    }).id,
  };
}
