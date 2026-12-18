// `render changes` in the core (CAP-046; ADR-0010 "`changes` base", ADR-0036
// decision 4). A pure read. The order: the positions head, the base (`--since`, or
// the latest finished `status` run), then the version files, base first. The first
// fault is the only one reported. Memory (NFR-15): each version is parsed and its
// bytes dropped before the next read, and only the body leaves this file.
import type { ErrorCode } from "../codes.js";
import { checkRef, readHeads, resolveRef } from "../book/versions.js";
import { loadPositions } from "../compute/inputs.js";
import { diffVersions } from "../positions/diff.js";
import { parseVersion, type PositionVersion } from "../positions/version.js";
import type { Problem } from "../result.js";
import { findStatusBase, listRuns } from "../run/manifest.js";
import { changesBody } from "./blocks.js";

type Errors = [Problem<ErrorCode>, ...Problem<ErrorCode>[]];
type Refused = { ok: false; errors: Errors; data?: Record<string, unknown> };
type Base =
  { ok: true; base: { id: string; version: PositionVersion } | null } | Refused;

/** The version `--since` names, resolved as `positions diff` resolves a reference. */
function sinceBase(root: string, since: string): Base {
  const refuse = (errors: Errors, more = {}): Refused => ({
    ok: false,
    errors,
    data: { refs: { since }, ...more },
  });
  const checked = checkRef(root, "positions", since, "since");
  if (!checked.ok) return refuse([checked.error]);
  const r = resolveRef(root, "positions", since, "since");
  if (!r.ok) {
    return refuse(
      r.errors,
      r.candidates === undefined ? {} : { candidates: { since: r.candidates } },
    );
  }
  const parsed = parseVersion(r.bytes, r.file);
  return parsed.ok
    ? { ok: true, base: { id: r.id, version: parsed.version } }
    : refuse([parsed.error]);
}

/** The version the latest finished `status` run was started on, or none. */
function statusBase(root: string): Base {
  const listed = listRuns(root);
  if (!listed.ok) return listed;
  const found = findStatusBase(root, listed.names);
  if (!found.ok) return { ok: false, errors: found.errors };
  const id = found.base;
  if (id === null) return { ok: true, base: null };
  const read = loadPositions(root, id);
  return read.ok ? { ok: true, base: { id, version: read.version } } : read;
}

/** The refs and the body of `changes`, or the first read fault. */
export function renderChanges(
  root: string,
  since: string | undefined,
):
  | { ok: true; refs: { base: string; positions: string }; body: string }
  | Refused {
  const heads = readHeads(root);
  if (!heads.ok) return heads;
  const headId = heads.positions;
  if (headId === null) {
    return {
      ok: false,
      errors: [
        {
          code: "POSITIONS_HEAD_NONE",
          message: "the book holds no position version yet",
          hint: "load positions with capdesk positions import",
        },
      ],
    };
  }
  const found =
    since === undefined
      ? statusBase(root)
      : since === "none"
        ? { ok: true as const, base: null }
        : sinceBase(root, since);
  if (!found.ok) return found;
  const { base } = found;
  const refs = { base: base?.id ?? "none", positions: headId };
  // A base that is the head was read and parsed above; otherwise the head is read
  // whatever the base is, so a damaged head always refuses.
  if (base?.id === headId) {
    return { ok: true, refs, body: changesBody(headId, null) };
  }
  const head = loadPositions(root, headId);
  if (!head.ok) return head;
  const diff =
    base === null
      ? null
      : diffVersions(base.version, head.version, {
          base: base.id,
          other: headId,
        });
  return { ok: true, refs, body: changesBody(base?.id ?? null, diff) };
}
