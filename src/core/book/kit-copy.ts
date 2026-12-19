// The book's own copy of the kit, `.capdesk/kit/` (CAP-028; ADR-0005 rule 5,
// ADR-0030 decision 8): the text a pack quotes comes from the kit its `kit_version`
// names. Each file counts only when its bytes have the install record's hash.
// capdesk does not commit these files, so no hint here says to restore from git.
// Not in install.ts: that file is in a calibration test's import closure (ADR-0035).
import type { ErrorCode } from "../codes.js";
import type { Errors } from "../result.js";
import { BOOK_FILE_MAX_BYTES } from "./config.js";
import { bookKitVersion, readInstallRecord } from "./install.js";
import { readBookFile } from "./read.js";

const HINT_MOVE =
  "move the file out of the book if it is there, then run capdesk adapter generate --harness <h>";
const HINT_GENERATE =
  "run capdesk adapter generate --harness <h>; it writes the kit files again";
const STRICT = new TextDecoder("utf-8", { fatal: true, ignoreBOM: true });

const copyOf = (path: string) => `.capdesk/kit/${path}`;

/** A copy that matches the record and still breaks a kit rule. */
export const bookKitInvalid = (path: string): Errors => [
  {
    code: "KIT_INVALID",
    message: "the book's copy of the kit is not valid",
    file: copyOf(path),
    hint: HINT_GENERATE,
  },
];

/** Reads one kit file by its kit-relative path: a constant of the code, never book text. */
export type BookKitReader = (
  path: string,
) => { ok: true; value: string } | { ok: false; errors: Errors };

/** The reader of the book's kit copy, or null when the install record names no version. */
export function bookKit(root: string): BookKitReader | null {
  if (bookKitVersion(root) === null) return null;
  const record = readInstallRecord(root);
  const files = record.ok ? record.files : [];
  return (path) => {
    const file = copyOf(path);
    const refuse = (code: ErrorCode, message: string, hint = HINT_MOVE) => ({
      ok: false as const,
      errors: [{ code, message, file, hint }] satisfies Errors,
    });
    const listed = files.find((f) => f.path === file);
    if (listed === undefined) {
      return refuse(
        "FILE_MISSING",
        "the install record does not list this kit file",
      );
    }
    const read = readBookFile(root, file, BOOK_FILE_MAX_BYTES);
    if (!read.ok) {
      switch (read.reason) {
        case "missing":
          return refuse(
            "FILE_MISSING",
            "the book's kit file is missing",
            HINT_GENERATE,
          );
        case "not-regular":
          return refuse(
            "FILE_MODIFIED",
            "the book's kit file is not a regular file",
          );
        case "unreadable":
          return refuse(
            "FILE_MODIFIED",
            `the book's kit file cannot be read (${read.errno ?? "UNKNOWN"})`,
          );
        case "too-large": // The generator writes no file this large: changed.
      }
    }
    if (!read.ok || read.sha256 !== `sha256:${listed.sha256}`) {
      return refuse(
        "FILE_MODIFIED",
        "the book's kit file differs from the install record",
      );
    }
    try {
      return { ok: true, value: STRICT.decode(read.bytes) };
    } catch {
      return { ok: false, errors: bookKitInvalid(path) };
    }
  };
}
