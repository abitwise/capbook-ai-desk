// `capdesk doctor` (ADR-0004 gf-arch24, CAP-008): reports every change made
// around the core, each with a stable code. It takes no lock and writes nothing;
// its git calls only read (git.ts gitRead). The order is GIT_FAILED,
// CHAIN_BROKEN, the config findings in the config check's order, then the rest by
// file and code (item 6). No cap (NFR-04).
import type { ErrorCode } from "../codes.js";
import { byCodeUnit } from "../model/order.js";
import type { Problem } from "../result.js";
import { replay } from "./chain.js";
import { BOOK_FILE_MAX_BYTES, readConfig } from "./config.js";
import {
  HEAD_LEDGER_SLACK_BYTES,
  headBlob,
  headDeleteState,
  headLedger,
  headState,
} from "./git.js";
import { bareSha256, type LedgerEntry } from "./ledger.js";
import { LEDGER_FILE, spellingFault } from "./paths.js";
import { hashBookFile, readBookFile } from "./read.js";
import { orderFindings, scanBook, stripFinding, type Finding } from "./scan.js";

type HeadState = ReturnType<typeof headState>["state"];

export const INSTALL_FILE = ".capdesk/install.json";

const GIT_FAILED: Problem<ErrorCode> = {
  code: "GIT_FAILED",
  message: "git could not read the book's repository",
  hint: "check that git is installed and that .git is a git repository; the git checks were skipped",
};
const DRIFT_HINT =
  "restore the file from git, or generate the harness adapter again";
const UNCOMMITTED_HINT =
  "the next write that commits includes it, or commit it with git";
const HEX64 = /^[0-9a-f]{64}$/;
const STRICT = new TextDecoder("utf-8", { fatal: true, ignoreBOM: true });

export interface DoctorResult {
  errors: Problem<ErrorCode>[];
  /** Counts from the replayed ledger; both null when the chain is broken. */
  data: { entries: number | null; paths: number | null };
}

function drift(file: string, message: string): Finding {
  return {
    code: "INSTALL_DRIFT",
    message,
    file,
    hint: DRIFT_HINT,
    blocking: false,
  };
}

/** The install list's `files`, or undefined when the file is misshapen (ADR-0005 gf-arch26). */
function installList(
  bytes: Uint8Array,
): { path: string; sha256: string }[] | undefined {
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
  const files = (value as { files?: unknown }).files;
  if (!Array.isArray(files)) return undefined;
  const list: { path: string; sha256: string }[] = [];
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
  return list;
}

/**
 * The install check (ADR-0004 gf-arch24 item 2, gf-arch35; ADR-0005 gf-arch26):
 * INSTALL_DRIFT findings, and the listed paths whose bytes are unchanged.
 */
function checkInstall(root: string): {
  findings: Finding[];
  ignored: Set<string>;
} {
  const ignored = new Set<string>();
  const read = readBookFile(root, INSTALL_FILE, BOOK_FILE_MAX_BYTES);
  if (!read.ok) {
    if (read.reason === "missing") return { findings: [], ignored };
    const message =
      read.reason === "too-large"
        ? `the install file is larger than ${BOOK_FILE_MAX_BYTES} bytes`
        : read.reason === "not-regular"
          ? "the install file is not a regular file"
          : `the install file cannot be read (${read.errno ?? "UNKNOWN"})`;
    return { findings: [drift(INSTALL_FILE, message)], ignored };
  }
  const list = installList(read.bytes);
  if (list === undefined) {
    return {
      findings: [
        drift(INSTALL_FILE, "the install file is not a valid install list"),
      ],
      ignored,
    };
  }
  const findings: Finding[] = [];
  let refused = false;
  for (const { path, sha256 } of list) {
    // A path failing the writer's spelling rules is never read (item 2).
    if (spellingFault(path) !== undefined) {
      refused = true;
      continue;
    }
    const hashed = hashBookFile(root, path);
    if (hashed.ok && hashed.sha256 === `sha256:${sha256}`) ignored.add(path);
    else if (hashed.ok)
      findings.push(
        drift(path, "the installed file differs from the install list"),
      );
    else if (hashed.reason === "missing")
      findings.push(drift(path, "the installed file is missing"));
    else if (hashed.reason === "not-regular")
      findings.push(drift(path, "the installed file is not a regular file"));
    else
      findings.push(
        drift(
          path,
          `the installed file cannot be read (${hashed.errno ?? "UNKNOWN"})`,
        ),
      );
  }
  if (refused) {
    findings.push(
      drift(INSTALL_FILE, "the install file lists a path the core refuses"),
    );
  }
  return { findings, ignored };
}

function uncommitted(file: string): Finding {
  return {
    code: "UNCOMMITTED",
    message: "the ledgered state of this path is not in git HEAD",
    file,
    hint: UNCOMMITTED_HINT,
    blocking: false,
  };
}

export interface OutOfBandScan {
  head: HeadState;
  /** A git read failed or timed out; rule f was skipped. */
  gitFailed: boolean;
  /** The intact chain's entries, or null when CHAIN_BROKEN was found. */
  chain: { entries: LedgerEntry[] } | null;
  /** CHAIN_BROKEN first, then every other finding (INSTALL_DRIFT included) by orderFindings. */
  findings: Finding[];
}

/**
 * The doctor scan that doctor, step 2a, the read-side hook and `ledger adopt`
 * share (ADR-0004 gf-arch24 and gf-arch52; ADR-0011 gf-arch24). No config
 * check and no UNCOMMITTED. Reads only; never throws on book content. `slack`
 * is rule f's threshold (step 5).
 */
export function outOfBandScan(
  root: string,
  slack: number = HEAD_LEDGER_SLACK_BYTES,
): OutOfBandScan {
  // 1. git: HEAD's state.
  const head = headState(root);
  let gitFailed = head.state === "failed";
  // 2. The ledger. ADR-0004 gf-arch32: it keeps no bound, because it grows by
  // design, so the largest bound the reader takes is passed. Read before HEAD's
  // ledger, because the prefix proof needs its bytes.
  const ledger = readBookFile(root, LEDGER_FILE, Number.MAX_SAFE_INTEGER);
  // 3. Rule f (gf-arch52). A2: a ledger the read could not return counts as
  // 0 bytes here; the scan reports it first.
  let headBytes: Uint8Array | null | "too-short" = null;
  if (head.state === "commit") {
    const disk = ledger.ok ? ledger.bytes : new Uint8Array();
    const at = headLedger(root, disk, slack);
    if (at.state === "blob") headBytes = at.bytes;
    else if (at.state === "too-short") headBytes = "too-short";
    else if (at.state === "failed") gitFailed = true;
  }
  // 4. The install list, then the scan.
  const install = checkInstall(root);
  const scan = scanBook(root, {
    ledger,
    headBytes,
    installIgnored: install.ignored,
  });
  const findings = [
    ...scan.findings.filter((f) => f.code === "CHAIN_BROKEN"),
    ...orderFindings([
      ...scan.findings.filter((f) => f.code !== "CHAIN_BROKEN"),
      ...install.findings,
    ]),
  ];
  return { head: head.state, gitFailed, chain: scan.chain, findings };
}

/** Diagnoses the book at `root`. Takes no lock, writes nothing, never throws on book content. */
export function doctor(root: string): DoctorResult {
  // 1. The shared scan: git, the ledger, rule f, the install list.
  const scan = outOfBandScan(root);
  let gitFailed = scan.gitFailed;
  // 2. The config, through the book read.
  const config = readConfig(root);
  const configFindings = config.result.ok ? [] : config.result.errors;
  const chainFindings = scan.findings.filter((f) => f.code === "CHAIN_BROKEN");
  const rest = scan.findings.filter((f) => f.code !== "CHAIN_BROKEN");
  // 3. UNCOMMITTED: only on an intact chain, under autocommit, when git can read.
  const state = scan.chain === null ? null : replay(scan.chain.entries);
  if (state !== null && config.autocommit && !gitFailed) {
    const pass: Finding[] = [];
    for (const file of [...state.keys()].sort(byCodeUnit)) {
      const want = state.get(file);
      if (want === undefined) continue;
      if (scan.head === "unborn") {
        if (want.op === "write") pass.push(uncommitted(file));
        continue;
      }
      // A delete goes through headDeleteState, as step 5's check does
      // (ADR-0004 cap-060-arch), so the two tests cannot drift.
      const blob = want.op === "write" ? headBlob(root, file) : undefined;
      const deleted =
        want.op === "delete" ? headDeleteState(root, file, state) : undefined;
      if (blob?.state === "failed" || deleted === "failed") {
        gitFailed = true; // the pass ends; its findings are dropped
        pass.length = 0;
        break;
      }
      const same =
        blob === undefined
          ? deleted === "clear"
          : blob.state === "blob" && bareSha256(blob.bytes) === want.sha256;
      if (!same) pass.push(uncommitted(file));
    }
    rest.push(...pass);
  }
  // 4. The result, in item 6's order; `blocking` and `raw` are dropped.
  const errors: Problem<ErrorCode>[] = [
    ...(gitFailed ? [GIT_FAILED] : []),
    ...chainFindings.map(stripFinding),
    ...configFindings,
    ...orderFindings(rest).map(stripFinding),
  ];
  const paths =
    state === null
      ? null
      : [...state.values()].filter((s) => s.op === "write").length;
  return {
    errors,
    data: {
      entries: scan.chain === null ? null : scan.chain.entries.length,
      paths,
    },
  };
}
