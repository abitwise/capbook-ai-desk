// The run manifest `runs/<id>/manifest.yaml` (ADR-0006 "Run manifest" as amended
// by ADR-0013, ADR-0020, ADR-0021 and ADR-0025; ADR-0030 decisions 4 to 7; CAP-024
// T2 and T8): the run id form, the strict schema, the one reader, the `runs/`
// listing and its next number, the text, and the one write check.
import { z } from "zod";
import type { ErrorCode } from "../codes.js";
import { listDir, readBookFile, VERSION_FILE_MAX_BYTES } from "../book/read.js";
import {
  decodeUtf8,
  fileModified,
  FULL_ID,
  type VersionProblem,
} from "../book/versions.js";
import { isIsoDate } from "../model/date.js";
import { byCodeUnit } from "../model/order.js";
import {
  PARSE_WORK_MAX,
  PARSE_WORK_REASON,
  parseBook,
  parseWork,
  stringifyBook,
} from "../model/yaml.js";
import type { Problem } from "../result.js";

/** The M0 workflow names (ADR-0028, ADR-0030 decision 5). */
export const WORKFLOWS = ["setup", "update", "status"] as const;
export type Workflow = (typeof WORKFLOWS)[number];

/** The run id form (ADR-0030 decision 5), checked before any path is built from an id. */
export const RUN_ID = /^[0-9]{4,}-(setup|update|status)$/;
const NUMBERED = /^([0-9]{4,})-/;

/** The book-relative path of a run's manifest; `id` has passed RUN_ID. */
export const manifestFile = (id: string) => `runs/${id}/manifest.yaml`;

/**
 * The book-relative path of a stored pack (ADR-0032 decision 4b): `id` has passed
 * RUN_ID, `role` is a registered builder's and `pack` is the pack's `sha256:` id.
 */
export const packFile = (id: string, role: string, pack: string) =>
  `runs/${id}/packs/${role}-${pack.slice(7, 23)}.md`;

const name = z.string().min(1);
const role = z.strictObject({
  role: name,
  pack: name,
  pack_bytes: z.number().int().min(0).max(Number.MAX_SAFE_INTEGER),
  omitted: z.array(z.string()),
});
const artifact = z.strictObject({
  path: name,
  kind: name,
  role: name,
  supersedes: name.nullable(),
  // ADR-0030 decision 11: the SHA-256 of the exact bytes stored at `path`.
  hash: z.string().regex(/^sha256:[0-9a-f]{64}$/),
});
/** ADR-0030 decision 10: a head artifact of a failed run, and why it is not a PASS. */
const outcomeReason = z.strictObject({
  artifact: name,
  verdict: z.literal("FAIL").nullable(),
  reasons: z.array(z.string()),
});
const proposal = z.union([
  z.strictObject({
    kind: z.literal("mapping"),
    id: name,
    path: name,
    source: name,
  }),
  z.strictObject({
    kind: name.refine((k) => k !== "mapping"),
    id: name,
    path: name,
  }),
]);
const verdict = z.strictObject({
  gate: z.string().regex(/^[a-z0-9-]+$/),
  artifact: name.nullable(),
  items: z.array(z.strictObject({ kind: name, id: name })),
  verdict: z.enum(["PASS", "FAIL"]),
  reasons: z.array(z.string()),
  record: name,
});
const versionId = z.string().regex(FULL_ID).nullable();

const schema = z
  .strictObject({
    run: z.string().regex(RUN_ID),
    workflow: z.enum(WORKFLOWS),
    status: z.enum(["open", "finished", "failed", "abandoned"]),
    started_at: z.string(),
    finished_at: z.string().nullable(),
    // ADR-0030 decision 10: absent in a manifest written before CAP-025.
    outcome_reasons: z.array(outcomeReason).default([]),
    reason: z.string().nullable().default(null),
    as_of: z.string().refine(isIsoDate),
    profile: z.enum(["interactive", "readonly"]),
    dispatch_mode: z.enum(["spawn", "role-load"]),
    dispatch_forced: z.boolean(),
    harness: z.string().nullable(),
    model: z.string().nullable(),
    core_version: name,
    kit_version: z.string().nullable(),
    policy: versionId,
    positions: versionId,
    prices: z
      .string()
      .regex(/^sha256:[0-9a-f]{64}$/)
      .nullable(),
    roles: z.array(role),
    artifacts: z.array(artifact),
    proposals: z.array(proposal),
    verdicts: z.array(verdict),
  })
  // ADR-0030 decision 1: `prices` is null exactly when a head is null.
  .refine(
    (m) => (m.prices === null) === (m.policy === null || m.positions === null),
  )
  // Decision 10: reasons exactly on a failed run, a reason only on an abandoned one.
  .refine((m) => m.outcome_reasons.length > 0 === (m.status === "failed"))
  .refine((m) => m.reason === null || m.status === "abandoned");

export type Manifest = z.infer<typeof schema>;
export type RoleEntry = z.infer<typeof role>;
export type ArtifactEntry = z.infer<typeof artifact>;
export type ProposalEntry = z.infer<typeof proposal>;
export type VerdictEntry = z.infer<typeof verdict>;
export type OutcomeReason = z.infer<typeof outcomeReason>;

/**
 * ADR-0030 decision 5: an id not in the form, or with no manifest; `data.run` is
 * the id. `field` is `id` for a positional id, `run` for a `--run` flag.
 */
export function runNotFound(id: string, field: "run" | "id" = "id"): Refusal {
  return {
    ok: false,
    errors: [
      {
        code: "RUN_NOT_FOUND",
        message: "the book has no run with this id",
        field,
        hint: "list the runs with capdesk run status",
      },
    ],
    data: { run: id },
  };
}

/** One refusal; `data` is set on RUN_NOT_FOUND and RUN_NOT_OPEN only. */
export interface Refusal {
  ok: false;
  errors: [Problem<ErrorCode>];
  data?: { run: string };
}

export type ManifestResult = { ok: true; manifest: Manifest } | Refusal;

/**
 * The one reader of `runs/<id>/manifest.yaml` (ADR-0030 decisions 5 and 6). The
 * id form is checked first, so a malformed id touches no file. Then the book read
 * with the 16777216-byte bound, fatal UTF-8, parseBook (P4), the strict schema.
 * A fault is exactly one error with the decision 6 table's fixed message.
 */
export function readManifest(root: string, id: string): ManifestResult {
  if (!RUN_ID.test(id)) return runNotFound(id);
  const file = manifestFile(id);
  const modified = (message: string): ManifestResult => ({
    ok: false,
    errors: [fileModified(file, message)],
  });
  const read = readBookFile(root, file, VERSION_FILE_MAX_BYTES);
  if (!read.ok) {
    switch (read.reason) {
      case "missing":
        return runNotFound(id);
      case "not-regular":
        return modified("the run manifest is not a regular file");
      case "too-large":
        // Never decoded or parsed.
        return modified(
          `the run manifest is larger than ${VERSION_FILE_MAX_BYTES} bytes`,
        );
      default:
        return modified(
          `the run manifest cannot be read (${read.errno ?? "UNKNOWN"})`,
        );
    }
  }
  const text = decodeUtf8(read.bytes);
  if (text === null) return modified("the run manifest is not valid UTF-8");
  const parsed = parseBook(text);
  if (!parsed.ok) {
    return modified(
      parsed.reason === PARSE_WORK_REASON
        ? "the run manifest needs more parse work than the limit allows"
        : "the run manifest is not valid YAML",
    );
  }
  const checked = schema.safeParse(parsed.value);
  if (!checked.success || checked.data.run !== id) {
    return modified("the run manifest does not fit the manifest schema");
  }
  return { ok: true, manifest: checked.data };
}

/**
 * The shared open-run check (CAP-145; ADR-0013, ADR-0026 step 3 group 2, ADR-0030
 * decisions 5, 6 and 13). The caller names the field: `run` for a `--run` flag,
 * `id` for a positional id. The id form first, so a malformed id touches no file;
 * then the one reader, whose faults pass unchanged; then a run that is not open
 * is RUN_NOT_OPEN with a fixed message (NFR-14). An open run gives its manifest.
 */
export function readOpenRun(
  root: string,
  id: string,
  field: "run" | "id",
): ManifestResult {
  if (!RUN_ID.test(id)) return runNotFound(id, field);
  const read = readManifest(root, id);
  if (!read.ok) {
    return read.errors[0].code === "RUN_NOT_FOUND"
      ? runNotFound(id, field)
      : read;
  }
  if (read.manifest.status !== "open") {
    return {
      ok: false,
      errors: [
        {
          code: "RUN_NOT_OPEN",
          message: "the run is not open",
          field,
          hint: "start a new run with capdesk run start",
        },
      ],
      data: { run: id },
    };
  }
  return read;
}

export type OpenRunResult =
  { ok: true; open: { run: string; started_at: string } | null } | Refusal;

/**
 * The open run of the book, if any, from the names of one `runs/` listing (ADR-0030
 * decision 12). The latest run is the highest run id that has a manifest, and only
 * it can be open; a folder with no manifest names no run and is passed over. At most
 * one manifest is opened and parsed, and a fault in it is returned, never skipped.
 */
export function findOpenRun(
  root: string,
  names: readonly string[],
): OpenRunResult {
  for (const id of runIds(names).reverse()) {
    const read = readManifest(root, id);
    if (read.ok) {
      const { status, started_at } = read.manifest;
      return {
        ok: true,
        open: status === "open" ? { run: id, started_at } : null,
      };
    }
    if (read.errors[0].code !== "RUN_NOT_FOUND") return read;
  }
  return { ok: true, open: null };
}

/**
 * The default base of `render changes` (ADR-0036 decision 4), from the names of one
 * `runs/` listing: the `positions` of the latest finished `status` run, or null when
 * there is none. From the highest run id down, one manifest at a time, and only ids
 * ending in `-status` are opened. A folder with no manifest and a run that is not
 * finished are passed over; a damaged manifest is returned, never skipped.
 */
export function findStatusBase(
  root: string,
  names: readonly string[],
): { ok: true; base: string | null } | Refusal {
  for (const id of runIds(names).reverse()) {
    if (!id.endsWith("-status")) continue;
    const read = readManifest(root, id);
    if (read.ok) {
      const { status, positions } = read.manifest;
      if (status === "finished") return { ok: true, base: positions };
    } else if (read.errors[0].code !== "RUN_NOT_FOUND") return read;
  }
  return { ok: true, base: null };
}

/** Every string reachable in `v`, each key and each value, is well-formed. */
function wellFormed(v: unknown): boolean {
  if (typeof v === "string") return v.isWellFormed();
  if (Array.isArray(v)) return v.every(wellFormed);
  if (typeof v === "object" && v !== null) {
    return Object.entries(v).every(
      ([key, value]) => key.isWellFormed() && wellFormed(value),
    );
  }
  return true;
}

/**
 * The S24-1 writer self-check (ADR-0030 decision 15): true when the reader would
 * accept `m`, that is the strict schema holds and every string is well-formed.
 */
export function readerAccepts(m: Manifest): boolean {
  return schema.safeParse(m).success && wellFormed(m);
}

export type RunsListing =
  { ok: true; names: string[] } | { ok: false; errors: [VersionProblem] };

/**
 * The entry names of `runs/` from one listing (ADR-0030 decision 4). A missing,
 * linked or non-directory `runs/` holds no runs; one that cannot be listed is one
 * FILE_MODIFIED, never empty.
 */
export function listRuns(root: string): RunsListing {
  const listed = listDir(root, "runs");
  if (!listed.ok) {
    return listed.reason === "unreadable"
      ? {
          ok: false,
          errors: [
            fileModified(
              "runs",
              `the directory cannot be listed (${listed.errno ?? "UNKNOWN"})`,
            ),
          ],
        }
      : { ok: true, names: [] };
  }
  return { ok: true, names: listed.entries.map((e) => e.name) };
}

/** The highest `<NNNN>` among names matching `^([0-9]{4,})-`, of any kind, plus 1. */
export function nextRunNumber(names: readonly string[]): string {
  let max = 0n;
  for (const n of names) {
    const digits = NUMBERED.exec(n)?.[1];
    if (digits !== undefined && BigInt(digits) > max) max = BigInt(digits);
  }
  return (max + 1n).toString().padStart(4, "0");
}

/** The names in the run id form, ascending by number (`run status` with no id). */
export function runIds(names: readonly string[]): string[] {
  const num = (n: string) => BigInt(NUMBERED.exec(n)?.[1] ?? "0");
  return names
    .filter((n) => RUN_ID.test(n))
    .sort((a, b) => {
      const d = num(a) - num(b);
      return d < 0n ? -1 : d > 0n ? 1 : byCodeUnit(a, b);
    });
}

/** The manifest text, keys in schema order, through stringifyBook (ADR-0002 rule 4). */
export function manifestText(m: Manifest): string {
  return stringifyBook({
    run: m.run,
    workflow: m.workflow,
    status: m.status,
    started_at: m.started_at,
    finished_at: m.finished_at,
    outcome_reasons: m.outcome_reasons.map((o) => ({
      artifact: o.artifact,
      verdict: o.verdict,
      reasons: o.reasons,
    })),
    reason: m.reason,
    as_of: m.as_of,
    profile: m.profile,
    dispatch_mode: m.dispatch_mode,
    dispatch_forced: m.dispatch_forced,
    harness: m.harness,
    model: m.model,
    core_version: m.core_version,
    kit_version: m.kit_version,
    policy: m.policy,
    positions: m.positions,
    prices: m.prices,
    roles: m.roles.map((r) => ({
      role: r.role,
      pack: r.pack,
      pack_bytes: r.pack_bytes,
      omitted: r.omitted,
    })),
    artifacts: m.artifacts.map((a) => ({
      path: a.path,
      kind: a.kind,
      role: a.role,
      supersedes: a.supersedes,
      hash: a.hash,
    })),
    proposals: m.proposals.map((p) =>
      "source" in p
        ? { kind: p.kind, id: p.id, path: p.path, source: p.source }
        : { kind: p.kind, id: p.id, path: p.path },
    ),
    verdicts: m.verdicts.map((v) => ({
      gate: v.gate,
      artifact: v.artifact,
      items: v.items.map((i) => ({ kind: i.kind, id: i.id })),
      verdict: v.verdict,
      reasons: v.reasons,
      record: v.record,
    })),
  });
}

// ADR-0030 decision 7: the manifest write check.

/** A tier: the byte limit and the parse-work limit. Smaller in tests. */
export interface ManifestLimits {
  maxBytes: number;
  parseWorkBudget: number;
}

/** The full tier: a writer that closes a run (`run finish`, `run abandon`). */
export const MANIFEST_FULL: ManifestLimits = {
  maxBytes: VERSION_FILE_MAX_BYTES,
  parseWorkBudget: PARSE_WORK_MAX,
};

/** The reserve tier: a writer that opens or adds to a run. Each limit less its 1/16. */
export const MANIFEST_RESERVE: ManifestLimits = {
  maxBytes: VERSION_FILE_MAX_BYTES - VERSION_FILE_MAX_BYTES / 16,
  parseWorkBudget: PARSE_WORK_MAX - PARSE_WORK_MAX / 16,
};

export const MANIFEST_TOO_LARGE_HINT =
  "a run manifest holds one run's records; finish or abandon this run and start a new one";

/**
 * The one write check on the exact bytes a writer built: the byte limit, then
 * parse work only when the bytes pass. At a limit passes. The error has no file,
 * line, field or data.
 */
export function checkManifestWrite(
  text: string,
  bytes: Uint8Array,
  limits: ManifestLimits,
): Problem<ErrorCode> | null {
  if (bytes.length > limits.maxBytes) {
    return {
      code: "VERSION_TOO_LARGE",
      message: `the new run manifest would be larger than ${limits.maxBytes} bytes`,
      hint: MANIFEST_TOO_LARGE_HINT,
    };
  }
  if (parseWork(text, limits.parseWorkBudget) > limits.parseWorkBudget) {
    return {
      code: "VERSION_TOO_LARGE",
      message:
        "the new run manifest would need more parse work than the read limit allows",
      hint: MANIFEST_TOO_LARGE_HINT,
    };
  }
  return null;
}
