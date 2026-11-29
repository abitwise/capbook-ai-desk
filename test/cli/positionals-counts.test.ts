// CAP-062 T1: the allowed positional counts, `positionals.counts` (ADR-0007
// gf-arch22). Usage stage 3 checks them from argv, before NOT_A_BOOK. A count
// inside min..max that is not in the set is ARGUMENT_MISSING, with a fixed
// message of the command name and numbers only.
import { describe, expect, it } from "vitest";
import type { CommandSpec } from "../../src/cli/commands.js";
import { run, type Io } from "../../src/cli/main.js";
import { succeed } from "../../src/core/result.js";
import { HOST, makeBook, NOW, snapshot, tempDir } from "../helpers/book.js";

const io: Io = {
  now: new Date(NOW),
  env: {},
  cwd: "/",
  host: HOST,
  pid: process.pid,
};

const calls: string[][] = [];

/** A probe read with the positions diff counts. */
const probe: CommandSpec = {
  name: "p",
  summary: "Probe with counts 0 or 2",
  takesAsOf: false,
  opensBook: true,
  mutates: false,
  options: {},
  positionals: { min: 0, max: 2, counts: [0, 2] },
  run: (args) => {
    calls.push(args.positionals);
    return succeed("p", args.asOf, { n: args.positionals.length });
  },
  text: () => "ran\n",
};

/** The same arity without counts: today's behaviour. */
const plain: CommandSpec = {
  ...probe,
  name: "q",
  positionals: { min: 1, max: 2 },
  run: (args) => succeed("q", args.asOf, {}),
};

const REGISTRY = [probe, plain];

interface Envelope {
  data: Record<string, unknown>;
  errors: { code: string; message: string; hint?: string; field?: string }[];
}

async function runJson(argv: string[]) {
  const result = await run([...argv, "--json"], io, REGISTRY);
  return { code: result.code, body: JSON.parse(result.stdout) as Envelope };
}

describe("positionals.counts (CAP-062 T1, ADR-0007 gf-arch22)", () => {
  it("one argument in a book is exactly 1 ARGUMENT_MISSING with a fixed message holding no argument", async () => {
    const root = makeBook();
    const before = snapshot(root);
    calls.length = 0;
    const { code, body } = await runJson(["p", "xq", "--book", root]);
    expect(code).toBe(2);
    expect(body.errors).toEqual([
      { code: "ARGUMENT_MISSING", message: "p takes 0 or 2 arguments, got 1" },
    ]);
    expect(body.errors[0]?.message).not.toContain("xq");
    expect(calls).toEqual([]);
    expect(snapshot(root)).toEqual(before);
  });

  it("gives the same single ARGUMENT_MISSING in a directory that is not a book, not NOT_A_BOOK", async () => {
    const dir = tempDir();
    const { code, body } = await runJson(["p", "xq", "--book", dir]);
    expect(code).toBe(2);
    expect(body.errors).toEqual([
      { code: "ARGUMENT_MISSING", message: "p takes 0 or 2 arguments, got 1" },
    ]);
  });

  it("three arguments are ARGUMENT_UNEXPECTED, as for any max", async () => {
    const root = makeBook();
    const { code, body } = await runJson(["p", "x", "y", "z", "--book", root]);
    expect(code).toBe(2);
    expect(body.errors.map((e) => e.code)).toEqual(["ARGUMENT_UNEXPECTED"]);
    expect(body.errors[0]?.hint).toBe("p takes at most 2 argument(s)");
  });

  it("0 or 2 arguments reach the handler", async () => {
    const root = makeBook();
    calls.length = 0;
    expect((await runJson(["p", "--book", root])).code).toBe(0);
    expect((await runJson(["p", "x", "y", "--book", root])).code).toBe(0);
    expect(calls).toEqual([[], ["x", "y"]]);
  });

  it("a spec without counts keeps today's messages", async () => {
    const root = makeBook();
    const none = await runJson(["q", "--book", root]);
    expect(none.body.errors).toEqual([
      {
        code: "ARGUMENT_MISSING",
        message: "q needs at least 1 argument(s), got 0",
      },
    ]);
    const three = await runJson(["q", "a", "b", "c", "--book", root]);
    expect(three.body.errors).toEqual([
      {
        code: "ARGUMENT_UNEXPECTED",
        message: "unexpected argument: c",
        hint: "q takes at most 2 argument(s)",
      },
    ]);
    expect((await runJson(["q", "a", "--book", root])).code).toBe(0);
  });
});
