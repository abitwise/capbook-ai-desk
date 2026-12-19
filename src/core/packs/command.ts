// `context <role> --workflow <w> [--subject <id>]... [--run <id>]` (CAP-026;
// ADR-0007 Output, ADR-0024, ADR-0032 decision 4). Without `--run` a read that
// gives the pack; with it a write that stores the pack in the run.
import { fail, succeed, type CliResult } from "../result.js";
import {
  storePack,
  type RunContext,
  type RunOptions,
} from "../run/commands.js";
import { bookKitVersion } from "../book/install.js";
import { buildPack, type PackRequest } from "../context/pack.js";
import { headsOf, type BookBuilder } from "./registry.js";

/** `data` on every exit 0: `path` is the stored pack's path, null when none is stored. */
export function context(
  root: string,
  ctx: RunContext,
  req: Omit<PackRequest, "heads" | "kitVersion">,
  run: string | undefined,
  builders: readonly BookBuilder[],
  opts: RunOptions = {},
): CliResult {
  const build = () =>
    buildPack(
      { ...req, heads: () => headsOf(root), kitVersion: bookKitVersion(root) },
      builders.map((b) => b(root)),
    );
  if (run !== undefined) {
    return storePack(root, req.asOf, ctx, run, build, opts);
  }
  const built = build();
  if (!built.ok) return fail(ctx.command, req.asOf, built.errors, built.data);
  const { text, id, bytes, omitted } = built.value;
  return succeed(ctx.command, req.asOf, {
    pack: text,
    id,
    bytes,
    omitted,
    path: null,
  });
}
