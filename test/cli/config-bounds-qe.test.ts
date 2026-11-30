// CAP-066 QE (cap-066-qe) through run(): the bound at exactly 65536 and 65537
// bytes, the cap at 199, 200 and 201, and the cut values and determinism as
// the CLI renders them (ADR-0020 rule 1, ADR-0007 Output gf-arch32). The probe
// command is reached only past the book gate; every config is built in code.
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
const FILE = ".capdesk/config.yaml";
const TOO_LARGE_LINE =
  "capdesk: CONFIG_INVALID: the config file is larger than 65536 bytes (file: .capdesk/config.yaml)\n";
const k = (n: number) => "k".repeat(n);
const keys = (n: number) =>
  Array.from(
    { length: n },
    (_, i) => `u${String(i).padStart(3, "0")}: 1\n`,
  ).join("");

function bookWith(text: string): string {
  const book = makeBook();
  writeFileSync(path.join(book, FILE), text);
  // CAP-009 class B: the hand edit is recorded, so the read-side scan adds no
  // OUT_OF_BAND_PENDING warning and the rendering under test is unchanged.
  recordHandEdit(book, FILE);
  return book;
}

function padded(size: number): string {
  const room = size - Buffer.byteLength(INIT) - "#\n".length;
  const text = `${INIT}#${"x".repeat(room)}\n`;
  expect(Buffer.byteLength(text)).toBe(size);
  return text;
}

const argv = (book: string) => ["test", "read", "--book", book];
const capdeskLines = (text: string) =>
  text.split("\n").filter((line) => line.startsWith("capdesk:"));

describe("QE CLI: the read bound at exactly 65536 and 65537 bytes", () => {
  it("65536 bytes pass the book gate and the command runs", async () => {
    const book = bookWith(padded(65536));
    const text = await run(argv(book), io, REGISTRY);
    expect(text).toMatchObject({ code: 0, stdout: "read\n", stderr: "" });
    const json = await run([...argv(book), "--json"], io, REGISTRY);
    expect(json.code).toBe(0);
    expect(JSON.parse(json.stdout)).toMatchObject({
      ok: true,
      data: { figures: 42 },
    });
  });

  it("65537 bytes give exit 2 and exactly one fixed size line", async () => {
    const book = bookWith(padded(65537));
    const text = await run(argv(book), io, REGISTRY);
    expect(text.code).toBe(2);
    expect(text.stdout).toBe("");
    expect(text.stderr).toBe(TOO_LARGE_LINE);
    const json = await run([...argv(book), "--json"], io, REGISTRY);
    expect(json.code).toBe(2);
    const body = JSON.parse(json.stdout) as Record<string, unknown>;
    expect(body.errors).toEqual([
      {
        code: "CONFIG_INVALID",
        message: "the config file is larger than 65536 bytes",
        file: FILE,
      },
    ]);
    expect(body.data).toEqual({});
  });
});

describe("QE CLI: the cap at 199, 200 and 201 faults", () => {
  it.each([
    [199, 199, false],
    [200, 200, false],
    [201, 201, true],
  ] as const)(
    "%i unknown keys give %i capdesk lines (count line: %s)",
    async (n, expectedLines, counted) => {
      const book = bookWith(`${INIT}${keys(n)}`);
      const text = await run(argv(book), io, REGISTRY);
      expect(text.code).toBe(2);
      const lines = capdeskLines(text.stderr);
      expect(lines).toHaveLength(expectedLines);
      expect(text.stderr).not.toContain("  hint:");
      const last = lines.at(-1) ?? "";
      if (counted) {
        expect(`${last}\n`).toBe(
          "capdesk: CONFIG_INVALID: the config file has 201 faults; only the first 200 are listed (file: .capdesk/config.yaml)\n",
        );
      } else {
        expect(last).not.toContain("faults");
      }
      const json = await run([...argv(book), "--json"], io, REGISTRY);
      const body = JSON.parse(json.stdout) as {
        errors: unknown[];
        data: unknown;
      };
      expect(body.errors).toHaveLength(expectedLines);
      expect(body.data).toEqual({});
    },
  );
});

describe("QE CLI: cut values travel unchanged and deterministically", () => {
  const cases = [
    ["a 65-code-point ASCII key", `${k(65)}: 1\n`, `${k(64)}...`],
    [
      "65 astral characters",
      `${"\u{1F600}".repeat(65)}: 1\n`,
      `${"\u{1F600}".repeat(64)}...`,
    ],
    [
      "63 k then an astral character",
      `${k(63)}\u{1F600}kk: 1\n`,
      `${k(63)}\u{1F600}...`,
    ],
  ] as const;

  it.each(cases)(
    "%s: --json field equals the library cut",
    async (_n, extra, field) => {
      const book = bookWith(`${INIT}${extra}`);
      const loaded = loadConfig(book);
      expect(loaded.ok).toBe(false);
      const json = await run([...argv(book), "--json"], io, REGISTRY);
      expect(json.code).toBe(2);
      const body = JSON.parse(json.stdout) as {
        errors: { field?: string; message: string }[];
      };
      expect(body.errors).toEqual(loaded.ok ? [] : loaded.errors);
      expect(body.errors).toHaveLength(1);
      expect(body.errors[0]?.field).toBe(field);
      expect(body.errors[0]?.message).toBe(
        "unknown key (key cut to 64 code points)",
      );
    },
  );

  it.each(cases)(
    "%s: two runs per mode are byte-identical (NFR-01)",
    async (_n, extra) => {
      const book = bookWith(`${INIT}${extra}`);
      for (const more of [[], ["--json"]]) {
        const a = await run([...argv(book), ...more], io, REGISTRY);
        const b = await run([...argv(book), ...more], io, REGISTRY);
        expect(b).toEqual(a);
        expect(a.code).toBe(2);
      }
    },
  );

  it("criterion 3 --json field is exactly 64 k plus the marker (67 characters)", async () => {
    const book = bookWith(
      `${INIT}? "${k(60000)}\\ncapdesk: OK: forged"\n: 1\n`,
    );
    const json = await run([...argv(book), "--json"], io, REGISTRY);
    const body = JSON.parse(json.stdout) as { errors: { field?: string }[] };
    expect(body.errors[0]?.field).toBe(`${k(64)}...`);
    expect(json.stdout).not.toContain("capdesk: OK");
    expect(json.stdout.length).toBeLessThan(1000);
  });
});
