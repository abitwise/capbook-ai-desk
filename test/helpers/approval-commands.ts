// Test-only commands for CAP-012 (T7): a gated write and an ungated read. They are
// injected only through run()'s registry argument, never into DEFAULT_COMMANDS,
// so no real command is gated by this ticket.
import type { CommandSpec } from "../../src/cli/commands.js";
import type { ApprovalItem } from "../../src/core/book/approval.js";
import { bareSha256 } from "../../src/core/book/ledger.js";
import { applyChanges, type ChangeSet } from "../../src/core/book/writer.js";
import { fail, succeed } from "../../src/core/result.js";

/** The fixed bytes the gated command writes to both of its paths. */
export const GATED_BYTES = new TextEncoder().encode("gated: 1\n");
export const GATED_ID = `sha256:${bareSha256(GATED_BYTES)}`;

/** Items named from the change set's bytes, deliberately unsorted. */
function gatedItems(changes: ChangeSet): ApprovalItem[] {
  const id = (p: string) =>
    `sha256:${bareSha256(changes.get(p) ?? new Uint8Array())}`;
  return [
    { kind: "policy", id: id("policy.yaml") },
    { kind: "instruments", id: id("instruments.yaml") },
  ];
}

/**
 * `test gated [--dry-run] [--invalid]`: gated on apply. Writes policy.yaml and
 * instruments.yaml; `--invalid` adds a path the writer refuses (PATH_REFUSED,
 * group 5); `--dry-run` writes nothing.
 */
export const gatedCommand: CommandSpec = {
  name: "test gated",
  summary: "Test command gated on apply",
  takesAsOf: false,
  opensBook: true,
  mutates: true,
  options: {
    "dry-run": { type: "boolean" },
    invalid: { type: "boolean" },
  },
  positionals: { min: 0, max: 0 },
  gated: (flags) => flags["dry-run"] !== true,
  run: (args) => {
    if (args.flags["dry-run"] === true) {
      return succeed("test gated", args.asOf, { dry_run: true });
    }
    const invalid = args.flags.invalid === true;
    const result = applyChanges(
      args.book,
      {
        command: "test gated",
        profile: args.profile,
        run: null,
        now: args.now,
        pid: args.pid,
        host: args.host,
        approval: { input: args.approval, items: gatedItems },
      },
      () =>
        new Map([
          ["policy.yaml", GATED_BYTES],
          ["instruments.yaml", GATED_BYTES],
          ...(invalid ? [["../outside.yaml", GATED_BYTES] as const] : []),
        ]),
    );
    return result.ok
      ? succeed(
          "test gated",
          args.asOf,
          { seq: result.entry.seq },
          result.warnings,
        )
      : {
          ...fail("test gated", args.asOf, result.errors),
          warnings: result.warnings,
        };
  },
  text: () => "written\n",
};

/** `test ungated`: reads the book; not gated and takes no --as-of. */
export const ungatedCommand: CommandSpec = {
  name: "test ungated",
  summary: "Test command that is not gated",
  takesAsOf: false,
  opensBook: true,
  mutates: false,
  options: {},
  positionals: { min: 0, max: 0 },
  run: (args) => succeed("test ungated", args.asOf, { read: true }),
  text: () => "read\n",
};
