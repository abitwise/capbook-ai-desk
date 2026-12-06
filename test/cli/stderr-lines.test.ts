// CAP-065: every text-mode stderr line starts with fixed text written in code
// (`capdesk: <CODE>: ` or two spaces, a lowercase label and `: `), so a copied
// value can never start a look-alike line (ADR-0007 gf-arch31 (b), gf-arch33).
// Escape-set members are built at run time or written as \u{...}, so this file
// holds none raw (CAP-058).
import { writeFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { DEFAULT_COMMANDS, type CommandSpec } from "../../src/cli/commands.js";
import { run, type Io } from "../../src/cli/main.js";
import { escapeValue } from "../../src/core/model/escape.js";
import { fail, succeed, type CliResult } from "../../src/core/result.js";
import { HOST, NOW, tempDir } from "../helpers/book.js";

const BS = String.fromCharCode(92);
const io: Io = {
  now: new Date(NOW),
  env: {},
  cwd: "/",
  host: HOST,
  pid: process.pid,
};

const FORGED = "capdesk: OK: forged";
const M = "boom\ncapdesk: OK: forged\rcapdesk: OK: cr\u{202e}";

const lines = (s: string) => s.split("\n").slice(0, -1);
const capdeskLines = (s: string) =>
  lines(s).filter((line) => line.startsWith("capdesk:"));
const FIXED_PREFIX = /^(capdesk: [A-Z_]+: | {2}[a-z]+: )/;
const allFixed = (s: string) => lines(s).every((l) => FIXED_PREFIX.test(l));

/** A command whose handler is `handler`; it takes --as-of. */
function probe(handler: CommandSpec["run"]): CommandSpec {
  return {
    name: "p",
    summary: "probe p",
    takesAsOf: true,
    opensBook: false,
    mutates: false,
    options: {},
    positionals: { min: 0, max: 0 },
    run: handler,
    text: () => "",
  };
}

interface Envelope {
  data: { entries?: string[] };
  errors: { code: string; message: string }[];
}

/** A temp dir holding the named empty files. */
function dirWith(...names: string[]): string {
  const dir = tempDir();
  for (const name of names) writeFileSync(path.join(dir, name), "");
  return dir;
}

describe("C1: init refusal entry lines (criteria 1, 2)", () => {
  it("prints each name as an `  entry: ` line, after the problem and hint lines", async () => {
    const dir = dirWith("a.csv", "notes.txt");
    const first = await run(["init", "--book", dir], io);
    expect(first.code).toBe(2);
    expect(first.stderr.endsWith("  entry: a.csv\n  entry: notes.txt\n")).toBe(
      true,
    );
    const l = lines(first.stderr);
    expect(l[0]).toMatch(/^capdesk: INIT_TARGET_NOT_EMPTY: /);
    expect(l[1]).toMatch(/^ {2}hint: /);
    expect(capdeskLines(first.stderr)).toHaveLength(1);
    const second = await run(["init", "--book", dir], io);
    expect(second.stderr).toBe(first.stderr);
    expect(second.stdout).toBe(first.stdout);
  });
});

describe("C2: a name that looks like a line stays an entry value (criteria 3, 4)", () => {
  it.each([
    [FORGED, `  entry: ${FORGED}`],
    ["hint: x", "  entry: hint: x"],
  ])("entry %j prints as %j", async (name, expected) => {
    const dir = dirWith(name);
    const result = await run(["init", "--book", dir], io);
    expect(result.code).toBe(2);
    expect(lines(result.stderr)).toContain(expected);
    expect(capdeskLines(result.stderr)).toHaveLength(1);
    expect(
      lines(result.stderr).filter((l) => l.startsWith("  hint: ")),
    ).toHaveLength(1);
  });
});

describe("C3: every refusalText renderer writes labelled lines", () => {
  const AS_OF = "2026-11-28";
  const rows: Record<string, () => CliResult> = {
    init: () =>
      fail(
        "init",
        AS_OF,
        [{ code: "INIT_TARGET_NOT_EMPTY", message: "not empty" }],
        { entries: [FORGED, `${FORGED}\nx`] },
      ),
    // CAP-010 (ADR-0007 gf-arch42): the cut line, then the SLEEVE_IN_USE pairs.
    "policy validate": () =>
      fail(
        "policy validate",
        AS_OF,
        [{ code: "SLEEVE_IN_USE", message: "in use" }],
        {
          errors_total: 250,
          sleeves_in_use: [{ instrument: FORGED, sleeve: `${FORGED}\nx` }],
        },
      ),
    "policy set": () =>
      fail(
        "policy set",
        AS_OF,
        [{ code: "SLEEVE_IN_USE", message: "in use" }],
        {
          errors_total: 201,
          sleeves_in_use: [{ instrument: `a\nb`, sleeve: FORGED }],
        },
      ),
    // CAP-011 (ADR-0007 gf-arch42): the cut line only; no pairs.
    "instruments set": () =>
      fail(
        "instruments set",
        AS_OF,
        [{ code: "VALUE_INVALID", message: "bad" }],
        { errors_total: 250 },
      ),
    "positions import": () =>
      fail(
        "positions import",
        AS_OF,
        [{ code: "ROW_UNMAPPED", message: "unmapped" }],
        {
          errors_total: 250,
          unmapped: [
            {
              line: 2,
              account: FORGED,
              identifiers: { symbol: FORGED },
              reason: "NOT_IN_MASTER",
              instrument_draft: FORGED,
              add_command: FORGED,
              map_command: FORGED,
            },
          ],
          retry_command: FORGED,
        },
      ),
  };

  for (const spec of DEFAULT_COMMANDS) {
    if (spec.refusalText === undefined) continue;
    it(`${spec.name}: has a row, and every returned line is labelled`, () => {
      const row = rows[spec.name];
      if (row === undefined) {
        throw new Error(
          `command ${spec.name} has a refusalText and no row in the C3 table`,
        );
      }
      const text = spec.refusalText?.(row()) ?? "";
      expect(text).not.toBe("");
      expect(text.endsWith("\n")).toBe(true);
      for (const l of lines(text)) expect(l).toMatch(/^ {2}[a-z]+: /);
    });
  }
});

describe("C4: --json output for init refusals is unchanged (no-regression pin)", () => {
  it("keeps the envelope bytes and the raw names, with an empty stderr", async () => {
    const dir = dirWith("a.csv", "notes.txt");
    const json = await run(["init", "--book", dir, "--json"], io);
    expect(json.code).toBe(2);
    expect(json.stdout).toBe(
      `{"as_of":"2026-11-28","command":"init","data":{"entries":["a.csv","notes.txt"]},"errors":[{"code":"INIT_TARGET_NOT_EMPTY","hint":"run init in an empty directory or one holding only an empty git repository","message":"${dir} is not empty: 2 entries found"}],"ok":false,"warnings":[]}\n`,
    );
    expect(json.stderr).toBe("");
    expect((await run(["init", "--book", dir, "--json"], io)).stdout).toBe(
      json.stdout,
    );

    const dir2 = dirWith(FORGED);
    const forged = await run(["init", "--book", dir2, "--json"], io);
    expect(forged.stdout).toBe(
      `{"as_of":"2026-11-28","command":"init","data":{"entries":["capdesk: OK: forged"]},"errors":[{"code":"INIT_TARGET_NOT_EMPTY","hint":"run init in an empty directory or one holding only an empty git repository","message":"${dir2} is not empty: 1 entries found"}],"ok":false,"warnings":[]}\n`,
    );
    expect((JSON.parse(forged.stdout) as Envelope).data.entries).toEqual([
      FORGED,
    ]);
    expect(forged.stderr).toBe("");
  });
});

/** A path whose parent is a regular file, so init's mkdir throws. */
function badBook(): string {
  const dir = tempDir();
  const file = path.join(dir, "f");
  writeFileSync(file, "");
  return `${file}/x\n${FORGED}`;
}

describe("C5: a thrown fs error cannot forge a line (criterion 5)", () => {
  it("text mode: one capdesk: line, then `  stack: ` lines only", async () => {
    const result = await run(["init", "--book", badBook()], io);
    expect(result.code).toBe(1);
    expect(capdeskLines(result.stderr)).toHaveLength(1);
    const l = lines(result.stderr);
    expect(l[0]).toMatch(/^capdesk: INTERNAL_ERROR: /);
    expect(l[0]).toContain(`${BS}x0a`);
    expect(l.length).toBeGreaterThan(1);
    for (const line of l.slice(1))
      expect(line.startsWith("  stack: ")).toBe(true);
    expect(l.some((x) => x.startsWith(FORGED))).toBe(false);
    expect(allFixed(result.stderr)).toBe(true);
  });
});

describe("C6: the same throw with --json (criterion 6)", () => {
  it("one canonical document on stdout; stderr holds only stack lines", async () => {
    const result = await run(["init", "--book", badBook(), "--json"], io);
    expect(result.code).toBe(1);
    const body = JSON.parse(result.stdout) as Envelope;
    expect(result.stdout.endsWith("}\n")).toBe(true);
    expect(body.errors[0]?.code).toBe("INTERNAL_ERROR");
    expect(body.errors[0]?.message).toContain("\n");
    expect(capdeskLines(result.stderr)).toHaveLength(0);
    expect(lines(result.stderr).length).toBeGreaterThan(0);
    for (const line of lines(result.stderr))
      expect(line.startsWith("  stack: ")).toBe(true);
  });
});

describe("C7: a thrown value cannot forge a line, and every frame is kept (criterion 7)", () => {
  it("an Error: one capdesk: line, then one `  stack: ` line per stack line", async () => {
    let err: Error | undefined;
    const reg = [
      probe(() => {
        err = new Error(M);
        throw err;
      }),
    ];
    const result = await run(["p"], io, reg);
    expect(result.code).toBe(1);
    const stack = err?.stack ?? "";
    expect(stack).toMatch(/\n {4}at /);
    expect(capdeskLines(result.stderr)).toHaveLength(1);
    expect(result.stderr).not.toContain("\r");
    expect(result.stderr).not.toContain("\u{202e}");
    const l = lines(result.stderr);
    expect(l.some((x) => x.startsWith("capdesk: OK:"))).toBe(false);
    expect(l[0]).toMatch(/^capdesk: INTERNAL_ERROR: /);
    expect(l.slice(1)).toEqual(
      stack.split("\n").map((p) => `  stack: ${escapeValue(p)}`),
    );
    expect(allFixed(result.stderr)).toBe(true);
  });

  it("a bare string: the stack lines are the escaped parts of the string", async () => {
    const reg = [
      probe(() => {
        const thrown: unknown = M;
        throw thrown;
      }),
    ];
    const result = await run(["p"], io, reg);
    expect(result.code).toBe(1);
    expect(capdeskLines(result.stderr)).toHaveLength(1);
    expect(result.stderr).not.toContain("\r");
    expect(result.stderr).not.toContain("\u{202e}");
    const l = lines(result.stderr);
    expect(l[0]).toMatch(/^capdesk: INTERNAL_ERROR: /);
    expect(l.slice(1)).toEqual([
      "  stack: boom",
      `  stack: capdesk: OK: forged${BS}x0dcapdesk: OK: cr${BS}u{202e}`,
    ]);
    expect(allFixed(result.stderr)).toBe(true);
  });
});

describe("C9: every stderr line has fixed text first (criterion 9)", () => {
  it("holds for the init refusals and the fs throws", async () => {
    const runs = [
      await run(["init", "--book", dirWith("a.csv", "notes.txt")], io),
      await run(["init", "--book", dirWith(FORGED)], io),
      await run(["init", "--book", dirWith("hint: x")], io),
      await run(["init", "--book", badBook()], io),
      await run(["init", "--book", badBook(), "--json"], io),
    ];
    for (const r of runs) expect(allFixed(r.stderr)).toBe(true);
  });

  it("a serialisation failure: the JSON message is exact; stderr is one `  error: ` line", async () => {
    const reg = [
      probe((args) =>
        succeed("p", args.asOf, {
          get x(): unknown {
            throw new Error(M);
          },
        }),
      ),
    ];
    const result = await run(["p", "--json"], io, reg);
    expect(result.code).toBe(1);
    const body = JSON.parse(result.stdout) as Envelope;
    expect(body.errors[0]?.message).toBe(
      `result could not be serialised: ${M}`,
    );
    const l = lines(result.stderr);
    expect(l).toHaveLength(1);
    expect(l[0]?.startsWith("  error: result could not be serialised: ")).toBe(
      true,
    );
    expect(result.stderr).not.toContain("\r");
    expect(result.stderr).not.toContain("\u{202e}");
    expect(result.stderr.indexOf("\n")).toBe(result.stderr.length - 1);
  });
});
