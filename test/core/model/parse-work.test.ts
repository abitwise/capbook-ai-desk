// CAP-094 criteria 1 and 5: the P4 parse-work counter (ADR-0001 "YAML parse
// work (P4)"), with the P4b parts a to e (CAP-103, gf-arch65). The weights below
// are the ADR-0001 table written out, block / flow, in 1/100 KiB of parse heap;
// each expected sum is spelled out token by token, so the test is an oracle
// independent of src. Tokens are pinned on yaml 2.9.1 (`new Lexer().lex(text)`).
// Nothing here parses a large text: the counter builds no CST and no nodes.
import fc from "fast-check";
import { Lexer } from "yaml";
import { describe, expect, it } from "vitest";
import { PARSE_WORK_MAX, parseWork } from "../../../src/core/model/yaml.js";

// ADR-0001 weights, [block, flow].
const WS = [15, 20] as const;
const SCALAR = [12, 90] as const;
const OPEN = [55, 110] as const; // P4b b: a block-mode open adds 55
const CLOSE = [6, 10] as const;
const DASH = [65, 90] as const;
const QMARK = [70, 90] as const;
const COLON = [90, 90] as const;
const COMMA = [15, 30] as const;
// P4b a (alias 40 / 110) and d (long double quotes) meet no row of this table;
// their rows are in parse-work-p4b.test.ts.
const LINE = 22; // P4b c: each \n inside a scalar
const BARE = 65; // P4b e: per node token on a depth-0 line with no -, ? or :
const B = 0;
const F = 1;

const sum = (parts: readonly number[]) => parts.reduce((a, b) => a + b, 0);

interface Row {
  name: string;
  text: string;
  tokens: string[];
  parts: number[];
}

const DOC = "\u0002"; // document start
const SC = "\u001f"; // SCALAR marker; the next token is its body
const FLOW_END = "\u0018"; // flow-error-end

const TABLE: Row[] = [
  {
    name: "block plain scalar: ws, scalar (marker and body once), ws",
    text: "a\n",
    tokens: [DOC, SC, "a", "\n"],
    parts: [WS[B], SCALAR[B], WS[B], BARE],
  },
  {
    name: "a double-quoted token is one scalar",
    text: '"a"\n',
    tokens: [DOC, '"a"', "\n"],
    parts: [WS[B], SCALAR[B], WS[B], BARE],
  },
  {
    name: "a single-quoted token is one scalar",
    text: "'a'\n",
    tokens: [DOC, "'a'", "\n"],
    parts: [WS[B], SCALAR[B], WS[B], BARE],
  },
  {
    name: "block colon",
    text: "a: 1\n",
    tokens: [DOC, SC, "a", ":", " ", SC, "1", "\n"],
    parts: [WS[B], SCALAR[B], COLON[B], WS[B], SCALAR[B], WS[B]],
  },
  {
    name: "block dash",
    text: "- a\n",
    tokens: [DOC, "-", " ", SC, "a", "\n"],
    parts: [WS[B], DASH[B], WS[B], SCALAR[B], WS[B]],
  },
  {
    name: "block qmark and colon",
    text: "? a\n: b\n",
    tokens: [DOC, "?", " ", SC, "a", "\n", ":", " ", SC, "b", "\n"],
    parts: [
      WS[B],
      QMARK[B],
      WS[B],
      SCALAR[B],
      WS[B],
      COLON[B],
      WS[B],
      SCALAR[B],
      WS[B],
    ],
  },
  {
    name: "flow seq: the first open in block mode, then scalar, comma, ws, close in flow",
    text: "[a, b]\n",
    tokens: [DOC, "[", SC, "a", ",", " ", SC, "b", "]", "\n"],
    parts: [
      WS[B],
      OPEN[B],
      SCALAR[F],
      COMMA[F],
      WS[F],
      SCALAR[F],
      CLOSE[B],
      WS[B],
      BARE,
    ],
  },
  {
    name: "flow map: flow colon",
    text: "{a: 1}\n",
    tokens: [DOC, "{", SC, "a", ":", " ", SC, "1", "}", "\n"],
    parts: [
      WS[B],
      OPEN[B],
      SCALAR[F],
      COLON[F],
      WS[F],
      SCALAR[F],
      CLOSE[B],
      WS[B],
      BARE,
    ],
  },
  {
    name: "nested open (flow 110) and nested close (flow 10)",
    text: "[[a]]\n",
    tokens: [DOC, "[", "[", SC, "a", "]", "]", "\n"],
    parts: [
      WS[B],
      OPEN[B],
      OPEN[F],
      SCALAR[F],
      CLOSE[F],
      CLOSE[B],
      WS[B],
      BARE,
    ],
  },
  {
    name: "flow qmark, flow dash, quoted scalars in flow",
    text: "{a: 1, ? b, - c}\n",
    tokens: [
      DOC,
      "{",
      SC,
      "a",
      ":",
      " ",
      SC,
      "1",
      ",",
      " ",
      "?",
      " ",
      SC,
      "b",
      ",",
      " ",
      "-",
      " ",
      SC,
      "c",
      "}",
      "\n",
    ],
    parts: [
      WS[B],
      OPEN[B],
      SCALAR[F],
      COLON[F],
      WS[F],
      SCALAR[F],
      COMMA[F],
      WS[F],
      QMARK[F],
      WS[F],
      SCALAR[F],
      COMMA[F],
      WS[F],
      DASH[F],
      WS[F],
      SCALAR[F],
      CLOSE[B],
      WS[B],
      BARE,
    ],
  },
  {
    name: "a dash inside a flow seq is a flow dash",
    text: "[- a]\n",
    tokens: [DOC, "[", "-", " ", SC, "a", "]", "\n"],
    parts: [WS[B], OPEN[B], DASH[F], WS[F], SCALAR[F], CLOSE[B], WS[B], BARE],
  },
  {
    name: "quoted tokens in flow are flow scalars",
    text: "[\"a\", 'b']\n",
    tokens: [DOC, "[", '"a"', ",", " ", "'b'", "]", "\n"],
    parts: [
      WS[B],
      OPEN[B],
      SCALAR[F],
      COMMA[F],
      WS[F],
      SCALAR[F],
      CLOSE[B],
      WS[B],
      BARE,
    ],
  },
  {
    name: "a stray close: the depth stays 0, block close",
    text: "]\n",
    tokens: [DOC, "]", "\n"],
    parts: [WS[B], CLOSE[B], WS[B]],
  },
  {
    name: "one close too many: the depth never goes below 0",
    text: "[a]]\n",
    tokens: [DOC, "[", SC, "a", "]", "]", "\n"],
    parts: [WS[B], OPEN[B], SCALAR[F], CLOSE[B], CLOSE[B], WS[B], BARE],
  },
  {
    name: "flow-error-end resets the depth to 0 and adds the block ws (gf-arch58)",
    text: "- [a\n- b\n",
    tokens: [
      DOC,
      "-",
      " ",
      "[",
      SC,
      "a",
      "\n",
      FLOW_END,
      "-",
      " ",
      SC,
      "b",
      "\n",
    ],
    parts: [
      WS[B],
      DASH[B],
      WS[B],
      OPEN[B],
      SCALAR[F],
      WS[F],
      WS[B],
      DASH[B],
      WS[B],
      SCALAR[B],
      WS[B],
    ],
  },
  {
    name: "block-scalar header is ws and a bare node; its body is one scalar with one line",
    text: "|\n  x\n",
    tokens: [DOC, "|", "\n", SC, "  x\n"],
    parts: [WS[B], WS[B], WS[B], BARE, SCALAR[B], LINE],
  },
  {
    name: "a comment is ws",
    text: "# c\n",
    tokens: ["# c", "\n"],
    parts: [WS[B], WS[B]],
  },
  {
    name: "an anchor is ws",
    text: "&x a\n",
    tokens: [DOC, "&x", " ", SC, "a", "\n"],
    parts: [WS[B], WS[B], WS[B], SCALAR[B], WS[B], BARE],
  },
  {
    name: "a tag is ws",
    text: "!t a\n",
    tokens: [DOC, "!t", " ", SC, "a", "\n"],
    parts: [WS[B], WS[B], WS[B], SCALAR[B], WS[B], BARE],
  },
  {
    name: "a BOM is ws",
    text: "\ufeffa\n",
    tokens: ["\ufeff", DOC, SC, "a", "\n"],
    parts: [WS[B], WS[B], SCALAR[B], WS[B], BARE],
  },
  {
    name: "the empty text counts 0",
    text: "",
    tokens: [],
    parts: [],
  },
];

describe("criterion 1: the counter, token by token (ADR-0001 weights)", () => {
  it("PARSE_WORK_MAX is 1408 x 1024 x 100", () => {
    expect(PARSE_WORK_MAX).toBe(144179200);
    expect(PARSE_WORK_MAX).toBe(1408 * 1024 * 100);
  });

  for (const row of TABLE) {
    it(`${row.name}: ${JSON.stringify(row.text)}`, () => {
      // The pinned tokens (yaml 2.9.1): a yaml upgrade that changes them fails here.
      expect([...new Lexer().lex(row.text)]).toEqual(row.tokens);
      expect(parseWork(row.text)).toBe(sum(row.parts));
    });
  }

  it("pins the sums of measurement 4 of the Tech Lead note", () => {
    expect(
      [
        "a\n",
        "a: 1\n",
        "- a\n",
        "? a\n: b\n",
        "[a, b]\n",
        "{a: 1}\n",
        "[[a]]\n",
        "]\n",
        "[a]]\n",
        "- [a\n- b\n",
        "|\n  x\n",
        "# c\n",
        "&x a\n",
        "!t a\n",
        "\ufeffa\n",
        "",
      ].map((t) => parseWork(t)),
    ).toEqual([
      107, 159, 122, 259, 386, 446, 366, 36, 252, 382, 144, 30, 137, 137, 122,
      0,
    ]);
  });
});

describe("criterion 1: the count stops at the first token over the budget", () => {
  it("returns the sum at the token that crosses the budget: 15, 70, then 160", () => {
    expect(parseWork("[a, b]\n", 100)).toBe(160);
  });

  it("a sum equal to the budget is not over it", () => {
    expect(parseWork("a\n", 107)).toBe(107);
    expect(parseWork("a\n", 41)).toBe(42);
    expect(parseWork("a: 1\n", 42)).toBe(117);
  });

  it("stops early on a long text: the result is at most the budget plus one weight", () => {
    const text = `[${"a,".repeat(1e6)}]`;
    const got = parseWork(text, 1000);
    expect(got).toBeGreaterThan(1000);
    expect(got).toBeLessThanOrEqual(1110);
  }, 60_000);

  it("the default budget is PARSE_WORK_MAX: the full sum under it, the crossing sum over it", () => {
    // 15 + 55 + 110 x (n - 1), then the end-of-text bare 65: n = 1310719 is
    // 144179115, at most PARSE_WORK_MAX; n = 1310720 is 144179225, over it at
    // the end-of-text addition; n = 1310721 crosses at its last [, 15 + 55 +
    // 110 x 1310720 = 144179270.
    expect(parseWork("[".repeat(1310719))).toBe(144179115);
    expect(parseWork("[".repeat(1310720))).toBe(144179225);
    expect(parseWork("[".repeat(1310721))).toBe(144179270);
    expect(parseWork("[".repeat(1310800))).toBe(144179270);
    expect(parseWork("[".repeat(1310721), PARSE_WORK_MAX)).toBe(144179270);
  }, 60_000);
});

const ALPHABET = [
  "[",
  "]",
  "{",
  "}",
  ",",
  ":",
  "?",
  "-",
  "#",
  "&",
  "*",
  "!",
  "'",
  '"',
  "|",
  " ",
  "\n",
  "\t",
  "a",
  "0",
  "---",
  "...",
  "\ufeff",
];

describe("criterion 5: inputs of at most 1 MiB and 64 KiB files cannot reach the budget", () => {
  it("1048576 bytes of [ count 15 + 55 + 110 x 1048575 + 65 = 115343385, at most PARSE_WORK_MAX", () => {
    const n = parseWork("[".repeat(1048576));
    expect(n).toBe(115343385);
    expect(n).toBeLessThanOrEqual(PARSE_WORK_MAX);
  }, 60_000);

  it("65536 bytes of [ count 15 + 55 + 110 x 65535 + 65 = 7208985", () => {
    const n = parseWork("[".repeat(65536));
    expect(n).toBe(7208985);
    expect(n).toBeLessThanOrEqual(PARSE_WORK_MAX);
  }, 60_000);

  it("property: every byte adds at most 110 weight points, plus a fixed 25 per text", () => {
    // P4b (CAP-103, B-3): the zero-byte document start (15) plus one unclosed
    // depth-0 open with its bare weight (55 + 65 - 110 = 10); "[" counts 135.
    const FIXED = 15 + (55 + 65 - 110);
    fc.assert(
      fc.property(
        fc
          .array(fc.constantFrom(...ALPHABET), { maxLength: 170 })
          .map((parts) => parts.join("")),
        (text) => {
          expect(text.length).toBeLessThanOrEqual(512);
          expect(parseWork(text)).toBeLessThanOrEqual(
            110 * Buffer.byteLength(text) + FIXED,
          );
        },
      ),
      { seed: 9494, numRuns: 2000 },
    );
  }, 60_000);
});
