// QE delta check of the CAP-007 main catch-up (cap-007-qe4, merge acfd594):
// CAP-007's book gate, writer and config errors pass through CAP-055's escapes
// (ADR-0007 gf-arch15), and parseBook reads back what CAP-055's stringifyBook
// writes. Members of the escape set are built at run time, so this file holds
// none raw (CAP-058).
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { DEFAULT_COMMANDS, type CommandSpec } from "../../src/cli/commands.js";
import { run, type Io } from "../../src/cli/main.js";
import { applyChanges } from "../../src/core/book/writer.js";
import { parseBook, stringifyBook } from "../../src/core/model/yaml.js";
import { fail, succeed } from "../../src/core/result.js";
import {
  HOST,
  makeBook,
  NOW,
  recordHandEdit,
  tempDir,
} from "../helpers/book.js";

const BS = String.fromCharCode(92);
const RLO = String.fromCodePoint(0x202e);
const TAG_A = String.fromCodePoint(0xe0041);
const FORGED = `x\ncapdesk: OK: forged\r${RLO}${TAG_A}`;

// ADR-0002 rule 4, the 11 ranges, independent of escape.ts.
const ADR_RANGES: [number, number][] = [
  [0x7f, 0x9f],
  [0xad, 0xad],
  [0x61c, 0x61c],
  [0x180e, 0x180e],
  [0x200b, 0x200f],
  [0x2028, 0x202e],
  [0x2060, 0x2064],
  [0x2066, 0x206f],
  [0xfeff, 0xfeff],
  [0xfff9, 0xfffb],
  [0xe0000, 0xe007f],
];
const rawMembers = (s: string): number[] =>
  [...s]
    .map((c) => c.codePointAt(0) as number)
    .filter((cp) => ADR_RANGES.some(([a, b]) => cp >= a && cp <= b));

const io: Io = {
  now: new Date(NOW),
  env: {},
  cwd: "/",
  host: HOST,
  pid: process.pid,
};

const testRead: CommandSpec = {
  name: "test read",
  summary: "Test command that reads the book",
  takesAsOf: true,
  opensBook: true,
  mutates: false,
  options: {},
  positionals: { min: 0, max: 0 },
  run: (args) => succeed("test read", args.asOf, {}),
  text: () => "read\n",
};

const testWrite: CommandSpec = {
  name: "test write",
  summary: "Test command that writes one file",
  takesAsOf: false,
  opensBook: true,
  mutates: true,
  options: {},
  positionals: { min: 1, max: 1 },
  run: (args) => {
    const [p = ""] = args.positionals;
    const result = applyChanges(
      args.book,
      {
        command: "test write",
        profile: args.profile,
        run: null,
        now: args.now,
        pid: args.pid,
        host: args.host,
      },
      () => new Map([[p, new TextEncoder().encode("x")]]),
    );
    return result.ok
      ? succeed("test write", args.asOf, {}, result.warnings)
      : fail("test write", args.asOf, result.errors);
  },
  text: () => "written\n",
};

const REGISTRY = [...DEFAULT_COMMANDS, testRead, testWrite];

const problemLines = (s: string) =>
  s.split("\n").filter((line) => line.startsWith("capdesk:"));

interface Envelope {
  errors: { code: string; message: string; file?: string; field?: string }[];
}

/** Text and JSON runs of the same argv. */
async function both(argv: string[]) {
  const text = await run(argv, io, REGISTRY);
  const json = await run([...argv, "--json"], io, REGISTRY);
  return { text, json, body: JSON.parse(json.stdout) as Envelope };
}

/** The shared text-mode and JSON checks for one CAP-007 problem. */
function expectEscaped(
  r: Awaited<ReturnType<typeof both>>,
  code: string,
): void {
  expect(r.text.code).toBe(2);
  expect(problemLines(r.text.stderr)).toHaveLength(1);
  expect(problemLines(r.text.stderr)[0]).toMatch(
    new RegExp(`^capdesk: ${code}: `),
  );
  expect(r.text.stderr).toContain(`x${BS}x0acapdesk: OK: forged${BS}x0d`);
  expect(r.text.stderr).toContain(`${BS}u{202e}${BS}u{e0041}`);
  expect(rawMembers(r.text.stderr)).toEqual([]);
  expect(r.text.stderr).not.toContain("\r");
  expect(r.json.code).toBe(2);
  expect(rawMembers(r.json.stdout)).toEqual([]);
  expect(r.json.stdout).toContain(`${BS}u202e${BS}udb40${BS}udc41`);
  expect(r.body.errors.map((e) => e.code)).toEqual([code]);
}

describe("CAP-007 problems through CAP-055's escapes (ADR-0007 gf-arch15)", () => {
  it("NOT_A_BOOK naming a --book path that holds LF, CR, U+202E and a tag character", async () => {
    const dir = path.join(tempDir(), FORGED);
    const r = await both(["test", "read", "--book", dir]);
    expectEscaped(r, "NOT_A_BOOK");
    expect(r.body.errors[0]?.message).toBe(`not a book: ${dir}`);
  });

  it("INIT_TARGET_NOT_EMPTY: the message's directory is value-escaped", async () => {
    const dir = path.join(tempDir(), FORGED);
    mkdirSync(dir);
    writeFileSync(path.join(dir, "a.csv"), "");
    const r = await both(["init", "--book", dir]);
    expectEscaped(r, "INIT_TARGET_NOT_EMPTY");
    expect(r.body.errors[0]?.message).toBe(
      `${dir} is not empty: 1 entries found`,
    );
  });

  it("BOOK_EXISTS: the message's directory is value-escaped", async () => {
    const dir = path.join(tempDir(), FORGED);
    mkdirSync(path.join(dir, ".capdesk"), { recursive: true });
    const r = await both(["init", "--book", dir]);
    expectEscaped(r, "BOOK_EXISTS");
  });

  it("CONFIG_INVALID: an unknown key read from the book goes to field, escaped", async () => {
    const root = makeBook();
    writeFileSync(
      path.join(root, ".capdesk/config.yaml"),
      stringifyBook({
        schema: 1,
        approval_mode: "chat",
        dispatch: "auto",
        git: { autocommit: true },
        [FORGED]: 1,
      }),
    );
    // CAP-009 class B: the hand edit is recorded, so the read-side scan adds no
    // OUT_OF_BAND_PENDING warning and the rendering under test is unchanged.
    recordHandEdit(root, ".capdesk/config.yaml");
    const r = await both(["test", "read", "--book", root]);
    expectEscaped(r, "CONFIG_INVALID");
    expect(r.body.errors[0]).toMatchObject({
      message: "unknown key",
      field: FORGED,
    });
    expect(r.body.errors[0]?.message).not.toContain("forged");
  });

  it("PATH_REFUSED: the refused path from argv goes to file, escaped", async () => {
    const root = makeBook();
    const p = `.git/${FORGED}`;
    const r = await both(["test", "write", p, "--book", root]);
    expectEscaped(r, "PATH_REFUSED");
    expect(r.body.errors[0]?.file).toBe(p);
  });
});

describe("parseBook reads back what CAP-055's stringifyBook writes", () => {
  // Both ends of every ADR range, plus C0 controls the YAML library escapes itself.
  const members = ADR_RANGES.flatMap(([a, b]) => [a, b]).map((cp) =>
    String.fromCodePoint(cp),
  );
  const controls = ["\0", "\t", "\n", "\r", "\u001b"];

  it("round-trips every range bound and C0 control, in keys and values, exactly", () => {
    const value = {
      plain: "auto",
      joined: [...members, ...controls].join(""),
      list: [...members, ...controls].map((c) => `a${c}b`),
      ...Object.fromEntries(members.map((c, i) => [`k${c}${String(i)}`, c])),
      nested: { [`${RLO}x`]: { [TAG_A]: FORGED } },
    };
    const yaml = stringifyBook(value);
    expect(rawMembers(yaml)).toEqual([]);
    expect(parseBook(yaml)).toEqual({ ok: true, value });
  });

  it.each([
    "NO",
    "yes",
    "on",
    "null",
    "~",
    "1.0",
    "0x1f",
    "2026-11-28",
    "<<x",
    "!x",
  ])("keeps %j a string through the double-quoted form", (s) => {
    expect(parseBook(stringifyBook({ v: s, list: [s] }))).toEqual({
      ok: true,
      value: { v: s, list: [s] },
    });
  });

  it("reads an escape-set YAML escape in a hand-written file as the member", () => {
    expect(parseBook(`"a": "x${BS}u202ey${BS}U000e0041"\n`)).toEqual({
      ok: true,
      value: { a: `x${RLO}y${TAG_A}` },
    });
  });
});
