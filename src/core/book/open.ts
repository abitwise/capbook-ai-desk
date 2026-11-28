// The book check (ADR-0026 NOT_A_BOOK): a directory is a book when
// `.capdesk/ledger.jsonl` is a regular file. No upward search (ADR-0007).
import { statSync } from "node:fs";
import path from "node:path";
import type { Errors } from "../result.js";
import { LEDGER_FILE } from "./paths.js";

/** NOT_A_BOOK naming `dir` (the caller's own argv), or undefined for a book. */
export function notABook(dir: string): Errors | undefined {
  let isBook = false;
  try {
    isBook = statSync(path.join(dir, LEDGER_FILE)).isFile();
  } catch {
    // missing dir or ledger: not a book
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
