// `run start`, `run finish`, `run status` and the library additions in the core
// (CAP-024 T3 and T8; ADR-0020 decision 4, ADR-0026 groups, ADR-0030 decisions 1
// to 9). Each writer goes through applyChanges, so a refusal is the sole error and
// writes nothing (NFR-10); its last step is the manifest write check (decision 7).
import { bookKitVersion } from "../book/install.js";
import { readBookFile } from "../book/read.js";
import { readHeads } from "../book/versions.js";
import {
  applyChanges,
  applyChangesOrUnchanged,
  NO_CHANGE,
  type WriteContext,
} from "../book/writer.js";
import type { Dispatch } from "../book/config.js";
import type { ErrorCode, WarningCode } from "../codes.js";
import { readSelectionId } from "../compute/inputs.js";
import type { Built } from "../context/builders.js";
import type { Pack } from "../context/pack.js";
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
  packFile,
  readerAccepts,
  readManifest,
  readOpenRun,
  runIds,
  type ArtifactEntry,
  type Manifest,
  type ManifestLimits,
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
export type { Ctx as RunContext };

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
 * `run start`: creates `runs/<NNNN>-<workflow>/manifest.yaml`, status open. Under
 * the lock, after the scan and the config check: group 2 (empty until CAP-025),
 * group 4 (the dispatch table), group 5 (the `runs/` listing and number, the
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
  const result = applyChanges(root, runCtx, (config) => {
    const r = resolveDispatch(config.dispatch, input.dispatch);
    if (!r.ok) return { errors: [r.error] };
    resolved = r;
    const runs = listRuns(root);
    if (!runs.ok) return { errors: runs.errors };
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
      ...fail(command, input.asOf, result.errors),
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
 * The common shape of a write to an existing run: group 2 is the manifest read
 * (RUN_NOT_FOUND or the reader's fault), then `change`, then the write check.
 */
function changeRun(
  root: string,
  asOf: string,
  ctx: Ctx,
  id: string,
  limits: ManifestLimits,
  change: (m: Manifest) => Manifest,
): { result: CliResult; manifest?: Manifest } {
  let data: Record<string, unknown> = {};
  let written: Manifest | undefined;
  const result = applyChanges(root, { ...ctx, run: id }, () => {
    const read = readManifest(root, id);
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

/** `run finish <id>`: status finished, `finished_at` now; the full tier. */
export function finishRun(
  root: string,
  asOf: string,
  ctx: Ctx,
  id: string,
  opts: RunOptions = {},
): CliResult {
  const { result, manifest } = changeRun(
    root,
    asOf,
    ctx,
    id,
    opts.limits ?? MANIFEST_FULL,
    (m) => ({ ...m, status: "finished", finished_at: ctx.now }),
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

/**
 * `context --run` (CAP-026; ADR-0032 decision 4): stores the pack `build` gives as
 * `runs/<id>/packs/<role>-<id16>.md` and appends its `roles[]` entry, one ledger
 * entry, the reserve tier. Group 2 is the open-run check, group 5 the build. The
 * pack the role's latest entry already names is a no-op with NO_CHANGE. A pack
 * stored earlier in the run is named again and its file left as it is; a file
 * with other bytes at the path goes to the writer, which refuses it.
 */
export function storePack(
  root: string,
  asOf: string,
  ctx: Ctx,
  id: string,
  build: () => Built<Pack>,
  opts: RunOptions = {},
): CliResult {
  let refusal: Record<string, unknown> = {};
  let stored: Record<string, unknown> = {};
  const result = applyChangesOrUnchanged(root, { ...ctx, run: id }, () => {
    const read = readOpenRun(root, id, "run");
    if (!read.ok) {
      refusal = read.data ?? {};
      return { errors: read.errors };
    }
    const built = build();
    if (!built.ok) {
      refusal = built.data ?? {};
      return { errors: built.errors };
    }
    const m = read.manifest;
    const { role, text, id: pack, bytes: pack_bytes, omitted } = built.value;
    const path = packFile(id, role, pack);
    stored = { pack: text, id: pack, bytes: pack_bytes, omitted, path };
    if (m.roles.findLast((r) => r.role === role)?.pack === pack) {
      return { unchanged: NO_CHANGE };
    }
    const changes = checkedWrite(
      { ...m, roles: [...m.roles, { role, pack, pack_bytes, omitted }] },
      opts.limits ?? MANIFEST_RESERVE,
    );
    if (!(changes instanceof Map)) return changes;
    const bytes = toBytes(text);
    const there = readBookFile(root, path, bytes.length);
    if (!there.ok || there.sha256 !== pack) changes.set(path, bytes);
    return changes;
  });
  return result.ok
    ? succeed(ctx.command, asOf, stored, result.warnings)
    : {
        ...fail(ctx.command, asOf, result.errors, refusal),
        warnings: result.warnings,
      };
}

/** ADR-0021 decision 6, path half: an artifact whose latest naming verdict is PASS. */
function verifiedArtifact(m: Manifest): boolean {
  return m.artifacts.some(
    (a) =>
      m.verdicts.findLast((v) => v.artifact === a.path)?.verdict === "PASS",
  );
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
    verified_artifact: verifiedArtifact(m),
  });
}
