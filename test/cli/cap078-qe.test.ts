// QE break tests for CAP-078 at the CLI (cap-078-qe): a ledger line that is not
// an entry, in many shapes, through a test-only write command (no shipped
// command reads an existing ledger yet; as in ledger-not-json.test.ts). In text
// mode and --json: exit 1, one INTERNAL_ERROR with the fixed text, every stderr
// line is the problem line or a `  stack: ` line holding the fixed text or a
// frame, zero marker bytes anywhere, and nothing changes (NFR-10). The lock is
// released: once the ledger is put back, the same write goes through.
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { DEFAULT_COMMANDS, type CommandSpec } from "../../src/cli/commands.js";
import { run, type Io } from "../../src/cli/main.js";
import {
  applyChanges,
  applyChangesOrUnchanged,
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
  command: "qe78 write",
  profile: "interactive",
  run: null,
  now: NOW,
  pid: process.pid,
  host: HOST,
};

// CAP-009 class A: step 2a refuses a ledger tampered before the write (CHAIN_BROKEN,
// out-of-band-write.test.ts), so the tamper lands in the build, after step 2a,
// where the writer's own ledger read must still give the fixed text.
let tamper: { file: string; bytes: Buffer } | null = null;
const build = () => {
  if (tamper !== null) writeFileSync(tamper.file, tamper.bytes);
  return new Map([["notes/a.txt", new TextEncoder().encode("1")]]);
};

function spec(name: string, orUnchanged: boolean): CommandSpec {
  return {
    name,
    summary: "Test command: writes notes/a.txt",
    takesAsOf: false,
    opensBook: true,
    mutates: true,
    options: {},
    positionals: { min: 0, max: 0 },
    run: (args) => {
      const result = orUnchanged
        ? applyChangesOrUnchanged(args.book, ctx, build)
        : applyChanges(args.book, ctx, build);
      return result.ok
        ? succeed(name, args.asOf, { seq: result.entry?.seq ?? null })
        : fail(name, args.asOf, result.errors);
    },
    text: () => "written\n",
  };
}

const REGISTRY = [
  ...DEFAULT_COMMANDS,
  spec("qe78 write", false),
  spec("qe78 maybe", true),
];
const LEDGER = ".capdesk/ledger.jsonl";
const TEXT = "ledger: line 2 is not an entry";
const DEPTH = 100000;

const SHAPES: { name: string; marker: string; bytes: Buffer }[] = [
  {
    name: "a bare word",
    marker: "QQSECRET-W",
    bytes: Buffer.from("QQSECRET-W-more"),
  },
  {
    name: "truncated JSON",
    marker: "QQSECRET-T",
    bytes: Buffer.from('{"seq":2,"x":"QQSECRET-T'),
  },
  {
    name: "an invalid escape",
    marker: "QQSECRET-E",
    bytes: Buffer.from('{"x":"QQSECRET-E\\q"}'),
  },
  {
    name: "a raw NUL",
    marker: "QQSECRET-N",
    bytes: Buffer.from(`QQSECRET-N${String.fromCharCode(0)}`),
  },
  {
    name: "invalid UTF-8",
    marker: "QQSECRET-B",
    bytes: Buffer.concat([
      Buffer.from([0xff, 0xc3, 0x28]),
      Buffer.from("QQSECRET-B"),
    ]),
  },
  {
    name: "a 2 MB line",
    marker: "QQSECRET-LONG",
    bytes: Buffer.from(`QQSECRET-LONG${"Z".repeat(2 * 1024 * 1024)}`),
  },
  {
    name: "a deeply nested array (RangeError)",
    marker: "QQSECRET-D",
    bytes: Buffer.from(`${"[".repeat(DEPTH)}"QQSECRET-D"${"]".repeat(DEPTH)}`),
  },
  {
    name: "a CR before the LF",
    marker: "QQSECRET-CR",
    bytes: Buffer.from("QQSECRET-CR\r"),
  },
];

function badBook(line: Buffer) {
  const root = makeBook();
  const file = path.join(root, LEDGER);
  const genesis = readFileSync(file);
  writeFileSync(file, Buffer.concat([genesis, line, Buffer.from("\n")]));
  const bytes = readFileSync(file);
  const before = snapshot(root);
  // The book as the build leaves it is `before`; the disk is clean until then.
  tamper = { file, bytes };
  writeFileSync(file, genesis);
  return { root, file, genesis, bytes, before };
}

function count(haystack: string, needle: string): number {
  return haystack.split(needle).length - 1;
}

/** Every stderr line: the problem line, or a stack line with the fixed text or a frame. */
function expectStderr(stderr: string, withProblemLine: boolean): void {
  const lines = stderr.split("\n");
  expect(lines.pop()).toBe("");
  if (withProblemLine) {
    expect(lines.filter((l) => !l.startsWith("  stack: "))).toEqual([
      `capdesk: INTERNAL_ERROR: ${TEXT}`,
    ]);
  }
  const stack = lines.filter((l) => l.startsWith("  stack: "));
  expect(stack[0]).toBe(`  stack: Error: ${TEXT}`);
  for (const l of stack.slice(1)) expect(l).toMatch(/^ {2}stack: {5}at /);
}

describe("CAP-078 QE: non-entry ledger lines at the CLI", () => {
  for (const shape of SHAPES) {
    for (const command of ["write", "maybe"]) {
      it(`${shape.name}, qe78 ${command}: text and --json`, async () => {
        const { root, file, genesis, bytes, before } = badBook(shape.bytes);
        for (const json of [false, true]) {
          const argv = [
            "qe78",
            command,
            "--book",
            root,
            ...(json ? ["--json"] : []),
          ];
          const result = await run(argv, io, REGISTRY);
          expect(result.code).toBe(1);
          expect(count(result.stdout + result.stderr, shape.marker)).toBe(0);
          if (json) {
            const body = JSON.parse(result.stdout) as {
              ok: boolean;
              errors: unknown[];
            };
            expect(body.ok).toBe(false);
            expect(body.errors).toEqual([
              { code: "INTERNAL_ERROR", message: TEXT },
            ]);
            expectStderr(result.stderr, false);
          } else {
            expect(result.stdout).toBe("");
            expectStderr(result.stderr, true);
          }
          expect(existsSync(path.join(root, "notes/a.txt"))).toBe(false);
          expect(existsSync(path.join(root, ".capdesk/lock"))).toBe(false);
          expect(readFileSync(file).equals(bytes)).toBe(true);
          expect(snapshot(root)).toEqual(before);
          writeFileSync(file, genesis); // clean again for the next run's step 2a
        }
        // The lock was released: with the ledger put back, the write goes through.
        tamper = null;
        writeFileSync(file, genesis);
        const ok = await run(["qe78", command, "--book", root], io, REGISTRY);
        expect(ok.code).toBe(0);
        expect(existsSync(path.join(root, "notes/a.txt"))).toBe(true);
      });
    }
  }
});
