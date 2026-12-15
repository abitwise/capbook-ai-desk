// `capdesk init` (ADR-0006 layout, ADR-0020 config, ADR-0026 refusals). Check
// order (plan Q4): PROFILE_DENIED, DISPATCH_SETTING_INVALID, BOOK_EXISTS,
// INIT_TARGET_NOT_EMPTY; nothing is written before all of them pass. A target
// that cannot be searched or listed is INIT_TARGET_NOT_EMPTY too (gf-arch55).
import { lstatSync, mkdirSync, readdirSync, statSync } from "node:fs";
import path from "node:path";
import type { WarningCode } from "../codes.js";
import { byCodeUnit } from "../model/order.js";
import { stringifyBook } from "../model/yaml.js";
import type { Errors, Problem } from "../result.js";
import {
  configYaml,
  DISPATCH_HINT,
  DISPATCH_VALUES,
  type Dispatch,
} from "./config.js";
import { gitInit, hasHistory } from "./git.js";
import { releaseLock, takeLock } from "./lock.js";
import { errnoOf } from "./read.js";
import { profileDenied, writeChangeSet, type Profile } from "./writer.js";

export interface InitOptions {
  /** Absolute target directory. */
  book: string;
  /** The --dispatch value as given; undefined means `auto`. */
  dispatch: string | undefined;
  profile: Profile;
  now: string;
  pid: number;
  host: string;
}

export type InitResult =
  | {
      ok: true;
      data: { book: string; dispatch: Dispatch };
      warnings: Problem<WarningCode>[];
    }
  | {
      ok: false;
      errors: Errors;
      data: { entries?: string[] };
      warnings: Problem<WarningCode>[];
    };

// Plan Q1: the ledgered files init writes. Content files with no valid empty
// form (strategy.md, policy.yaml, ...) and the ADR-0005 install files are left
// to the commands that own them.
function genesisFiles(dispatch: Dispatch): Map<string, Uint8Array> {
  const text = new TextEncoder();
  return new Map(
    [
      [".capdesk/config.yaml", configYaml(dispatch)],
      // Plan Q2: no heads yet; CAP-010 and CAP-015 set them.
      [".capdesk/state.yaml", stringifyBook({ policy: null, positions: null })],
      [".gitattributes", "* -text\n"],
      [".gitignore", ".capdesk/scratch/\n.capdesk/lock\n"],
      ["instruments.yaml", stringifyBook([])],
      ["unknowns.yaml", stringifyBook([])],
    ].map(([p, s]) => [p as string, text.encode(s)]),
  );
}

// Created empty and not ledgered (git does not track empty directories).
const EMPTY_DIRS = [
  ".capdesk/scratch",
  "imports/mappings",
  "policy",
  "positions",
  "prices",
  "reports",
  "runs",
];

function refuse(errors: Errors, entries?: string[]): InitResult {
  return {
    ok: false,
    errors,
    data: entries === undefined ? {} : { entries },
    warnings: [],
  };
}

function bookExists(book: string): InitResult {
  return refuse([
    {
      code: "BOOK_EXISTS",
      message: `a book already exists in ${book}`,
      hint: "pass --book <dir> with an empty directory",
    },
  ]);
}

// ADR-0026 gf-arch55: the target exists but cannot be checked or listed.
function cannotCheck(book: string, err: unknown): InitResult {
  return refuse(
    [
      {
        code: "INIT_TARGET_NOT_EMPTY",
        message: `cannot check the target directory (${errnoOf(err)}): ${book}`,
        hint: "check that the directory can be read and searched, then run the command again",
      },
    ],
    [],
  );
}

function isDir(p: string): boolean | undefined {
  try {
    return statSync(p).isDirectory();
  } catch {
    return undefined; // missing
  }
}

function exists(p: string): boolean {
  try {
    lstatSync(p);
    return true;
  } catch {
    return false;
  }
}

/** Checks the target, then creates the book and its genesis entry and commit. */
export function initBook(opts: InitOptions): InitResult {
  const { book } = opts;
  const denied = profileDenied(opts.profile);
  if (denied) return refuse(denied);
  const dispatch = DISPATCH_VALUES.find((v) => v === (opts.dispatch ?? "auto"));
  if (dispatch === undefined) {
    return refuse([
      {
        code: "DISPATCH_SETTING_INVALID",
        message: "--dispatch is not an allowed value",
        field: "dispatch",
        hint: DISPATCH_HINT,
      },
    ]);
  }
  const dir = isDir(book);
  if (dir === false) {
    // Plan Q5: a target that is not a directory.
    return refuse(
      [
        {
          code: "INIT_TARGET_NOT_EMPTY",
          message: `${book} is not a directory`,
        },
      ],
      [],
    );
  }
  if (dir === true) {
    try {
      lstatSync(path.join(book, ".capdesk"));
      return bookExists(book);
    } catch (err) {
      const errno = errnoOf(err);
      if (errno !== "ENOENT" && errno !== "ENOTDIR")
        return cannotCheck(book, err);
    }
    let names: string[];
    try {
      names = readdirSync(book);
    } catch (err) {
      return cannotCheck(book, err);
    }
    const entries = names.filter((name) => name !== ".git").sort(byCodeUnit);
    // QE gap 7 (ADR-0026 gf-arch21), pending the BA/PM scope reading: to accept
    // history, drop this line and the `history` parts below.
    const history = exists(path.join(book, ".git")) && hasHistory(book);
    if (entries.length > 0 || history) {
      const found = [
        ...(entries.length > 0
          ? [`${String(entries.length)} entries found`]
          : []),
        ...(history ? ["the git repository already has commits"] : []),
      ];
      return refuse(
        [
          {
            code: "INIT_TARGET_NOT_EMPTY",
            message: `${book} is not empty: ${found.join("; ")}`,
            hint: "run init in an empty directory or one holding only an empty git repository",
          },
        ],
        entries,
      );
    }
  }
  // Plan Q5: a missing target is created.
  mkdirSync(book, { recursive: true });
  // Re-plan F5: git first, so a git failure leaves no half-made book.
  const repo = gitInit(book);
  if (!repo.ok) return refuse(repo.errors);
  try {
    mkdirSync(path.join(book, ".capdesk"));
  } catch (err) {
    if ((err as { code?: unknown }).code === "EEXIST") return bookExists(book);
    throw err;
  }
  const locked = takeLock(book, opts.host, opts.pid);
  if (!locked.ok) return refuse(locked.errors);
  try {
    for (const d of EMPTY_DIRS)
      mkdirSync(path.join(book, d), { recursive: true });
    const ctx = {
      command: "init",
      profile: opts.profile,
      run: null,
      now: opts.now,
      pid: opts.pid,
      host: opts.host,
    };
    const written = writeChangeSet(book, ctx, genesisFiles(dispatch), true);
    if (!written.ok)
      return { ...refuse(written.errors), warnings: locked.warnings };
    return { ok: true, data: { book, dispatch }, warnings: locked.warnings };
  } finally {
    releaseLock(locked.lock);
  }
}
