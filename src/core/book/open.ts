// The book check (ADR-0026 NOT_A_BOOK): a directory is a book when `.capdesk`
// is a real directory and `.capdesk/ledger.jsonl` is a regular file, both read
// with lstat, so neither may be a symbolic link (NFR-14: the writer's fixed
// paths are never followed out of the book). The book root itself may be a
// symlink. No upward search (ADR-0007).
import { lstatSync } from "node:fs";
import path from "node:path";
import type { Errors } from "../result.js";
import { LEDGER_FILE } from "./paths.js";
import { errnoOf } from "./read.js";

const BOOK_DIR = path.posix.dirname(LEDGER_FILE);

/**
 * The refusal both forms of the book check give (ADR-0026 gf-arch53). An
 * absence (no errno, ENOENT, ENOTDIR, or an entry of the wrong type) is
 * `not a book: <dir>`. Any other lstat failure names its errno and does not
 * send the owner to `init`. No text from Node's error is used (NFR-14).
 */
function refusal(dir: string, errno?: string): Errors {
  if (errno === undefined || errno === "ENOENT" || errno === "ENOTDIR") {
    return [
      {
        code: "NOT_A_BOOK",
        message: `not a book: ${dir}`,
        hint: "run capdesk init there, or pass --book <dir>",
      },
    ];
  }
  return [
    {
      code: "NOT_A_BOOK",
      message: `cannot check for a book (${errno}): ${dir}`,
      hint: "check that the directory and its .capdesk folder can be searched, then run the command again",
    },
  ];
}

/** NOT_A_BOOK naming `dir` (the caller's own argv), or undefined for a book. */
export function notABook(dir: string): Errors | undefined {
  try {
    if (!lstatSync(path.join(dir, BOOK_DIR)).isDirectory()) return refusal(dir);
    if (!lstatSync(path.join(dir, LEDGER_FILE)).isFile()) return refusal(dir);
  } catch (err) {
    // A failed lstat of .capdesk or the ledger (ADR-0026 gf-arch53).
    return refusal(dir, errnoOf(err));
  }
  return undefined;
}

/**
 * doctor's form of the book check (ADR-0026 gf-arch26, CAP-008 R1): NOT_A_BOOK
 * unless lstat of `<dir>/.capdesk/ledger.jsonl` succeeds, whatever its type, a
 * dangling link included. doctor then reports a ledger that is not a regular
 * file in a real `.capdesk` as CHAIN_BROKEN. Only metadata is read.
 */
export function notABookEntry(dir: string): Errors | undefined {
  try {
    lstatSync(path.join(dir, LEDGER_FILE));
    return undefined;
  } catch (err) {
    // Same message and hint as notABook (ADR-0026 gf-arch53).
    return refusal(dir, errnoOf(err));
  }
}
