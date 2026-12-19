// The owner's texts a context pack quotes (CAP-028): the current strategy digest
// and owner profile, and `strategy.md`. The current report of a kind is the one the
// newest ledger entry storing that kind wrote: its file name, the as-of, how its run
// ended and a later verdict do not change that. Its bytes must have the ledger's
// hash; an older file is never used in its place.
import type { Errors } from "../result.js";
import { ADOPT_ROWS } from "./adopt.js";
import { outOfBandScan } from "./doctor.js";
import { INPUT_FILE_MAX_BYTES } from "./input-file.js";
import { readBookFile, VERSION_FILE_MAX_BYTES } from "./read.js";
import { modifiedHint } from "./scan.js";
import { decodeUtf8, HINT_MISSING } from "./versions.js";

export type ReportKind = "strategy-digest" | "profile";

export type BookText =
  /** `name` is the file's name without its extension. */
  | { state: "found"; name: string; text: string }
  | { state: "none" }
  /** The ledger chain is broken, so what is current is not known. */
  | { state: "broken" };

export type BookTextResult =
  { ok: true; value: BookText } | { ok: false; errors: Errors };

const STRATEGY = "strategy.md";
const REPORT =
  /^reports\/(strategy-digest|profile)\/([0-9]{4}-[0-9]{2}-[0-9]{2}-[0-9]{4,32})\.md$/;

const gone = (file: string): BookTextResult => ({
  ok: false,
  errors: [
    {
      code: "FILE_MISSING",
      message: "a ledgered file is missing",
      file,
      hint: HINT_MISSING,
    },
  ],
});

const modified = (
  file: string,
  message: string,
  hint = modifiedHint(file),
): BookTextResult => ({
  ok: false,
  errors: [{ code: "FILE_MODIFIED", message, file, hint }],
});

/** The lookups on one book. The ledger is read once, on first use. */
export function bookTexts(root: string): {
  report(kind: ReportKind, name?: string): BookTextResult;
  strategy(): BookTextResult;
} {
  // Only these paths and hashes are kept, never the entries (NFR-15); null is a
  // broken chain. The shared scan also finds a ledger cut short against git HEAD.
  let kept: { path: string; sha256: string | null }[] | null | undefined;
  const ledgered = () => {
    if (kept === undefined) {
      const { chain } = outOfBandScan(root);
      kept =
        chain === null
          ? null
          : chain.entries.flatMap((e) =>
              e.files
                .filter((f) => f.path === STRATEGY || REPORT.test(f.path))
                .map(({ path, sha256 }) => ({ path, sha256 })),
            );
    }
    return kept;
  };
  return {
    report(kind, name) {
      const files = ledgered();
      if (files === null) return { ok: true, value: { state: "broken" } };
      const last = files.findLast((f) => {
        const [, k, n] = REPORT.exec(f.path) ?? [];
        return (
          f.sha256 !== null && k === kind && (name === undefined || n === name)
        );
      });
      if (last === undefined) return { ok: true, value: { state: "none" } };
      const file = last.path;
      const read = readBookFile(root, file, VERSION_FILE_MAX_BYTES);
      if (!read.ok) {
        switch (read.reason) {
          case "missing":
            return gone(file);
          case "not-regular":
            return modified(file, "the ledgered path is not a regular file");
          case "too-large":
            return modified(
              file,
              `the ledgered file is larger than ${VERSION_FILE_MAX_BYTES} bytes`,
            );
          default:
            return modified(
              file,
              `the ledgered file cannot be read (${read.errno ?? "UNKNOWN"})`,
            );
        }
      }
      if (read.sha256 !== `sha256:${String(last.sha256)}`) {
        return modified(file, "the file differs from its ledger entry");
      }
      const text = decodeUtf8(read.bytes);
      if (text === null) return modified(file, "the file is not valid UTF-8");
      const found = REPORT.exec(file)?.[2] as string;
      return { ok: true, value: { state: "found", name: found, text } };
    },
    /** As it is on disk: an edit not yet adopted is shown, and the CLI warns of it. */
    strategy() {
      const read = readBookFile(root, STRATEGY, INPUT_FILE_MAX_BYTES);
      if (read.ok) {
        const text = decodeUtf8(read.bytes);
        const { message, hint } = ADOPT_ROWS.encoding;
        return text === null
          ? modified(STRATEGY, message, hint)
          : { ok: true, value: { state: "found", name: "strategy", text } };
      }
      if (read.reason === "too-large") {
        const { message, hint } = ADOPT_ROWS.tooLarge;
        return modified(STRATEGY, message, hint);
      }
      if (read.reason !== "missing") {
        const { message, hint } = ADOPT_ROWS.notRegular;
        const errno = read.errno === undefined ? "" : ` (${read.errno})`;
        return modified(STRATEGY, `${message}${errno}`, hint);
      }
      const files = ledgered();
      if (files === null) return { ok: true, value: { state: "broken" } };
      const last = files.findLast((f) => f.path === STRATEGY);
      return last === undefined || last.sha256 === null
        ? { ok: true, value: { state: "none" } }
        : gone(STRATEGY);
    },
  };
}
