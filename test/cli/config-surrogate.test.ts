// CAP-072 T5 through run(): a config key holding an unpaired surrogate escape
// gives one CONFIG_INVALID with a fixed message and a line, and --json writes
// no \udxxx escape (ADR-0001 "YAML strings", ADR-0007 gf-arch15, both gf-arch37;
// R-066-1, NFR-02). The fixture holds the backslash escape as source text.
import { writeFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import type { CommandSpec } from "../../src/cli/commands.js";
import { run, type Io } from "../../src/cli/main.js";
import { configYaml, loadConfig } from "../../src/core/book/config.js";
import { succeed } from "../../src/core/result.js";
import { HOST, makeBook, NOW, recordHandEdit } from "../helpers/book.js";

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

/** A book made by init whose config gains a lone-surrogate key on line 6. */
function bookWithSurrogateKey(): string {
  const book = makeBook();
  const text = `${configYaml("auto")}? "kk\\uD83D"\n: 1\n`;
  expect(text.split("\n")[5]).toBe('? "kk\\uD83D"');
  writeFileSync(path.join(book, ".capdesk/config.yaml"), text);
  // CAP-009 class B: the hand edit is recorded, so the read-side scan adds no
  // OUT_OF_BAND_PENDING warning and the rendering under test is unchanged.
  recordHandEdit(book, ".capdesk/config.yaml");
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

const argv = (book: string) => ["test", "read", "--book", book];

describe("CLI: a lone-surrogate config key (criterion 3)", () => {
  it("--json gives one CONFIG_INVALID with the line and no surrogate escape", async () => {
    const book = bookWithSurrogateKey();
    const result = await run([...argv(book), "--json"], io, REGISTRY);
    expect(result.code).toBe(2);
    const body = JSON.parse(result.stdout) as { errors: object[] };
    const expected = [
      {
        code: "CONFIG_INVALID",
        message: MESSAGE,
        file: ".capdesk/config.yaml",
        line: 6,
      },
    ];
    expect(body.errors).toEqual(expected);
    expect(body.errors.some((e) => Object.hasOwn(e, "field"))).toBe(false);
    const loaded = loadConfig(book);
    expect(loaded.ok).toBe(false);
    expect(!loaded.ok && loaded.errors).toEqual(expected);
    for (const s of strings(body)) expect(s.isWellFormed()).toBe(true);
    expect(result.stdout).not.toMatch(/\\ud[89a-f][0-9a-f]{2}/i);
  });

  it("text mode writes the same message on one capdesk line, no U+FFFD", async () => {
    const book = bookWithSurrogateKey();
    const result = await run(argv(book), io, REGISTRY);
    expect(result.code).toBe(2);
    const lines = result.stderr
      .split("\n")
      .filter((line) => line.startsWith("capdesk:"));
    expect(lines).toHaveLength(1);
    expect(lines[0]).toContain(MESSAGE);
    for (const text of [result.stdout, result.stderr]) {
      expect(text).not.toContain("�");
    }
  });
});
