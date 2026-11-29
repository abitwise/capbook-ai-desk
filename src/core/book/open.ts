// The book check (ADR-0026 NOT_A_BOOK): a directory is a book when `.capdesk`
// is a real directory and `.capdesk/ledger.jsonl` is a regular file, both read
// with lstat, so neither may be a symbolic link (NFR-14: the writer's fixed
// paths are never followed out of the book). The book root itself may be a
// symlink. No upward search (ADR-0007).
import { lstatSync } from "node:fs";
import path from "node:path";
import type { Errors } from "../result.js";
import { LEDGER_FILE } from "./paths.js";

const BOOK_DIR = path.posix.dirname(LEDGER_FILE);

/** NOT_A_BOOK naming `dir` (the caller's own argv), or undefined for a book. */
export function notABook(dir: string): Errors | undefined {
  let isBook = false;
  try {
    isBook =
      lstatSync(path.join(dir, BOOK_DIR)).isDirectory() &&
      lstatSync(path.join(dir, LEDGER_FILE)).isFile();
  } catch {
    // missing dir, .capdesk or ledger: not a book
  }
  if (isBook) return undefined;
  return [
    {
      code: "NOT_A_BOOK",
      message: `not a book: ${dir}`,
      hint: "run capdesk init there, or pass --book <dir>",
    },
  ];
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
  } catch {
    // Same message and hint as notABook.
    return [
      {
        code: "NOT_A_BOOK",
        message: `not a book: ${dir}`,
        hint: "run capdesk init there, or pass --book <dir>",
      },
    ];
  }
}
