// The book's install record (ADR-0005 rule 5, ADR-0036 decision 7):
// `.capdesk/install.json`, written by `adapter generate`. One reader, shared by
// doctor, the scan, `adapter generate` and every writer of a `kit_version` field.
import { byCodeUnit } from "../model/order.js";
import type { Errors } from "../result.js";
import { BOOK_FILE_MAX_BYTES } from "./config.js";
import { readBookFile } from "./read.js";

export const INSTALL_FILE = ".capdesk/install.json";

const HEX64 = /^[0-9a-f]{64}$/;
/** The form `adapter generate` writes: printable ASCII, 1 to 64 bytes. */
const KIT_VERSION = /^[\x20-\x7e]{1,64}$/;
const STRICT = new TextDecoder("utf-8", { fatal: true, ignoreBOM: true });

export interface InstalledFile {
  path: string;
  /** Bare 64 lowercase hex, as in the ledger. */
  sha256: string;
}

interface Parsed {
  files: InstalledFile[];
  kit_version?: string;
}

export type InstallRecordResult =
  /** `sha256` is the record's own, bare hex. */
  | ({ ok: true; sha256: string } & Parsed)
  | {
      ok: false;
      reason:
        "missing" | "too-large" | "not-regular" | "unreadable" | "invalid";
      errno?: string;
    };

/**
 * The record in `bytes`, or undefined when it is misshapen (ADR-0005 gf-arch26).
 * `files` is required; `core_version`, `harness` and `kit_version` must be
 * strings when present; any other key is accepted.
 */
function parseRecord(bytes: Uint8Array): Parsed | undefined {
  let value: unknown;
  try {
    let wellFormed = true;
    value = JSON.parse(STRICT.decode(bytes), (key, v: unknown) => {
      if (!key.isWellFormed() || (typeof v === "string" && !v.isWellFormed())) {
        wellFormed = false;
      }
      return v;
    });
    if (!wellFormed) return undefined;
  } catch {
    return undefined;
  }
  if (typeof value !== "object" || value === null || Array.isArray(value))
    return undefined;
  const { core_version, files, harness, kit_version } = value as Record<
    string,
    unknown
  >;
  for (const v of [core_version, harness, kit_version]) {
    if (v !== undefined && typeof v !== "string") return undefined;
  }
  if (!Array.isArray(files)) return undefined;
  const list: InstalledFile[] = [];
  for (const item of files as unknown[]) {
    if (typeof item !== "object" || item === null || Array.isArray(item))
      return undefined;
    const keys = Object.keys(item);
    const { path, sha256 } = item as { path?: unknown; sha256?: unknown };
    if (
      keys.length !== 2 ||
      typeof path !== "string" ||
      typeof sha256 !== "string"
    ) {
      return undefined;
    }
    if (!HEX64.test(sha256)) return undefined;
    const last = list.at(-1);
    if (last !== undefined && byCodeUnit(last.path, path) >= 0)
      return undefined;
    list.push({ path, sha256 });
  }
  return {
    files: list,
    ...(typeof kit_version === "string" ? { kit_version } : {}),
  };
}

/** Reads the install record through the bounded book read. Never throws on book content. */
export function readInstallRecord(root: string): InstallRecordResult {
  const read = readBookFile(root, INSTALL_FILE, BOOK_FILE_MAX_BYTES);
  if (!read.ok) return read;
  const parsed = parseRecord(read.bytes);
  return parsed === undefined
    ? { ok: false, reason: "invalid" }
    : { ok: true, sha256: read.sha256.slice("sha256:".length), ...parsed };
}

/**
 * The kit version the book's install record names, or null when no readable
 * record names one in the written form (ADR-0030 decision 8, ADR-0036 decision
 * 7). Never a refusal: doctor reports a bad record. Every writer of a
 * `kit_version` field calls it: the run manifest and the pack front matter.
 */
export function bookKitVersion(root: string): string | null {
  const record = readInstallRecord(root);
  const version = record.ok ? record.kit_version : undefined;
  return version !== undefined && KIT_VERSION.test(version) ? version : null;
}

/**
 * The record's bytes, keys in code-unit order and `files` sorted by path. A
 * record its own readers would refuse is one INTERNAL_ERROR, returned.
 */
export function installRecordBytes(record: {
  core_version: string;
  files: readonly InstalledFile[];
  harness: string;
  kit_version: string;
}): { ok: true; bytes: Uint8Array } | { ok: false; errors: Errors } {
  const value = {
    core_version: record.core_version,
    files: record.files
      .map(({ path, sha256 }) => ({ path, sha256 }))
      .sort((a, b) => byCodeUnit(a.path, b.path)),
    harness: record.harness,
    kit_version: record.kit_version,
  };
  const bytes = new TextEncoder().encode(`${JSON.stringify(value, null, 2)}\n`);
  if (
    bytes.length > BOOK_FILE_MAX_BYTES ||
    parseRecord(bytes) === undefined ||
    !KIT_VERSION.test(record.kit_version)
  ) {
    return {
      ok: false,
      errors: [
        {
          code: "INTERNAL_ERROR",
          message:
            "the core built an install record that its own reader would refuse",
        },
      ],
    };
  }
  return { ok: true, bytes };
}
