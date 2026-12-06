// CAP-066 through run(): the bounded config check as the CLI renders it
// (ADR-0007 Output, ADR-0020 rule 1). The probe command is only reached past
// the book gate; every config is built in code.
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

const INIT = configYaml("auto");
const k = (n: number) => "k".repeat(n);
const keys = (n: number, pad: number) =>
  Array.from({ length: n }, (_, i) => `u${String(i).padStart(pad, "0")}: 1\n`);

interface Envelope {
  ok: boolean;
  data: Record<string, unknown>;
  errors: {
    code: string;
    message: string;
    file?: string;
    field?: string;
    line?: number;
    hint?: string;
  }[];
}

/** A book whose config holds `text`, and the library's problems for it. */
function bookWith(text: string) {
  const book = makeBook();
  writeFileSync(path.join(book, ".capdesk/config.yaml"), text);
  // CAP-009 class B: the hand edit is recorded, so the read-side scan adds no
  // OUT_OF_BAND_PENDING warning and the rendering under test is unchanged.
  recordHandEdit(book, ".capdesk/config.yaml");
  const loaded = loadConfig(book);
  if (loaded.ok) throw new Error("expected a refusal");
  return { book, expected: loaded.errors };
}

const argv = (book: string) => ["test", "read", "--book", book];

async function asJson(book: string) {
  const result = await run([...argv(book), "--json"], io, REGISTRY);
  return { ...result, body: JSON.parse(result.stdout) as Envelope };
}

const capdeskLines = (text: string) =>
  text.split("\n").filter((line) => line.startsWith("capdesk:"));

describe("CLI: a cut key cannot forge a line (criterion 3)", () => {
  const forged = `${INIT}? "${k(60000)}\\ncapdesk: OK: forged"\n: 1\n`;

  it("--json carries the library problem and an empty data", async () => {
    const { book, expected } = bookWith(forged);
    const { code, body } = await asJson(book);
    expect(code).toBe(2);
    expect(body.ok).toBe(false);
    expect(body.errors).toHaveLength(1);
    expect(body.errors).toEqual(expected);
    expect(body.data).toEqual({});
  });

  it("text mode writes one capdesk line of 170 bytes and no hint", async () => {
    const { book } = bookWith(forged);
    const result = await run(argv(book), io, REGISTRY);
    expect(result.code).toBe(2);
    expect(capdeskLines(result.stderr)).toHaveLength(1);
    expect(result.stderr).not.toContain("  hint:");
    // The 170 bytes are counted with the LF the renderer writes after the line.
    expect(Buffer.byteLength(result.stderr)).toBe(170);
    expect(result.stderr.split("\n")).toHaveLength(2);
    for (const text of [result.stdout, result.stderr]) {
      expect(text).not.toContain("capdesk: OK");
    }
  });
});

describe("CLI: 5000 faults give 201 problems (criterion 4)", () => {
  // 5000 keys parse in about half a second; leave room for a loaded coverage run.
  const SLOW = 30_000;
  const many = () => bookWith(`${INIT}${keys(5000, 4).join("")}`);

  it(
    "--json lists the library's 201 errors, empty data, no errors_total",
    async () => {
      const { book, expected } = many();
      const { code, body } = await asJson(book);
      expect(code).toBe(2);
      expect(body.errors).toHaveLength(201);
      expect(body.errors).toEqual(expected);
      expect(body.data).toEqual({});
      expect(body).not.toHaveProperty("errors_total");
      expect(body).not.toHaveProperty("data.errors_total");
    },
    SLOW,
  );

  it(
    "text mode writes 201 capdesk lines, no hint, the last of 117 bytes",
    async () => {
      const { book } = many();
      const result = await run(argv(book), io, REGISTRY);
      expect(result.code).toBe(2);
      const lines = capdeskLines(result.stderr);
      expect(lines).toHaveLength(201);
      expect(result.stderr).not.toContain("  hint:");
      // Last line counted with its LF, as the renderer writes it.
      expect(Buffer.byteLength(`${lines[200]}\n`)).toBe(117);
      expect(lines[200]).toContain("the config file has 5000 faults");
    },
    SLOW,
  );

  it(
    "gives byte-identical output on two runs in each mode (NFR-01)",
    async () => {
      const { book } = many();
      for (const extra of [[], ["--json"]]) {
        const a = await run([...argv(book), ...extra], io, REGISTRY);
        const b = await run([...argv(book), ...extra], io, REGISTRY);
        expect(b).toEqual(a);
      }
    },
    SLOW,
  );
});

describe("CLI: an oversized config is one problem (criterion 6)", () => {
  const cases: [string, () => string][] = [
    ["a comment-padded file", () => `${INIT}#${"x".repeat(65537)}\n`],
    ["20000 unknown keys", () => `${INIT}${keys(20000, 5).join("")}`],
    [
      "a 200000-character key",
      () => `${INIT}? "${k(200000)}\\ncapdesk: OK: forged"\n: 1\n`,
    ],
  ];
  it.each(cases)("%s", async (_name, make) => {
    const text = make();
    expect(Buffer.byteLength(text)).toBeGreaterThan(65536);
    const { book } = bookWith(text);
    const json = await asJson(book);
    expect(json.code).toBe(2);
    expect(json.body.errors).toHaveLength(1);
    expect(json.body.errors[0]?.message).toBe(
      "the config file is larger than 65536 bytes",
    );
    expect(json.body.data).toEqual({});
    const plain = await run(argv(book), io, REGISTRY);
    expect(plain.code).toBe(2);
    expect(capdeskLines(plain.stderr)).toHaveLength(1);
  });
});
