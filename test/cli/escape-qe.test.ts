// QE (CAP-055): text-mode and JSON escaping cases the engineer's tests leave
// open. Each case fails on a hand mutation that the existing suite survives:
// the value escape dropped from `message`, the document pass dropped from text
// stdout. Characters are written as \u{...} or built from their code point, and
// every expected escape is built from a backslash character (criterion 19).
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
const inAdrSet = (cp: number) =>
  ADR_RANGES.some(([a, b]) => cp >= a && cp <= b);
/** Raw members of the set, and C0 controls other than LF and tab. */
const forbidden = (s: string) =>
  [...s]
    .map((c) => c.codePointAt(0) ?? 0)
    .filter((cp) => inAdrSet(cp) || (cp <= 0x1f && cp !== 0x0a && cp !== 0x09));

function probe(
  handler: CommandSpec["run"],
  text: CommandSpec["text"] = () => "",
): CommandSpec {
  return {
    name: "p",
    summary: "probe p",
    takesAsOf: true,
    opensBook: false,
    mutates: false,
    options: {},
    positionals: { min: 0, max: 0 },
    run: handler,
    text,
  };
}

const capdeskLines = (s: string) =>
  s.split("\n").filter((line) => line.startsWith("capdesk:"));

describe("QE: the value escape on message and hint (ADR-0007 Output, level 1)", () => {
  it("a message or hint holding LF cannot start a forged capdesk: line", async () => {
    const forged = "x\ncapdesk: OK: forged\r\u{2028}y";
    const reg = [
      probe((args) =>
        fail("p", args.asOf, [
          { code: "FLAG_VALUE_INVALID", message: forged, hint: forged },
        ]),
      ),
    ];
    const result = await run(["p"], io, reg);
    const shown = `x${BS}x0acapdesk: OK: forged${BS}x0d${BS}u{2028}y`;
    expect(capdeskLines(result.stderr)).toEqual([
      `capdesk: FLAG_VALUE_INVALID: ${shown}`,
    ]);
    expect(result.stderr).toBe(
      `capdesk: FLAG_VALUE_INVALID: ${shown}\n  hint: ${shown}\n`,
    );
  });

  it("a warning's message and field go through the value escape too", async () => {
    const reg = [
      probe((args) =>
        succeed("p", args.asOf, {}, [
          {
            code: "DISPATCH_FORCED",
            message: "w\ncapdesk: OK: forged",
            field: "f\tg",
          },
        ]),
      ),
    ];
    const result = await run(["p"], io, reg);
    expect(result.code).toBe(0);
    expect(capdeskLines(result.stderr)).toEqual([
      `capdesk: DISPATCH_FORCED: w${BS}x0acapdesk: OK: forged (field: f${BS}x09g)`,
    ]);
  });
});

describe("QE: the document pass on text stdout (ADR-0007 Output, level 2)", () => {
  it("escapes the set and C0 controls in rendered text, keeping LF and tab", async () => {
    const rendered = `a\tb\nc\r\x1b${String.fromCodePoint(0x9b)}\u{202e}\u{e0041}\u{feff}\n`;
    const reg = [probe((args) => succeed("p", args.asOf, {}), () => rendered)];
    const result = await run(["p"], io, reg);
    expect(result.code).toBe(0);
    expect(result.stdout).toBe(
      `a\tb\nc${BS}x0d${BS}x1b${BS}x9b${BS}u{202e}${BS}u{e0041}${BS}u{feff}\n`,
    );
    expect(forbidden(result.stdout)).toEqual([]);
  });
});

describe("QE: --json through the CLI (ADR-0002 rule 4, NFR-14)", () => {
  it("writes no raw member in keys or values and parses back to the exact data", async () => {
    const all = ADR_RANGES.flatMap(([a, b]) =>
      Array.from({ length: b - a + 1 }, (_, i) =>
        String.fromCodePoint(a + i),
      ),
    ).join("");
    const data = { [`k${all}`]: all, plain: "caf\u{e9}" };
    const reg = [probe((args) => succeed("p", args.asOf, data))];
    const result = await run(["p", "--json"], io, reg);
    expect(result.code).toBe(0);
    expect(forbidden(result.stdout)).toEqual([]);
    const body = JSON.parse(result.stdout) as { data: unknown };
    expect(body.data).toEqual(data);
  });
});
