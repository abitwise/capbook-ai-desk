// `run start`, `run finish`, `run abandon`, `run status` and the library additions
// in the core (CAP-024 T3 and T8, CAP-025; ADR-0020 decision 4, ADR-0026 groups,
// ADR-0030 decisions 1 to 14). Each writer goes through applyChanges, so a refusal
// is the sole error and writes nothing (NFR-10); its last step is the manifest
// write check (decision 7).
import { bookKitVersion } from "../book/install.js";
import { readHeads } from "../book/versions.js";
import { applyChanges, type WriteContext } from "../book/writer.js";
import type { Dispatch } from "../book/config.js";
import type { ErrorCode, WarningCode } from "../codes.js";
import { readSelectionId } from "../compute/inputs.js";
import {
  fail,
  succeed,
  type CliResult,
  type Errors,
  type Problem,
} from "../result.js";
import {
  checkManifestWrite,
  listRuns,
  manifestFile,
  manifestText,
  MANIFEST_FULL,
  MANIFEST_RESERVE,
  nextRunNumber,
  readerAccepts,
  readManifest,
  readOpenRun,
  runIds,
  type ArtifactEntry,
  type Manifest,
  type ManifestLimits,
  type ManifestResult,
  type OutcomeReason,
  type ProposalEntry,
  type RoleEntry,
  type VerdictEntry,
  type Workflow,
} from "./manifest.js";

export type DispatchMode = "spawn" | "role-load";

export type Resolved =
  | {
      ok: true;
      mode: DispatchMode;
      forced: boolean;
      warning?: Problem<WarningCode>;
    }
  | { ok: false; error: Problem<ErrorCode> };

/** The ADR-0020 decision 4 table: the config setting and the `--dispatch` flag. */
export function resolveDispatch(
  setting: Dispatch,
  flag: DispatchMode | undefined,
): Resolved {
  if (setting === "role-load") {
    return flag === "spawn"
      ? {
          ok: true,
          mode: "role-load",
          forced: true,
          warning: {
            code: "DISPATCH_FORCED",
            message: "the book's dispatch setting forces role-load mode",
            field: "dispatch",
          },
        }
      : { ok: true, mode: "role-load", forced: false };
  }
  if (flag === undefined) {
    return {
      ok: false,
      error: {
        code: "DISPATCH_REQUIRED",
        message:
          "the book's dispatch setting is auto, so run start needs --dispatch",
        field: "dispatch",
        hint: "pass --dispatch spawn or --dispatch role-load",
      },
    };
  }
  return { ok: true, mode: flag, forced: false };
}

/** For tests only: smaller write-check limits (as `prices set`'s Limits). */
export interface RunOptions {
  limits?: ManifestLimits;
}

type Ctx = Omit<WriteContext, "approval" | "run">;

const toBytes = (text: string) => new TextEncoder().encode(text);

/**
 * The S24-1 self-check first (ADR-0030 decision 15): a built manifest its own
 * reader would refuse is one INTERNAL_ERROR, returned, never thrown. Then builds
 * the manifest's text and bytes and runs the write check, which stays last: the
 * change set of the one manifest file, or the check's single error.
 */
function checkedWrite(
  m: Manifest,
  limits: ManifestLimits,
): Map<string, Uint8Array> | { errors: Errors } {
  if (!readerAccepts(m)) {
    return {
      errors: [
        {
          code: "INTERNAL_ERROR",
          message:
            "the core built a run manifest that its own reader would refuse",
        },
      ],
    };
  }
  const text = manifestText(m);
  const bytes = toBytes(text);
  const tooLarge = checkManifestWrite(text, bytes, limits);
  if (tooLarge !== null) return { errors: [tooLarge] };
  return new Map([[manifestFile(m.run), bytes]]);
}

export interface StartInput {
  asOf: string;
  workflow: Workflow;
  dispatch: DispatchMode | undefined;
  harness: string | null;
  coreVersion: string;
}

/**
 * Group 2 of `run start` (ADR-0030 decision 12): RUN_OPEN when the latest run in
 * `names` is open, or the reader's fault on its manifest; null when no run is open.
 * Only the latest run can be open. The parsed manifest does not outlive this call.
 */
function refuseOpenRun(
  root: string,
  names: readonly string[],
): { errors: Errors; data: Record<string, unknown> } | null {
  const id = runIds(names).at(-1);
  if (id === undefined) return null;
  const read = readManifest(root, id);
  if (!read.ok) {
    // A folder with no manifest names no run (decision 5).
    return read.errors[0].code === "RUN_NOT_FOUND"
      ? null
      : { errors: read.errors, data: {} };
  }
  if (read.manifest.status !== "open") return null;
  return {
    errors: [
      {
        code: "RUN_OPEN",
        message: "a run is already open in this book",
        hint: "capdesk run abandon <id>",
      },
    ],
    data: { run: id, started_at: read.manifest.started_at },
  };
}

/**
 * `run start`: creates `runs/<NNNN>-<workflow>/manifest.yaml`, status open. Under
 * the lock, after the scan and the config check: group 2 (the one `runs/` listing
 * and the open-run check), group 4 (the dispatch table), group 5 (the number, the
 * heads, the selection read only when both heads are present, the build, the
 * write check at the reserve tier). The first fault is the only error.
 */
export function startRun(
  root: string,
  ctx: Ctx,
  input: StartInput,
  opts: RunOptions = {},
): CliResult {
  const command = ctx.command;
  const limits = opts.limits ?? MANIFEST_RESERVE;
  // The run id is known only after the listing; the ledger entry carries it
  // (ADR-0030 decision 9), so the build sets it on this context before it returns.
  const runCtx: WriteContext = { ...ctx, run: null };
  let resolved: (Resolved & { ok: true }) | undefined;
  let id = "";
  let data: Record<string, unknown> = {};
  const result = applyChanges(root, runCtx, (config) => {
    const runs = listRuns(root);
    if (!runs.ok) return { errors: runs.errors };
    const open = refuseOpenRun(root, runs.names);
    if (open !== null) {
      data = open.data;
      return { errors: open.errors };
    }
    const r = resolveDispatch(config.dispatch, input.dispatch);
    if (!r.ok) return { errors: [r.error] };
    resolved = r;
    id = `${nextRunNumber(runs.names)}-${input.workflow}`;
    const heads = readHeads(root);
    if (!heads.ok) return { errors: heads.errors };
    let prices: string | null = null;
    if (heads.policy !== null && heads.positions !== null) {
      const sel = readSelectionId(
        root,
        heads.policy,
        heads.positions,
        input.asOf,
      );
      if (!sel.ok) return { errors: sel.errors };
      prices = sel.id;
    }
    runCtx.run = id;
    return checkedWrite(
      {
        run: id,
        workflow: input.workflow,
        status: "open",
        started_at: ctx.now,
        finished_at: null,
        outcome_reasons: [],
        reason: null,
        as_of: input.asOf,
        profile: ctx.profile,
        dispatch_mode: r.mode,
        dispatch_forced: r.forced,
        harness: input.harness,
        model: null,
        core_version: input.coreVersion,
        kit_version: bookKitVersion(),
        policy: heads.policy,
        positions: heads.positions,
        prices,
        roles: [],
        artifacts: [],
        proposals: [],
        verdicts: [],
      },
      limits,
    );
  });
  if (!result.ok) {
    return {
      ...fail(command, input.asOf, result.errors, data),
      warnings: result.warnings,
    };
  }
  const forced = resolved as Resolved & { ok: true };
  return succeed(
    command,
    input.asOf,
    { run: id, dispatch_mode: forced.mode, dispatch_forced: forced.forced },
    forced.warning === undefined
      ? result.warnings
      : [...result.warnings, forced.warning],
  );
}

/**
 * The common shape of a write to an existing run: group 2 is `read` under the
 * lock (by default the manifest read: RUN_NOT_FOUND or the reader's fault), then
 * `change`, then the write check.
 */
function changeRun(
  root: string,
  asOf: string,
  ctx: Ctx,
  id: string,
  limits: ManifestLimits,
  change: (m: Manifest) => Manifest,
  readRun: () => ManifestResult = () => readManifest(root, id),
): { result: CliResult; manifest?: Manifest } {
  let data: Record<string, unknown> = {};
  let written: Manifest | undefined;
  const result = applyChanges(root, { ...ctx, run: id }, () => {
    const read = readRun();
    if (!read.ok) {
      data = read.data ?? {};
      return { errors: read.errors };
    }
    written = change(read.manifest);
    return checkedWrite(written, limits);
  });
  if (!result.ok) {
    return {
      result: {
        ...fail(ctx.command, asOf, result.errors, data),
        warnings: result.warnings,
      },
    };
  }
  return {
    result: succeed(ctx.command, asOf, {}, result.warnings),
    ...(written === undefined ? {} : { manifest: written }),
  };
}

/**
 * ADR-0030 decision 11 (ADR-0021 decision 6): the latest verdict of a stored
 * artifact, the last one that names its path, or that holds an `artifact` item
 * with its content hash (`<path>@sha256:<hex>`).
 */
export function latestVerdict(
  m: Pick<Manifest, "verdicts">,
  a: Pick<ArtifactEntry, "path" | "hash">,
): VerdictEntry | undefined {
  return m.verdicts.findLast(
    (v) =>
      v.artifact === a.path ||
      v.items.some((i) => i.kind === "artifact" && i.id.endsWith(`@${a.hash}`)),
  );
}

/**
 * The finish outcome (ADR-0013, ADR-0030 decision 10): one entry for each head
 * artifact whose latest verdict is not a PASS, in `artifacts[]` order. A run holds
 * one chain per kind (ADR-0023), so a head is the last entry of its kind.
 */
export function outcomeReasons(
  m: Pick<Manifest, "artifacts" | "verdicts">,
): OutcomeReason[] {
  const heads = new Map(m.artifacts.map((a) => [a.kind, a]));
  heads.delete("compliance-verdict");
  return m.artifacts
    .filter((a) => heads.get(a.kind) === a)
    .flatMap((a): OutcomeReason[] => {
      const v = latestVerdict(m, a);
      if (v === undefined) {
        return [{ artifact: a.path, verdict: null, reasons: [] }];
      }
      return v.verdict === "PASS"
        ? []
        : [{ artifact: a.path, verdict: v.verdict, reasons: v.reasons }];
    });
}

/**
 * A write that closes an open run: `close` at the full tier. The open-run check
 * runs inside the locked build (S24-2, SN145-3), so a closed run is never rewritten.
 */
function closeRun(
  root: string,
  asOf: string,
  ctx: Ctx,
  id: string,
  opts: RunOptions,
  close: (m: Manifest) => Manifest,
): CliResult {
  const { result, manifest } = changeRun(
    root,
    asOf,
    ctx,
    id,
    opts.limits ?? MANIFEST_FULL,
    close,
    () => readOpenRun(root, id, "id"),
  );
  if (manifest === undefined) return result;
  return {
    ...result,
    data: {
      run: manifest.run,
      status: manifest.status,
      finished_at: manifest.finished_at,
    },
  };
}

/** `run finish <id>`: finished, or failed with its reasons; `finished_at` now. */
export function finishRun(
  root: string,
  asOf: string,
  ctx: Ctx,
  id: string,
  opts: RunOptions = {},
): CliResult {
  return closeRun(root, asOf, ctx, id, opts, (m) => {
    const reasons = outcomeReasons(m);
    return {
      ...m,
      status: reasons.length === 0 ? "finished" : "failed",
      finished_at: ctx.now,
      outcome_reasons: reasons,
    };
  });
}

/** `run abandon <id>`: abandoned, with the given reason; `finished_at` now. */
export function abandonRun(
  root: string,
  asOf: string,
  ctx: Ctx,
  id: string,
  reason: string | null,
  opts: RunOptions = {},
): CliResult {
  return closeRun(root, asOf, ctx, id, opts, (m) => ({
    ...m,
    status: "abandoned",
    finished_at: ctx.now,
    reason,
  }));
}

/** The entry type of each manifest list a library addition appends to. */
export interface Additions {
  roles: RoleEntry;
  artifacts: ArtifactEntry;
  proposals: ProposalEntry;
  verdicts: VerdictEntry;
}

/**
 * A library addition (ADR-0006, ADR-0021): appends one entry to the run's list,
 * one ledger entry, the reserve tier. No CLI caller in CAP-024.
 */
export function addToRun<F extends keyof Additions>(
  root: string,
  asOf: string,
  ctx: Ctx,
  id: string,
  field: F,
  entry: Additions[F],
  opts: RunOptions = {},
): CliResult {
  return changeRun(
    root,
    asOf,
    ctx,
    id,
    opts.limits ?? MANIFEST_RESERVE,
    (m) => ({ ...m, [field]: [...m[field], entry] }),
  ).result;
}

/** `run status [<id>]`: a read, no lock. With no id, the run ids of `runs/`. */
export function runStatus(
  root: string,
  asOf: string,
  command: string,
  id: string | undefined,
): CliResult {
  if (id === undefined) {
    const runs = listRuns(root);
    if (!runs.ok) return fail(command, asOf, runs.errors);
    return succeed(command, asOf, { runs: runIds(runs.names) });
  }
  const read = readManifest(root, id);
  if (!read.ok) return fail(command, asOf, read.errors, read.data ?? {});
  const m = read.manifest;
  return succeed(command, asOf, {
    run: m.run,
    workflow: m.workflow,
    status: m.status,
    started_at: m.started_at,
    finished_at: m.finished_at,
    outcome_reasons: m.outcome_reasons,
    reason: m.reason,
    verified_artifact: m.artifacts.some(
      (a) => latestVerdict(m, a)?.verdict === "PASS",
    ),
  });
}
