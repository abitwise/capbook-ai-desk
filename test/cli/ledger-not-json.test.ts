// CAP-078 C3: a ledger line that is not JSON, through the CLI. No shipped
// command reads an existing ledger yet, so a test-only write command goes in
// through run()'s registry argument (as plainWrite does in book-qe3.test.ts).
// The refusal gives the fixed text, no ledger byte, and changes nothing (NFR-10).
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { DEFAULT_COMMANDS, type CommandSpec } from "../../src/cli/commands.js";
import { run, type Io } from "../../src/cli/main.js";
import { entryLine, readLedger } from "../../src/core/book/ledger.js";
import {
  applyChanges,
  type Build,
  type WriteContext,
} from "../../src/core/book/writer.js";
import { fail, succeed } from "../../src/core/result.js";
import { HOST, makeBook, NOW, snapshot } from "../helpers/book.js";

const io: Io = {
  now: new Date(NOW),
  env: {},
  cwd: "/",
  host: HOST,
  pid: process.pid,
};

const ctx: WriteContext = {
  command: "ledger write",
  profile: "interactive",
  run: null,
  now: NOW,
  pid: process.pid,
  host: HOST,
};
const changes =
  (files: Record<string, string>): Build =>
  () =>
    new Map(
      Object.entries(files).map(([p, s]) => [p, new TextEncoder().encode(s)]),
    );

/** Test-only write command: it reads the ledger through applyChanges. */
const ledgerWrite: CommandSpec = {
  name: "ledger write",
  summary: "Test command: writes notes/a.txt",
  takesAsOf: false,
  opensBook: true,
  mutates: true,
  options: {},
  positionals: { min: 0, max: 0 },
  run: (args) => {
    const result = applyChanges(
      args.book,
      ctx,
      changes({ "notes/a.txt": "1" }),
    );
    return result.ok
      ? succeed("ledger write", args.asOf, { seq: result.entry.seq })
      : fail("ledger write", args.asOf, result.errors);
  },
  text: () => "written\n",
};

const REGISTRY = [...DEFAULT_COMMANDS, ledgerWrite];
const LEDGER = ".capdesk/ledger.jsonl";
const MARKER = "QQSECRET-A";

type Snap = ReturnType<typeof snapshot>;

/** A book whose ledger line 2 is the case (a) line, written with writeFileSync. */
function badBook(): { root: string; bytes: Buffer; before: Snap } {
  const root = makeBook();
  const genesis = entryLine(readLedger(root)[0]);
  writeFileSync(path.join(root, LEDGER), `${genesis}${MARKER}-more\n`);
  return {
    root,
    bytes: readFileSync(path.join(root, LEDGER)),
    before: snapshot(root),
  };
}

function expectNothingChanged(root: string, bytes: Buffer, before: Snap): void {
  expect(existsSync(path.join(root, "notes/a.txt"))).toBe(false);
  expect(existsSync(path.join(root, ".capdesk/lock"))).toBe(false);
  expect(readFileSync(path.join(root, LEDGER)).equals(bytes)).toBe(true);
  expect(snapshot(root)).toEqual(before);
}

describe("CAP-078 C3: a non-JSON ledger line at the CLI", () => {
  it("text mode: exit 1, INTERNAL_ERROR, fixed text, no marker, nothing changed", async () => {
    const { root, bytes, before } = badBook();
    const result = await run(["ledger", "write", "--book", root], io, REGISTRY);
    expect(result.code).toBe(1);
    expect(result.stderr).toContain("INTERNAL_ERROR");
    expect(result.stderr).toContain("ledger: line 2 is not an entry");
    expect((result.stdout + result.stderr).split(MARKER)).toHaveLength(1);
    expectNothingChanged(root, bytes, before);
  });

  it("--json: exit 1, one INTERNAL_ERROR with the fixed text, no marker, nothing changed", async () => {
    const { root, bytes, before } = badBook();
    const result = await run(
      ["ledger", "write", "--book", root, "--json"],
      io,
      REGISTRY,
    );
    expect(result.code).toBe(1);
    const body = JSON.parse(result.stdout) as {
      errors: { code: string; message: string }[];
    };
    expect(body.errors).toEqual([
      { code: "INTERNAL_ERROR", message: "ledger: line 2 is not an entry" },
    ]);
    expect((result.stdout + result.stderr).split(MARKER)).toHaveLength(1);
    expectNothingChanged(root, bytes, before);
  });
});
