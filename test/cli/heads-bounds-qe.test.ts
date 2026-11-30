// CAP-067 QE (subtask cap-067-qe): the heads cap and bound through run(), beyond
// the engineer's text-mode probe. The same probe registry (opensBook, not
// mutating) whose handler calls readHeads, on a book made by init.
// - text mode: exactly 201 problem lines, each followed by its hint;
// - --json: 201 errors, two runs byte-identical (NFR-01);
// - a 65537-byte state.yaml: one fixed line, no byte of the file in the output.
import { writeFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import type { CommandSpec } from "../../src/cli/commands.js";
import { run, type Io } from "../../src/cli/main.js";
import { readHeads, STATE_YAML } from "../../src/core/book/versions.js";
import { fail, succeed } from "../../src/core/result.js";
import {
  HOST,
  makeBook,
  NOW,
  recordHandEdit,
  snapshot,
} from "../helpers/book.js";

const io: Io = {
  now: new Date(NOW),
  env: {},
  cwd: "/",
  host: HOST,
  pid: process.pid,
};

const testHeads: CommandSpec = {
  name: "test heads",
  summary: "Test command that reads the heads",
  takesAsOf: true,
  opensBook: true,
  mutates: false,
  options: {},
  positionals: { min: 0, max: 0 },
  run: (args) => {
    const heads = readHeads(args.book);
    return heads.ok
      ? succeed("test heads", args.asOf, {
          policy: heads.policy,
          positions: heads.positions,
        })
      : fail("test heads", args.asOf, heads.errors);
  },
  text: () => "heads\n",
};
const REGISTRY = [testHeads];
const HINT =
  "restore the file from git; positions/*, policy/* and state.yaml cannot be adopted";
const COUNT = "the heads file has 5000 faults; only the first 200 are listed";

const FIXTURE =
  "policy: null\npositions: null\n" +
  Array.from(
    { length: 5000 },
    (_, i) => `k${String(i).padStart(4, "0")}: 1\n`,
  ).join("");

function bookWith(text: string): string {
  const book = makeBook();
  writeFileSync(path.join(book, STATE_YAML), text);
  // CAP-009 class B: the hand edit is recorded, so the read-side scan adds no
  // OUT_OF_BAND_PENDING warning and the rendering under test is unchanged.
  recordHandEdit(book, STATE_YAML);
  return book;
}

describe(
  "QE CLI: the heads cap through run() (criterion 1)",
  { timeout: 30_000 },
  () => {
    it("text mode: every one of the 201 problem lines is followed by its hint", async () => {
      const book = bookWith(FIXTURE);
      const a = await run(["test", "heads", "--book", book], io, REGISTRY);
      expect(a.code).toBe(2);
      expect(a.stdout).toBe("");
      const lines = a.stderr.split("\n");
      expect(lines.pop()).toBe("");
      expect(lines).toHaveLength(402);
      for (let i = 0; i < 402; i += 2) {
        expect(lines[i]?.startsWith("capdesk:")).toBe(true);
        expect(lines[i + 1]).toBe(`  hint: ${HINT}`);
      }
      expect(lines[400]).toContain(COUNT);
      expect(a.stderr).not.toContain("k0200");
      expect(a.stderr).not.toContain("k4999");
    });

    it("--json: 201 errors, the count last without a field; two runs byte-identical", async () => {
      const book = bookWith(FIXTURE);
      const before = snapshot(book);
      const argv = ["test", "heads", "--book", book, "--json"];
      const a = await run(argv, io, REGISTRY);
      const b = await run(argv, io, REGISTRY);
      expect(b).toEqual(a);
      expect(a.code).toBe(2);
      const body = JSON.parse(a.stdout) as {
        errors: Record<string, unknown>[];
      };
      expect(body.errors).toHaveLength(201);
      expect(body.errors[0]).toMatchObject({ field: "k0000" });
      expect(body.errors[199]).toMatchObject({ field: "k0199" });
      expect(body.errors[200]).toEqual({
        code: "FILE_MODIFIED",
        message: COUNT,
        file: STATE_YAML,
        hint: HINT,
      });
      expect(a.stdout).not.toContain("k0200");
      expect(snapshot(book)).toEqual(before);
    });
  },
);

describe(
  "QE CLI: the heads bound through run() (criterion 2)",
  { timeout: 30_000 },
  () => {
    const MARKER = "qe67-marker";
    const padded = (n: number) => {
      const head = `policy: null\npositions: null\n# ${MARKER} `;
      return `${head}${"z".repeat(n - head.length - 1)}\n`;
    };

    it("65537 bytes: one problem in both modes, no byte of the file", async () => {
      const book = bookWith(padded(65537));
      const before = snapshot(book);
      const text = await run(["test", "heads", "--book", book], io, REGISTRY);
      expect(text.code).toBe(2);
      expect(text.stdout).toBe("");
      const lines = text.stderr.split("\n").filter((l) => l !== "");
      expect(lines).toHaveLength(2);
      expect(lines[0]).toContain("the heads file is larger than 65536 bytes");
      expect(lines[1]).toBe(`  hint: ${HINT}`);
      const json = await run(
        ["test", "heads", "--book", book, "--json"],
        io,
        REGISTRY,
      );
      expect(json.code).toBe(2);
      expect((JSON.parse(json.stdout) as { errors: unknown }).errors).toEqual([
        {
          code: "FILE_MODIFIED",
          message: "the heads file is larger than 65536 bytes",
          file: STATE_YAML,
          hint: HINT,
        },
      ]);
      for (const out of [text.stdout, text.stderr, json.stdout, json.stderr]) {
        expect(out).not.toContain(MARKER);
        expect(out).not.toContain("zzzz");
      }
      expect(snapshot(book)).toEqual(before);
    });

    it("exactly 65536 bytes: exit 0 with null heads", async () => {
      const book = bookWith(padded(65536));
      const json = await run(
        ["test", "heads", "--book", book, "--json"],
        io,
        REGISTRY,
      );
      expect(json.code).toBe(0);
      expect((JSON.parse(json.stdout) as { data: unknown }).data).toEqual({
        policy: null,
        positions: null,
      });
    });
  },
);
