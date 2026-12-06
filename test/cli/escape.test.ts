// Text-mode escaping at two levels and JSON escaping through the CLI (ADR-0007
// Output and ADR-0002 rule 4, gf-arch15; CAP-055 criteria 5 to 8). Characters
// are written as \u{...} or built from their code point, and every expected
// escape is built from a backslash character.
import { describe, expect, it } from "vitest";
import type { CommandSpec } from "../../src/cli/commands.js";
import { run, type Io } from "../../src/cli/main.js";
import { fail, succeed } from "../../src/core/result.js";

const BS = String.fromCharCode(92);
const io: Io = {
  now: new Date(2026, 10, 27, 12, 0),
  env: {},
  cwd: "/x",
  host: "test-host",
  pid: 1,
};

/** A test command whose handler is `handler`; it takes --as-of. */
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

/** A command that fails with one usage error carrying `field`. */
const failsWithField = (field: string) =>
  probe((args) =>
    fail("p", args.asOf, [
      {
        code: "FLAG_VALUE_INVALID",
        message: "bad value",
        field,
        hint: "fix it",
      },
    ]),
  );

const capdeskLines = (s: string) =>
  s.split("\n").filter((line) => line.startsWith("capdesk:"));

describe("the value escape on problem lines", () => {
  it("never lets a value start a forged capdesk: line (criterion 5)", async () => {
    const result = await run(["p"], io, [failsWithField("x\ncapdesk: ok")]);
    expect(result.code).toBe(2);
    expect(capdeskLines(result.stderr)).toEqual([
      `capdesk: FLAG_VALUE_INVALID: bad value (field: x${BS}x0acapdesk: ok)`,
    ]);
    expect(result.stderr).toBe(
      `capdesk: FLAG_VALUE_INVALID: bad value (field: x${BS}x0acapdesk: ok)\n  hint: fix it\n`,
    );
  });

  it("writes tab, CR, ESC, U+009B and U+E0041 in a field as escapes (criterion 7)", async () => {
    const raw = ["\t", "\r", "\x1b", String.fromCodePoint(0x9b), "\u{e0041}"];
    const result = await run(["p"], io, [failsWithField(raw.join("|"))]);
    expect(result.stderr).toContain(
      `(field: ${BS}x09|${BS}x0d|${BS}x1b|${BS}x9b|${BS}u{e0041})`,
    );
    for (const c of raw) expect(result.stderr).not.toContain(c);
  });

  it("escapes message, hint and file too", async () => {
    const rlo = "\u{202e}";
    const reg = [
      probe((args) =>
        fail("p", args.asOf, [
          {
            code: "FLAG_VALUE_INVALID",
            message: `m${rlo}`,
            file: `f\n${rlo}`,
            hint: `h\t${rlo}`,
          },
        ]),
      ),
    ];
    const result = await run(["p"], io, reg);
    expect(result.stderr).toBe(
      `capdesk: FLAG_VALUE_INVALID: m${BS}u{202e} (file: f${BS}x0a${BS}u{202e})\n  hint: h${BS}x09${BS}u{202e}\n`,
    );
  });
});

describe("an argv value holding U+202E (criterion 6)", () => {
  const arg = "\u{202e}1";
  const argv = ["p", `--as-of=${arg}`];
  const reg = () => [probe((args) => succeed("p", args.asOf, {}))];

  it("text mode shows \\u{202e}1 on stderr and no raw U+202E", async () => {
    const result = await run(argv, io, reg());
    expect(result.code).toBe(2);
    expect(result.stderr).toContain(`${BS}u{202e}1`);
    expect(result.stdout + result.stderr).not.toContain("\u{202e}");
  });

  it("--json writes the JSON escape in every place and parses back to the exact argument", async () => {
    const result = await run([...argv, "--json"], io, reg());
    expect(result.stdout).not.toContain("\u{202e}");
    const body = JSON.parse(result.stdout) as {
      as_of: string;
      errors: { message: string }[];
    };
    expect(body.as_of).toBe(arg);
    expect(body.errors[0]?.message.endsWith(`: ${arg}`)).toBe(true);
    // Both places (as_of and the message) hold the 6-character escape.
    expect(result.stdout.split(`${BS}u202e1`)).toHaveLength(3);
  });
});

describe("the document pass on a stack trace (criterion 8)", () => {
  it("escapes ESC and U+202E in the stack and keeps its LF line breaks", async () => {
    const reg = [
      probe(() => {
        throw new Error("boom \x1b[31m \u{202e}");
      }),
    ];
    const result = await run(["p"], io, reg);
    expect(result.code).toBe(1);
    expect(result.stderr).toContain(`Error: boom ${BS}x1b[31m ${BS}u{202e}`);
    expect(result.stderr).not.toContain("\x1b");
    expect(result.stderr).not.toContain("\u{202e}");
    expect(result.stderr).toMatch(/\n {2}stack: {5}at /); // the stack keeps its lines
    expect(capdeskLines(result.stderr)).toEqual([
      `capdesk: INTERNAL_ERROR: boom ${BS}x1b[31m ${BS}u{202e}`,
    ]);
  });
});
