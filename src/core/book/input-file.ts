// Reading a caller-named input file (ADR-0026 gf-arch15, CAP-057). The disk tier's
// one bounded reader: stat, open without blocking, fstat, read at most one byte past
// the cap, close, return those bytes. Refuses a FIFO or a device without opening it,
// and never reads a file twice. Imports nothing from src/cli (ADR-0002 rule 2).
import {
  closeSync,
  constants,
  fstatSync,
  openSync,
  readSync,
  statSync,
} from "node:fs";
import type { ErrorCode } from "../codes.js";
import type { Problem } from "../result.js";

/** The one cap on an input file, in bytes. No flag, no config. */
export const INPUT_FILE_MAX_BYTES = 1048576;

export type InputFileCode = Extract<
  ErrorCode,
  "INPUT_FILE_UNREADABLE" | "INPUT_FILE_NOT_REGULAR" | "INPUT_FILE_TOO_LARGE"
>;

export type InputFileResult =
  { ok: true; bytes: Buffer } | { ok: false; error: Problem<InputFileCode> };

// ADR-0026 hints, character for character as docs/commands.md lists them.
const HINTS: Record<InputFileCode, string> = {
  INPUT_FILE_UNREADABLE: "check the path and its permissions",
  INPUT_FILE_NOT_REGULAR: "pass a regular file",
  INPUT_FILE_TOO_LARGE:
    "the limit is 1048576 bytes (1 MiB); split the file, for example one import per account",
};

/** Fixed ASCII text only: never err.message or err.path, which hold the path. */
function refuse(
  code: InputFileCode,
  message: string,
  given: string,
): InputFileResult {
  return {
    ok: false,
    error: { code, message, file: given, hint: HINTS[code] },
  };
}

function unreadable(err: unknown, given: string): InputFileResult {
  const raw = (err as { code?: unknown } | null)?.code;
  const name =
    typeof raw === "string" && /^[A-Z][A-Z0-9_]*$/.test(raw) ? raw : "UNKNOWN";
  return refuse(
    "INPUT_FILE_UNREADABLE",
    `input file cannot be read (${name})`,
    given,
  );
}

function notRegular(given: string): InputFileResult {
  return refuse(
    "INPUT_FILE_NOT_REGULAR",
    "input file is not a regular file",
    given,
  );
}

/**
 * Read the file at `absolutePath` (resolved by src/cli), or return exactly one
 * problem whose `file` is `given`, the argument as the caller typed it.
 */
export function readInputFile(
  absolutePath: string,
  given: string,
): InputFileResult {
  // Step 1: stat follows symlinks; a non-regular file is never opened.
  try {
    if (!statSync(absolutePath).isFile()) return notRegular(given);
  } catch (err) {
    return unreadable(err, given);
  }

  // Step 2: O_NONBLOCK keeps a FIFO swapped in after the stat from blocking the open.
  let fd: number;
  try {
    fd = openSync(absolutePath, constants.O_RDONLY | constants.O_NONBLOCK);
  } catch (err) {
    return unreadable(err, given);
  }

  // Step 4: the descriptor is closed on every path after a successful open.
  try {
    if (!fstatSync(fd).isFile()) return notRegular(given);

    // Step 3: never hold more than MAX + 1 bytes; the stat size decides nothing.
    const limit = INPUT_FILE_MAX_BYTES + 1;
    const buf = Buffer.allocUnsafe(limit);
    let total = 0;
    while (total < limit) {
      const n = readSync(fd, buf, total, limit - total, null);
      if (n === 0) break;
      total += n;
    }
    if (total > INPUT_FILE_MAX_BYTES) {
      return refuse(
        "INPUT_FILE_TOO_LARGE",
        `input file is larger than ${INPUT_FILE_MAX_BYTES} bytes`,
        given,
      );
    }
    // Step 5: the bytes of that one read; there is no second read. An exact-size copy:
    // a subarray (or a pooled Buffer.from) would expose the scratch buffer through .buffer.
    const bytes = Buffer.alloc(total);
    buf.copy(bytes, 0, 0, total);
    return { ok: true, bytes };
  } catch (err) {
    return unreadable(err, given);
  } finally {
    try {
      closeSync(fd);
    } catch {
      // shortcut: a failed close after the read is ignored, upgrade if a caller must know.
    }
  }
}
