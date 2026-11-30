// CAP-067 T5: criterion 1 through run(). A probe registry (opensBook, not
// mutating) whose handler calls readHeads on a book made by init, as Security's
// probe P5 did. The state.yaml fixture is built in code at test time.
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

/** The criterion 1 file: null heads, then 5000 lines `kNNNN: 1` (45029 bytes). */
const FIXTURE =
  "policy: null\npositions: null\n" +
  Array.from(
    { length: 5000 },
    (_, i) => `k${String(i).padStart(4, "0")}: 1\n`,
  ).join("");

describe("CLI: 5000 heads faults give at most 201 problems (criterion 1)", () => {
  const SLOW = 30_000;

  it(
    "text mode: 201 problem lines and their hints; two runs byte-identical",
    async () => {
      expect(Buffer.byteLength(FIXTURE)).toBe(45029);
      const book = makeBook();
      writeFileSync(path.join(book, STATE_YAML), FIXTURE);
      // CAP-009 class B: the hand edit is recorded, so the read-side scan adds
      // no OUT_OF_BAND_PENDING warning and the rendering under test is unchanged.
      recordHandEdit(book, STATE_YAML);
      const before = snapshot(book);
      const argv = ["test", "heads", "--book", book];
      const a = await run(argv, io, REGISTRY);
      const b = await run(argv, io, REGISTRY);
      expect(a.code).toBe(2);
      expect(b).toEqual(a);
      const lines = a.stderr.split("\n").filter((l) => l !== "");
      const problems = lines.filter((l) => l.startsWith("capdesk:"));
      const hints = lines.filter((l) => l.startsWith("  hint:"));
      expect(problems).toHaveLength(201);
      expect(hints.length).toBeLessThanOrEqual(201);
      expect(lines).toHaveLength(problems.length + hints.length);
      expect(problems[200]).toContain(
        "the heads file has 5000 faults; only the first 200 are listed",
      );
      expect(snapshot(book)).toEqual(before);
    },
    SLOW,
  );
});
