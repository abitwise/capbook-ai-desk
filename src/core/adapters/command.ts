// `adapter generate --harness <h>` (CAP-041; ADR-0005 rule 1, ADR-0036): reads the
// package's kit, generates the harness files and installs them in the book. All
// disk work goes through src/core/book.
import { installAdapter } from "../book/adapter.js";
import { BOOK_FILE_MAX_BYTES } from "../book/config.js";
import { readBookFile, walkBook } from "../book/read.js";
import type { WriteContext } from "../book/writer.js";
import { fail, succeed, type CliResult, type Errors } from "../result.js";
import { generateClaudeCode } from "./claude-code.js";
import type { KitFiles } from "./kit.js";

/** The kit's files, or the kit-relative path of the first one that cannot be used. */
export type KitRead =
  { ok: true; kit: KitFiles } | { ok: false; file: string | null };

const STRICT = new TextDecoder("utf-8", { fatal: true, ignoreBOM: true });

/**
 * Every file below `kitDir`: regular files only, UTF-8, each within the book-file
 * bound. A kit with no file at all (missing or unlistable) is refused, so a damaged
 * package never removes the kit a book already has.
 */
export function readKit(kitDir: string): KitRead {
  const kit = new Map<string, string>();
  for (const entry of walkBook(kitDir, { skip: [], listOnly: [] })) {
    const bad = { ok: false as const, file: entry.path };
    if (!entry.utf8 || entry.errno !== undefined) return bad;
    if (entry.kind === "dir") continue;
    const read = readBookFile(kitDir, entry.path, BOOK_FILE_MAX_BYTES);
    if (!read.ok) return bad;
    try {
      kit.set(entry.path, STRICT.decode(read.bytes));
    } catch {
      return bad;
    }
  }
  return kit.size === 0 ? { ok: false, file: null } : { ok: true, kit };
}

/** The refusal's reason is dropped: it can hold YAML parser text. */
export function kitInvalid(file: string | null, field: string | null): Errors {
  return [
    {
      code: "KIT_INVALID",
      message: "the kit shipped with capdesk is not valid",
      file: file === null ? "kit" : `kit/${file}`,
      ...(field === null ? {} : { field }),
      hint: "reinstall capdesk; nothing was written",
    },
  ];
}

export function adapterGenerate(
  root: string,
  asOf: string,
  ctx: Omit<WriteContext, "approval" | "run">,
  input: {
    harness: string;
    coreVersion: string;
    /** Called under the lock, after the target check. */
    kit: () => KitRead;
  },
): CliResult {
  const result = installAdapter(
    root,
    { ...ctx, run: null },
    {
      harness: input.harness,
      coreVersion: input.coreVersion,
      generate: () => {
        const read = input.kit();
        if (!read.ok) return { errors: kitInvalid(read.file, null) };
        const made = generateClaudeCode(read.kit);
        return made.ok
          ? made.files
          : { errors: kitInvalid(made.file, made.key) };
      },
    },
  );
  return result.ok
    ? succeed(
        ctx.command,
        asOf,
        {
          harness: input.harness,
          written: result.written,
          removed: result.removed,
        },
        result.warnings,
      )
    : {
        ...fail(ctx.command, asOf, result.errors),
        warnings: result.warnings,
      };
}
