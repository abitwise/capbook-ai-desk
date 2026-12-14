// `ledger adopt`'s path check (ADR-0011 gf-arch52 Q3; ADR-0026 gf-arch52): one
// check over every argv path, at most one error per distinct path, in path order
// with byCodeUnit. Any refused path means nothing is adopted. An argv path is
// compared with each finding's `file` code unit for code unit. The bytes read
// are strategy.md's (rule 6), the config bytes the config check already read
// (rule 7), and for a prices class path (CAP-086, adopt-prices.ts) its bytes at
// stage 2, the master at stage 5 and HEAD's blob at stage 6. Rule 5 lets a
// strategy.md with OWNER_EDIT or FILE_UNTRACKED (proposal A, ADR-0011
// gf-arch64) through to rule 6. Every message and hint is fixed ASCII text
// copied from the ADR's rows: no path text and no file byte (NFR-14).
import type { ErrorCode } from "../codes.js";
import { INSTRUMENTS_FILE } from "../instruments/master.js";
import { byCodeUnit } from "../model/order.js";
import type { Problem } from "../result.js";
import { checkPricesPath, isPricesDate, masterLookup } from "./adopt-prices.js";
import type { ApprovalItem } from "./approval.js";
import { CONFIG_FILE } from "./config.js";
import { INPUT_FILE_MAX_BYTES } from "./input-file.js";
import { bareSha256 } from "./ledger.js";
import { readBookFile, VERSION_FILE_MAX_BYTES } from "./read.js";
import type { Finding } from "./scan.js";

const STRATEGY = "strategy.md";

/** A NOT_ADOPTABLE row: its fixed message and hint (ADR-0011 gf-arch52). */
interface Row {
  message: string;
  hint: string;
}

export const ADOPT_ROWS = {
  deletion: {
    message: "a deletion cannot be adopted",
    hint: "restore the file from git, then run the command again",
  },
  storedVersion: {
    message: "a stored version cannot be adopted",
    hint: "restore it from git, or remove it if it is new; a new version comes only from its capdesk command",
  },
  import: {
    message: "an imported file cannot be adopted",
    hint: "restore it from git, or remove it if it is new; imports come only from capdesk positions import",
  },
  policy: {
    message: "policy.yaml cannot be adopted",
    hint: "restore it from git, or move it out of the book if it is new; change the policy with capdesk policy set",
  },
  master: {
    message: "instruments.yaml cannot be adopted",
    hint: "restore it from git; change the master with capdesk instruments set",
  },
  coreFile: {
    message: "this file is maintained by the core and cannot be adopted",
    hint: "restore it from git, or remove it if it is new and no capdesk process is running",
  },
  record: {
    message: "a report or run record cannot be adopted",
    hint: "restore it from git, or remove it if it is new; reports and run records come only from capdesk commands",
  },
  other: {
    message: "this path cannot be adopted",
    hint: "restore it from git, or move it out of the book",
  },
  interim: {
    message: "adopting mapping files is not supported in this version",
    hint: "restore it from git, or move it out of the book, then run the command again",
  },
  notRegular: {
    message: "strategy.md is not a regular file that can be read",
    hint: "restore it from git, or move it out of the book if it is new, then run the command again",
  },
  tooLarge: {
    message: `strategy.md is larger than ${String(INPUT_FILE_MAX_BYTES)} bytes`,
    hint: `the limit is ${String(INPUT_FILE_MAX_BYTES)} bytes (1 MiB); shorten it, or restore it from git`,
  },
  encoding: {
    message: "strategy.md is not valid UTF-8",
    hint: "save it as UTF-8, or restore it from git, then run the command again",
  },
} as const satisfies Record<string, Row>;

/** ADR-0026: a path with no pending finding. */
export const NOTHING_TO_ADOPT_TEXT: Row = {
  message: "there is no pending change at this path to adopt",
  hint: "run capdesk doctor to list the pending changes",
};

const PRICES = /^prices\/[0-9]{4}-[0-9]{2}-[0-9]{2}\.yaml$/;
const MAPPINGS = /^imports\/mappings\/[^/]+\.yaml$/;

/** An adoptable class, matched by shape. */
export type AdoptClass = "strategy" | "config" | "prices" | "mappings";

/**
 * The class of `p` by shape (rule 3), or undefined outside the four classes.
 * The one definition: doctor's hint choice (scan.ts) uses it too, so the two
 * cannot drift (ADR-0011 gf-arch58).
 */
export function adoptClass(p: string): AdoptClass | undefined {
  if (p === STRATEGY) return "strategy";
  if (p === CONFIG_FILE) return "config";
  if (PRICES.test(p)) return "prices";
  if (MAPPINGS.test(p)) return "mappings";
  return undefined;
}

/** The class row of a path outside the four adoptable classes (rule 3). */
function classRow(p: string): Row {
  if (p.startsWith("policy/") || p.startsWith("positions/")) {
    return ADOPT_ROWS.storedVersion;
  }
  if (p.startsWith("imports/")) return ADOPT_ROWS.import;
  if (p === "policy.yaml") return ADOPT_ROWS.policy;
  if (p === INSTRUMENTS_FILE) return ADOPT_ROWS.master;
  if (p === "unknowns.yaml" || p.startsWith(".capdesk/")) {
    return ADOPT_ROWS.coreFile;
  }
  if (p.startsWith("reports/") || p.startsWith("runs/")) {
    return ADOPT_ROWS.record;
  }
  return ADOPT_ROWS.other;
}

function refused(file: string, row: Row): Problem<ErrorCode> {
  return { code: "NOT_ADOPTABLE", message: row.message, file, hint: row.hint };
}

export type AdoptCheck =
  | { ok: true; changes: Map<string, Uint8Array>; items: ApprovalItem[] }
  | {
      ok: false;
      errors: [Problem<ErrorCode>, ...Problem<ErrorCode>[]];
    };

/** The prices class inputs (CAP-086); each has a default. */
export interface AdoptInputs {
  /**
   * Each ledgered path's bare-hex sha256, from the intact chain. The default is
   * empty, so a FILE_MODIFIED prices path fails closed at stage 6.
   */
  recorded: ReadonlyMap<string, string>;
  /** The prices read bound, on disk and for HEAD's blob. */
  maxBytes: number;
}

/**
 * The path check over `paths` (argv, possibly repeated) given the step 2a
 * scan's findings on an intact chain and the bytes the config check read.
 * `UNCOMMITTED` and `INSTALL_DRIFT` are not pending findings here.
 */
export function checkAdoptPaths(
  root: string,
  paths: readonly string[],
  findings: readonly Finding[],
  configBytes: Uint8Array,
  inputs: Partial<AdoptInputs> = {},
): AdoptCheck {
  const errors: Problem<ErrorCode>[] = [];
  const changes = new Map<string, Uint8Array>();
  const unique = [...new Set(paths)].sort(byCodeUnit);
  const prices = {
    root,
    maxBytes: inputs.maxBytes ?? VERSION_FILE_MAX_BYTES,
    recorded: inputs.recorded ?? new Map<string, string>(),
    master: masterLookup(root, findings),
  };
  // The one master fault, whichever prices paths needed it (gf-arch53).
  let masterFault: Problem<ErrorCode> | undefined;
  for (const p of unique) {
    const codes = findings
      .filter(
        (f) =>
          f.file === p &&
          f.code !== "INSTALL_DRIFT" &&
          f.code !== "UNCOMMITTED",
      )
      .map((f) => f.code);
    // 1. No finding.
    if (codes.length === 0) {
      errors.push({
        code: "NOTHING_TO_ADOPT",
        file: p,
        ...NOTHING_TO_ADOPT_TEXT,
      });
      continue;
    }
    // 2. A deletion.
    if (codes.includes("FILE_MISSING")) {
      errors.push(refused(p, ADOPT_ROWS.deletion));
      continue;
    }
    // 3. Outside the four classes, matched by shape.
    const cls = adoptClass(p);
    if (cls === undefined) {
      errors.push(refused(p, classRow(p)));
      continue;
    }
    const isStrategy = cls === "strategy";
    const isConfig = cls === "config";
    // 4. Mappings: the B1 interim (CAP-089 builds their check). Prices: the
    // class stages (CAP-086); stage 1, the filename date, reads nothing.
    if (cls === "mappings") {
      errors.push(refused(p, ADOPT_ROWS.interim));
      continue;
    }
    if (cls === "prices") {
      if (!isPricesDate(p)) {
        errors.push(refused(p, ADOPT_ROWS.other));
        continue;
      }
      const got = checkPricesPath(p, codes.includes("FILE_MODIFIED"), prices);
      if (got.ok) changes.set(p, got.bytes);
      else if ("master" in got) masterFault ??= got.master;
      else errors.push(got.error);
      continue;
    }
    // 5. A finding the class does not adopt. An untracked strategy.md goes on
    // to rule 6 (proposal A); a FILE_MODIFIED one is not a regular file.
    if (
      isStrategy &&
      codes.some((c) => c !== "OWNER_EDIT" && c !== "FILE_UNTRACKED")
    ) {
      errors.push(refused(p, ADOPT_ROWS.notRegular));
      continue;
    }
    if (isConfig && codes.some((c) => c !== "FILE_MODIFIED")) {
      errors.push(refused(p, ADOPT_ROWS.coreFile));
      continue;
    }
    // 7. The config: the bytes the config check read and validated.
    if (isConfig) {
      changes.set(p, configBytes);
      continue;
    }
    // 6. strategy.md: one bounded book read, then a fatal UTF-8 decode.
    const read = readBookFile(root, STRATEGY, INPUT_FILE_MAX_BYTES);
    if (!read.ok) {
      if (read.reason === "too-large") {
        errors.push(refused(p, ADOPT_ROWS.tooLarge));
      } else {
        const errno = read.errno === undefined ? "" : ` (${read.errno})`;
        errors.push(
          refused(p, {
            message: `${ADOPT_ROWS.notRegular.message}${errno}`,
            hint: ADOPT_ROWS.notRegular.hint,
          }),
        );
      }
      continue;
    }
    try {
      new TextDecoder("utf-8", { fatal: true }).decode(read.bytes);
    } catch {
      errors.push(refused(p, ADOPT_ROWS.encoding));
      continue;
    }
    changes.set(p, read.bytes);
  }
  // Listed once; an argv instruments.yaml has its own row instead.
  if (masterFault !== undefined && !unique.includes(INSTRUMENTS_FILE)) {
    errors.push(masterFault);
    errors.sort((a, b) => byCodeUnit(a.file ?? "", b.file ?? ""));
  }
  const [first, ...rest] = errors;
  if (first !== undefined) return { ok: false, errors: [first, ...rest] };
  const items: ApprovalItem[] = [...changes].map(([p, bytes]) => ({
    kind: "adopt",
    id: `${p}@sha256:${bareSha256(bytes)}`,
  }));
  return { ok: true, changes, items };
}
