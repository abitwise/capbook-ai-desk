// The adapter writer (CAP-041; ADR-0005 rules 2 and 5, ADR-0036 decision 5): the
// target check, then every check on the generated files and the files already in
// the book, before applyInstall writes anything. Messages are fixed text.
import { lstatSync, realpathSync, statSync } from "node:fs";
import path from "node:path";
import type { ErrorCode, WarningCode } from "../codes.js";
import { byCodeUnit } from "../model/order.js";
import type { Errors, Problem } from "../result.js";
import { BOOK_FILE_MAX_BYTES } from "./config.js";
import {
  INSTALL_FILE,
  installRecordBytes,
  readInstallRecord,
  type InstalledFile,
} from "./install.js";
import { bareSha256 } from "./ledger.js";
import { pathProblems } from "./paths.js";
import {
  hashBookFile,
  readBookFile,
  type HashBookFileResult,
  type ReadBookFileResult,
} from "./read.js";
import {
  applyInstall,
  type ChangeSet,
  type Install,
  type WriteContext,
} from "./writer.js";

const BEGIN = "<!-- capdesk:begin adapter -->";
const END = "<!-- capdesk:end adapter -->";
/** The owner may write in these outside the markers (ADR-0005 rule 5). */
const MARKER_FILES: ReadonlySet<string> = new Set(["AGENTS.md", "CLAUDE.md"]);

const MOVE_HINT = "move the file out of the book and run the command again";
const RECORD_HINT =
  "move the file out of the book, or restore it from git if it was changed, and run the command again";

function conflict(
  file: string,
  message: string,
  hint = MOVE_HINT,
): Problem<ErrorCode> {
  return { code: "ADAPTER_FILE_CONFLICT", message, file, hint };
}

const NOT_OURS = "the file is present and was not written by capdesk";
const CHANGED = "the file was changed since capdesk wrote it";

/**
 * "dir", "file" or undefined, through links. shortcut: any errno counts as
 * absent, upgrade if an ancestor that cannot be searched must be reported.
 */
function kindOf(p: string): "dir" | "file" | undefined {
  try {
    const st = statSync(p);
    return st.isDirectory() ? "dir" : st.isFile() ? "file" : undefined;
  } catch {
    return undefined;
  }
}

/**
 * ADR-0005 rule 2, on the real path of the book and every ancestor: refused when
 * one holds both a `.grugops/` directory and `.git` (a directory, or a file as in
 * a worktree), naming the nearest; a warning for each AGENTS.md or CLAUDE.md
 * above the book, nearest first.
 */
function checkTarget(root: string): {
  errors: Errors | undefined;
  warnings: Problem<WarningCode>[];
} {
  const real = realpathSync(root);
  const warnings: Problem<WarningCode>[] = [];
  let refused: string | undefined;
  for (let dir = real; ; dir = path.dirname(dir)) {
    if (
      refused === undefined &&
      kindOf(path.join(dir, ".grugops")) === "dir" &&
      kindOf(path.join(dir, ".git")) !== undefined
    ) {
      refused = dir;
    }
    if (dir !== real) {
      for (const name of MARKER_FILES) {
        const file = path.join(dir, name);
        if (kindOf(file) !== "file") continue;
        warnings.push({
          code: "ADAPTER_ANCESTOR_FILE",
          message:
            "a directory above the book holds an agent instruction file that the harness may load",
          file,
          hint: "make the book in a directory with no such file above it, or leave it if you want it loaded",
        });
      }
    }
    if (path.dirname(dir) === dir) break;
  }
  const errors: Errors | undefined =
    refused === undefined
      ? undefined
      : [
          {
            code: "ADAPTER_TARGET_REFUSED",
            message:
              "the book is inside a directory that holds both .grugops and .git",
            file: refused,
            hint: "make the book in a directory outside any grugops-governed repository",
          },
        ];
  return { errors, warnings };
}

/**
 * `old` with the adapter section put in: the marked lines replaced, or the
 * section appended when no marker line is present. Undefined for any other
 * marker state. latin1 maps each byte to one character, so every byte outside
 * the markers is kept.
 */
function merge(old: Uint8Array, text: string): Uint8Array | undefined {
  const inside = text.startsWith(BEGIN) ? text : `${BEGIN}\n${text}${END}\n`;
  const section = Buffer.from(inside, "utf8").toString("latin1");
  const was = Buffer.from(old).toString("latin1");
  const lines = was.split("\n");
  const at = (marker: string) =>
    lines.flatMap((l, i) => (l === marker || l === `${marker}\r` ? [i] : []));
  const [begin, ...begins] = at(BEGIN);
  const [end, ...ends] = at(END);
  if (begin === undefined && end === undefined) {
    const gap = was === "" || was.endsWith("\n") ? "" : "\n";
    return Buffer.from(was + gap + section, "latin1");
  }
  if (
    begin === undefined ||
    end === undefined ||
    begins.length > 0 ||
    ends.length > 0 ||
    end < begin
  ) {
    return undefined;
  }
  // The section without its final LF: the line break after the end line stays.
  lines.splice(begin, end - begin + 1, section.slice(0, -1));
  return Buffer.from(lines.join("\n"), "latin1");
}

type Found =
  | { state: "absent" }
  | { state: "present"; sha256: string; bytes?: Uint8Array }
  | { state: "refused"; message: string };

/** What is at a path that passed pathProblems. A marker file's bytes are read, bounded. */
function inspect(root: string, p: string): Found {
  const read: ReadBookFileResult | HashBookFileResult = MARKER_FILES.has(p)
    ? readBookFile(root, p, BOOK_FILE_MAX_BYTES)
    : hashBookFile(root, p);
  if (read.ok) {
    const sha256 = read.sha256.slice("sha256:".length);
    return {
      state: "present",
      sha256,
      ...("bytes" in read ? { bytes: read.bytes as Uint8Array } : {}),
    };
  }
  switch (read.reason) {
    case "missing":
      // On a case-folding disk the path can name a file listed under another
      // spelling, which a write would replace.
      return lstatSync(path.join(root, p), { throwIfNoEntry: false }) ===
        undefined
        ? { state: "absent" }
        : { state: "refused", message: NOT_OURS };
    case "too-large":
      return {
        state: "refused",
        message: `the file is larger than ${BOOK_FILE_MAX_BYTES} bytes`,
      };
    case "not-regular":
      return { state: "refused", message: "the path is not a regular file" };
    case "unreadable":
      return {
        state: "refused",
        message: `the file cannot be read (${read.errno ?? "UNKNOWN"})`,
      };
  }
}

/**
 * The install record the core may trust, or its one conflict. An absent record
 * lists nothing, whether or not the ledger holds it. `adapter generate` runs no
 * out-of-band scan, so a present record counts only when its bytes are the ones
 * the ledger holds: a hand-added entry could otherwise make the core delete a file.
 */
function trustedRecord(
  root: string,
  recorded: ReadonlyMap<string, string>,
): { files: InstalledFile[]; sha256: string | undefined } | { errors: Errors } {
  const record = readInstallRecord(root);
  if (!record.ok && record.reason === "missing") {
    return { files: [], sha256: undefined };
  }
  if (record.ok && record.sha256 === recorded.get(INSTALL_FILE)) return record;
  return {
    errors: [
      conflict(
        INSTALL_FILE,
        "the install record is not a valid record written by capdesk",
        RECORD_HINT,
      ),
    ],
  };
}

export interface InstallInput {
  /** The `--harness` value, recorded as given. */
  harness: string;
  /** The package version; the kit it ships has the same one (ADR-0036 decision 7). */
  coreVersion: string;
  /** The generated file set (book path to text), or why there is none. */
  generate(): ReadonlyMap<string, string> | { errors: Errors };
}

export type InstallResult =
  | {
      ok: true;
      written: string[];
      removed: string[];
      warnings: Problem<WarningCode>[];
    }
  | { ok: false; errors: Errors; warnings: Problem<WarningCode>[] };

function nonEmpty(list: Problem<ErrorCode>[]): Errors | undefined {
  const [first, ...rest] = list;
  return first === undefined ? undefined : [first, ...rest];
}

/** The checks of ADR-0036 decision 5, then what to write; null when nothing differs. */
function plan(
  root: string,
  input: InstallInput,
  recorded: ReadonlyMap<string, string>,
): { errors: Errors } | { install: Install | null } {
  const generated = input.generate();
  if ("errors" in generated) return generated;
  const refused = nonEmpty(
    pathProblems(root, [...generated.keys()].sort(byCodeUnit)),
  );
  if (refused) return { errors: refused };
  const record = trustedRecord(root, recorded);
  if ("errors" in record) return record;
  const listed = new Map(record.files.map((f) => [f.path, f.sha256]));
  const stale = [...listed.keys()].filter((p) => !generated.has(p));
  const refusedStale = nonEmpty(pathProblems(root, stale));
  if (refusedStale) return { errors: refusedStale };

  const conflicts: Problem<ErrorCode>[] = [];
  const files: ChangeSet = new Map();
  const clear: string[] = [];
  const list: InstalledFile[] = [];
  for (const p of [...generated.keys(), ...stale]) {
    if (recorded.has(p)) {
      conflicts.push(conflict(p, "the path is recorded in the book's ledger"));
      continue;
    }
    const found = inspect(root, p);
    if (found.state === "refused") {
      conflicts.push(conflict(p, found.message));
      continue;
    }
    const sha256 = found.state === "present" ? found.sha256 : undefined;
    const ours = sha256 !== undefined && listed.get(p) === sha256;
    const text = generated.get(p);
    let bytes: Uint8Array | null =
      text === undefined ? null : new TextEncoder().encode(text);
    if (found.state === "present" && found.bytes && text !== undefined) {
      // A listed, unchanged file with no marker is the core's as a whole: the
      // CLAUDE.md it made where there was none.
      if (!ours || Buffer.from(found.bytes).includes(BEGIN)) {
        const merged = merge(found.bytes, text);
        if (merged === undefined) {
          conflicts.push(
            conflict(
              p,
              "the adapter markers are not one begin line followed by one end line",
            ),
          );
          continue;
        }
        if (merged.length > BOOK_FILE_MAX_BYTES) {
          conflicts.push(
            conflict(
              p,
              `the file with the adapter section would be larger than ${BOOK_FILE_MAX_BYTES} bytes`,
            ),
          );
          continue;
        }
        bytes = merged;
      }
    } else if (sha256 !== undefined && !ours) {
      conflicts.push(conflict(p, listed.has(p) ? CHANGED : NOT_OURS));
      continue;
    }
    if (bytes === null) {
      if (sha256 !== undefined) {
        files.set(p, null);
        clear.push(p);
      }
      continue;
    }
    const next = bareSha256(bytes);
    list.push({ path: p, sha256: next });
    if (next === sha256) continue;
    files.set(p, bytes);
    // A marker file is never cleared: it can hold the owner's text.
    if (sha256 !== undefined && !MARKER_FILES.has(p)) clear.push(p);
  }
  const errors = nonEmpty(
    conflicts.sort((a, b) => byCodeUnit(a.file ?? "", b.file ?? "")),
  );
  if (errors) return { errors };
  const built = installRecordBytes({
    core_version: input.coreVersion,
    files: list,
    harness: input.harness,
    kit_version: input.coreVersion,
  });
  if (!built.ok) return built;
  return files.size === 0 && bareSha256(built.bytes) === record.sha256
    ? { install: null }
    : { install: { record: built.bytes, files, clear } };
}

/**
 * Installs the generated files into the book under the lock. `written` holds the
 * install record too, whenever it is rewritten; both lists are sorted.
 */
export function installAdapter(
  root: string,
  ctx: WriteContext,
  input: InstallInput,
): InstallResult {
  let changes: ChangeSet = new Map();
  const result = applyInstall(root, ctx, (recorded) => {
    const { errors, warnings } = checkTarget(root);
    if (errors) return { errors, warnings };
    const planned = plan(root, input, recorded);
    if ("install" in planned && planned.install !== null) {
      const { record, files } = planned.install;
      changes = new Map([...files, [INSTALL_FILE, record]]);
    }
    return { ...planned, warnings };
  });
  if (!result.ok) return result;
  const paths = (removed: boolean) =>
    [...changes]
      .filter(([, bytes]) => (bytes === null) === removed)
      .map(([p]) => p)
      .sort(byCodeUnit);
  return {
    ok: true,
    written: paths(false),
    removed: paths(true),
    warnings: result.warnings,
  };
}
