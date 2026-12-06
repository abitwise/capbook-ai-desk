// CAP-072 QE (cap-072-qe) through run(): more lone-surrogate placements in
// .capdesk/config.yaml give one CONFIG_INVALID with the fixed message and the
// scalar's line, and --json stays strict-parser safe (ADR-0001 "YAML strings",
// ADR-0007 gf-arch15; R-066-1, NFR-02). Fixtures hold the escape as source text.
import { writeFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import type { CommandSpec } from "../../src/cli/commands.js";
import { run, type Io } from "../../src/cli/main.js";
import { loadConfig } from "../../src/core/book/config.js";
import { succeed } from "../../src/core/result.js";
import { HOST, makeBook, NOW } from "../helpers/book.js";

const B = String.fromCharCode(92);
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
  run: (args) => succeed("test read", args.asOf, { figures: 42 }),
  text: () => "read\n",
};
const REGISTRY = [testRead];
const MESSAGE =
  "the config file is not valid YAML: a string holds an unpaired surrogate escape";

const config = (lines: string[]) => `${lines.join("\n")}\n`;
const SCHEMA = '"schema": 1';
const MODE = '"approval_mode": "chat"';
const DISPATCH = '"dispatch": "auto"';
const GIT = '"git":\n  "autocommit": true';

function bookWith(text: string): string {
  const book = makeBook();
  writeFileSync(path.join(book, ".capdesk/config.yaml"), text);
  return book;
}

/** Every string in a parsed JSON value, keys included. */
function strings(value: unknown): string[] {
  if (typeof value === "string") return [value];
  if (Array.isArray(value)) return value.flatMap(strings);
  if (typeof value === "object" && value !== null) {
    return Object.entries(value).flatMap(([k, v]) => [k, ...strings(v)]);
  }
  return [];
}

/** A JSON \udxxx escape whose backslash is not itself escaped. */
const LONE_ESCAPE = /(?<!\\)(?:\\\\)*\\ud[89a-f][0-9a-f]{2}/i;

async function runJson(book: string) {
  const r = await run(["test", "read", "--book", book, "--json"], io, REGISTRY);
  expect(r.stdout).not.toMatch(LONE_ESCAPE);
  const body = JSON.parse(r.stdout) as { ok: boolean; errors: object[] };
  for (const s of strings(body)) expect(s.isWellFormed()).toBe(true);
  return { code: r.code, body };
}

describe("CLI: a lone surrogate elsewhere in the config (criterion 3 edges)", () => {
  it.each([
    [
      "a known key's value (dispatch)",
      config([SCHEMA, MODE, `"dispatch": "auto${B}uD800"`, GIT]),
      3,
    ],
    [
      "a key nested under git",
      config([SCHEMA, MODE, DISPATCH, GIT, `  "x${B}uDC00": 1`]),
      6,
    ],
    [
      "a flow-map key",
      config([
        SCHEMA,
        MODE,
        DISPATCH,
        `"git": {"autocommit": true, "k${B}uD83D": 1}`,
      ]),
      4,
    ],
    [
      "a key longer than the 64-code-point cut, with the escape past the cut",
      config([SCHEMA, MODE, DISPATCH, GIT, `"${"k".repeat(80)}${B}uD83D": 1`]),
      6,
    ],
  ])("gives one CONFIG_INVALID for %s", async (_, text, line) => {
    const book = bookWith(text);
    const { code, body } = await runJson(book);
    const expected = [
      {
        code: "CONFIG_INVALID",
        message: MESSAGE,
        file: ".capdesk/config.yaml",
        line,
      },
    ];
    expect(code).toBe(2);
    expect(body.errors).toEqual(expected);
    expect(body.errors.some((e) => Object.hasOwn(e, "field"))).toBe(false);
    const loaded = loadConfig(book);
    expect(!loaded.ok && loaded.errors).toEqual(expected);
  });

  it("lets an explicit tag win over a lone-surrogate key on an earlier line", async () => {
    const book = bookWith(
      config([
        SCHEMA,
        `? "kk${B}uD83D"\n: 1`,
        MODE,
        `"dispatch": !!str auto`,
        GIT,
      ]),
    );
    const { code, body } = await runJson(book);
    expect(code).toBe(2);
    expect(body.errors).toEqual([
      {
        code: "CONFIG_INVALID",
        message:
          "the config file is not valid YAML: explicit YAML tags are not allowed",
        file: ".capdesk/config.yaml",
        line: 5,
      },
    ]);
  });

  it("loads a config whose comments and single-quoted text hold \\uD83D", async () => {
    const book = bookWith(
      config([`# ${B}uD83D`, SCHEMA, MODE, `${DISPATCH} # ${B}uDC00`, GIT]),
    );
    const { code, body } = await runJson(book);
    expect(code).toBe(0);
    expect(body.ok).toBe(true);
    expect(loadConfig(book).ok).toBe(true);
  });

  // The criterion-3 regex /\\ud[89a-f]../ also matches the JSON text "k\\\\uD83D"
  // (an escaped backslash, then uD83D), so this case uses LONE_ESCAPE instead.
  it("gives a plain unknown key that looks like an escape as itself, well-formed", async () => {
    const book = bookWith(
      config([SCHEMA, MODE, DISPATCH, GIT, `k${B}uD83D: 1`]),
    );
    const { code, body } = await runJson(book);
    expect(code).toBe(2);
    expect(body.errors).toEqual([
      {
        code: "CONFIG_INVALID",
        message: "unknown key",
        file: ".capdesk/config.yaml",
        field: `k${B}uD83D`,
      },
    ]);
  });

  it("LONE_ESCAPE tells a lone escape from an escaped backslash", () => {
    expect(`"k${B}ud83d"`).toMatch(LONE_ESCAPE);
    expect(`"k${B}${B}${B}ud83d"`).toMatch(LONE_ESCAPE);
    expect(`"k${B}${B}ud83d"`).not.toMatch(LONE_ESCAPE);
    expect(`"k${B}${B}uD83D"`).toMatch(/\\ud[89a-f][0-9a-f]{2}/i);
  });
});
