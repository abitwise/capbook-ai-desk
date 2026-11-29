// QE/E2E break tests for the CLI contract (CAP-006, ADR-0007): properties that
// must hold on every argv, the docs code table read strictly, and the stream
// discipline of the real bin.
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import fc from "fast-check";
import { describe, expect, it } from "vitest";
import type { CommandSpec } from "../../src/cli/commands.js";
import { run, type Io } from "../../src/cli/main.js";
import { CODES } from "../../src/core/codes.js";
import { isIsoDate } from "../../src/core/model/date.js";
import { succeed } from "../../src/core/result.js";
import { assertDeterministic } from "../helpers/determinism.js";

const io: Io = {
  now: new Date(2026, 10, 27, 23, 59),
  env: {},
  cwd: "/x",
  host: "test-host",
  pid: 1,
};

const spec = (name: string, extra: Partial<CommandSpec> = {}): CommandSpec => ({
  name,
  summary: `probe ${name}`,
  takesAsOf: true,
  opensBook: false,
  mutates: false,
  options: {},
  positionals: { min: 0, max: 0 },
  run: (args) => succeed(name, args.asOf, { as_of: args.asOf }),
  text: (result) => `as_of=${String(result.data.as_of)}\n`,
  ...extra,
});

const REGISTRY: CommandSpec[] = [
  spec("probe", { positionals: { min: 0, max: 1 } }),
  spec("probe-date", {
    options: { date: { type: "string" }, dry: { type: "boolean" } },
    requiredFlags: ["date"],
  }),
  spec("run start", {
    takesAsOf: false,
    options: { workflow: { type: "string" } },
  }),
  spec("boom", {
    takesAsOf: false,
    run: () => {
      throw new Error("boom \u001b[31m\u009b");
    },
  }),
];

// Tokens that hit every stage, plus control characters a caller could echo.
const TOKENS = [
  "--json",
  "--book",
  "--book=",
  "--as-of",
  "--as-of=2026-02-30",
  "--as-of=2024-02-29",
  "--profile",
  "--version",
  "--help",
  "--date",
  "--date=",
  "--dry",
  "--dry=x",
  "--workflow",
  "--json=x",
  "--bogus",
  "-x",
  "--",
  "-",
  "",
  "2026-11-27",
  "2026-02-30",
  "readonly",
  "monitor",
  "probe",
  "probe-date",
  "run",
  "start",
  "boom",
  "\u001b[31m",
  "\u009b2J",
  "\u007f",
  "a\u0000b",
];

const argvArb = fc.array(
  fc.oneof(
    { weight: 4, arbitrary: fc.constantFrom(...TOKENS) },
    { weight: 1, arbitrary: fc.string({ maxLength: 6 }) },
  ),
  { maxLength: 8 },
);

const jsonOn = (argv: readonly string[]) => {
  const end = argv.indexOf("--");
  return (end === -1 ? argv : argv.slice(0, end)).includes("--json");
};

/** The C0 (but tab and newline), DEL and C1 characters in `s`, as code points. */
function controls(s: string): number[] {
  return [...s]
    .map((c) => c.codePointAt(0) ?? 0)
    .filter(
      (n) => (n < 0x20 && n !== 0x09 && n !== 0x0a) || (n >= 0x7f && n <= 0x9f),
    );
}

describe("CLI contract properties over arbitrary argv (QE)", () => {
  it("exit is 0, 1 or 2; --json is exactly one envelope; ok iff no errors; every code registered", async () => {
    await fc.assert(
      fc.asyncProperty(argvArb, async (argv) => {
        const result = await run([...argv], io, REGISTRY);
        expect([0, 1, 2]).toContain(result.code);
        if (!jsonOn(argv)) return;
        expect(result.stdout.endsWith("\n")).toBe(true);
        expect(result.stdout.indexOf("\n")).toBe(result.stdout.length - 1);
        const body = JSON.parse(result.stdout) as {
          ok: boolean;
          as_of: unknown;
          command: unknown;
          errors: { code: string; message: unknown }[];
          warnings: { code: string }[];
        };
        expect(Object.keys(body)).toEqual([
          "as_of",
          "command",
          "data",
          "errors",
          "ok",
          "warnings",
        ]);
        expect(typeof body.as_of).toBe("string");
        expect(typeof body.command).toBe("string");
        expect(body.ok).toBe(body.errors.length === 0);
        expect(result.code === 0).toBe(body.ok);
        for (const e of body.errors) {
          expect(typeof e.message).toBe("string");
          expect(CODES[e.code as keyof typeof CODES]?.kind).toBe("error");
        }
        for (const w of body.warnings) {
          expect(CODES[w.code as keyof typeof CODES]?.kind).toBe("warning");
        }
        const internal = body.errors.some((e) => e.code === "INTERNAL_ERROR");
        expect(result.code === 1).toBe(internal);
        if (body.ok && body.command === "probe") {
          expect(isIsoDate(body.as_of as string)).toBe(true);
        }
      }),
      { numRuns: 400 },
    );
  });

  it("text mode writes no C0 (but tab and newline), DEL or C1 character, and nothing on stdout on failure", async () => {
    await fc.assert(
      fc.asyncProperty(argvArb, async (argv) => {
        const clean = argv.filter((a) => a !== "--json");
        const result = await run(clean, io, REGISTRY);
        expect(controls(result.stdout)).toEqual([]);
        expect(controls(result.stderr)).toEqual([]);
        if (result.code !== 0) expect(result.stdout).toBe("");
      }),
      { numRuns: 400 },
    );
  });

  it("--json mode writes no ESC byte on stdout or stderr, also from a throw message", async () => {
    const result = await run(["boom", "--json"], io, REGISTRY);
    expect(result.code).toBe(1);
    expect(result.stdout + result.stderr).not.toContain("\u001b");
  });
});

describe("docs/commands.md codes table, read strictly (criterion 5, QE)", () => {
  it("every body row of the ## Codes table is a well-formed code row", () => {
    const doc = readFileSync(
      new URL("../../docs/commands.md", import.meta.url),
      "utf8",
    );
    const start = doc.indexOf("\n## Codes\n");
    expect(start).toBeGreaterThan(-1);
    const rest = doc.slice(start + "\n## Codes\n".length);
    const end = rest.search(/^## /m);
    const rows = (end === -1 ? rest : rest.slice(0, end))
      .split("\n")
      .filter((line) => line.startsWith("|"));
    // Header, separator, then one row per code; a row the criterion-5 parser
    // would skip (no backticks, lower case, other spacing) fails here.
    const body = rows.slice(2);
    expect(rows[0]).toMatch(/^\| Code +\| Kind +\| Exit +\|/);
    expect(rows[1]).toMatch(/^\| -+ \|/);
    const malformed = body.filter(
      (line) => !/^\| `[A-Z][A-Z0-9]*(_[A-Z0-9]+)*` +\|/.test(line),
    );
    expect(malformed).toEqual([]);
    expect(body).toHaveLength(Object.keys(CODES).length);
  });
});

const node = process.execPath;
const bin = fileURLToPath(new URL("../../dist/cli/index.js", import.meta.url));
const probeBin = fileURLToPath(
  new URL("../fixtures/cli/probe-bin.mjs", import.meta.url),
);

function spawn(args: string[]) {
  const env: Record<string, string> = { NODE_NO_WARNINGS: "1", TZ: "UTC" };
  if (process.env.PATH !== undefined) env.PATH = process.env.PATH;
  const r = spawnSync(node, args, { env, encoding: "utf8", timeout: 30_000 });
  return { code: r.status, stdout: r.stdout, stderr: r.stderr };
}

describe(
  "real bin stream discipline (ADR-0007 Output, QE)",
  { timeout: 60_000 },
  () => {
    it("a text-mode usage error: empty stdout, the code on stderr, exit 2", () => {
      const r = spawn([bin, "frobnicate"]);
      expect(r.code).toBe(2);
      expect(r.stdout).toBe("");
      expect(r.stderr).toMatch(/^capdesk: COMMAND_UNKNOWN: /);
    });

    it("a --json usage error and a --json success write nothing on stderr", () => {
      const bad = spawn([bin, "frobnicate", "--json"]);
      expect(bad.code).toBe(2);
      expect(bad.stderr).toBe("");
      const ok = spawn([bin, "--version", "--json"]);
      expect(ok.code).toBe(0);
      expect(ok.stderr).toBe("");
    });

    it("a text-mode success writes nothing on stderr", () => {
      const r = spawn([probeBin, "probe", "--as-of", "2026-11-27"]);
      expect(r.code).toBe(0);
      expect(r.stdout).toBe("as_of=2026-11-27\n");
      expect(r.stderr).toBe("");
    });

    it("escapes echoed C1 and DEL in text mode", () => {
      const r = spawn([probeBin, "probe", "--as-of", "\u009b2J\u007f"]);
      expect(r.code).toBe(2);
      expect(r.stderr).toContain("\\x9b2J\\x7f");
      expect(controls(r.stdout + r.stderr)).toEqual([]);
    });

    it("NFR-01: --help text and a refused command with --as-of are byte-identical across TZ, locale and clock", () => {
      assertDeterministic(node, [bin, "--help"]);
      assertDeterministic(
        node,
        [bin, "frobnicate", "--as-of", "2026-11-27", "--json"],
        { expectStatus: 2 },
      );
    });
  },
);
