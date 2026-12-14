// CAP-145 T3: the S24-1 run-manifest writer self-check (criterion 4; ADR-0030
// decision 15; QE gap 7f421c75; NFR-10). addToRun is called directly: no CLI path
// can send an out-of-schema entry. The refusal is returned, not thrown, so the
// lock is released and the book is byte-identical.
import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import type { CommandSpec } from "../../../src/cli/commands.js";
import { run } from "../../../src/cli/main.js";
import { addToRun } from "../../../src/core/run/commands.js";
import { HOST, makeBook, NOW, snapshot } from "../../helpers/book.js";
import { AS_OF } from "../../helpers/compute-book.js";
import { io, runJson, start } from "../../helpers/run-book.js";

const ID = "0001-status";
const ctx = {
  command: "test add",
  profile: "interactive" as const,
  now: NOW,
  pid: process.pid,
  host: HOST,
};

const REFUSED = {
  code: "INTERNAL_ERROR",
  message: "the core built a run manifest that its own reader would refuse",
};

const entries = {
  "an extra key": {
    role: "a",
    pack: "p",
    pack_bytes: 0,
    omitted: [],
    extra: 1,
  },
  "a lone surrogate": { role: "\uD800", pack: "p", pack_bytes: 0, omitted: [] },
};

describe("the S24-1 writer self-check (criterion 4)", () => {
  it.each(Object.entries(entries))(
    "addToRun with %s: 1 INTERNAL_ERROR, the book byte-identical, run status still reads",
    async (_name, entry) => {
      const root = makeBook();
      await start(root);
      const file = path.join(root, "runs", ID, "manifest.yaml");
      const was = snapshot(root);
      const bytes = readFileSync(file);
      const ledgerWas = readFileSync(path.join(root, ".capdesk/ledger.jsonl"));
      const listing = readdirSync(path.join(root, "runs", ID)).sort();

      const r = addToRun(root, AS_OF, ctx, ID, "roles", entry as never);

      expect(r.ok).toBe(false);
      expect(r.errors).toEqual([REFUSED]);
      expect(r.data).toEqual({});
      expect(readFileSync(file)).toEqual(bytes);
      expect(readFileSync(path.join(root, ".capdesk/ledger.jsonl"))).toEqual(
        ledgerWas,
      );
      expect(readdirSync(path.join(root, "runs", ID)).sort()).toEqual(listing);
      expect(existsSync(path.join(root, ".capdesk/lock"))).toBe(false);
      expect(snapshot(root)).toEqual(was);

      const status = await runJson(root, "run", "status", ID);
      expect(status.code).toBe(0);
      expect(status.body.data).toMatchObject({ run: ID, status: "open" });

      // Through the CLI: INTERNAL_ERROR is exit 1, with no stack lines.
      const add: CommandSpec = {
        name: "test add",
        summary: "addToRun through run()",
        takesAsOf: true,
        opensBook: true,
        mutates: true,
        options: {},
        positionals: { min: 0, max: 0 },
        run: (args) =>
          addToRun(args.book, args.asOf, ctx, ID, "roles", entry as never),
        text: () => "",
      };
      const cli = await run(["test", "add", "--book", root], io, [add]);
      expect(cli.code).toBe(1);
      expect(cli.stderr).toContain(
        `capdesk: INTERNAL_ERROR: ${REFUSED.message}`,
      );
      expect(cli.stderr).not.toMatch(/^ {2}stack:/m);
      expect(snapshot(root)).toEqual(was);
    },
  );
});
