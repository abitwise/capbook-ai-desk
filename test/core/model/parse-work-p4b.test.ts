// CAP-103 criteria 1, B1 and B2: the P4b parse-work counter (ADR-0001 "YAML
// parse work (P4)", the P4 amendment parts a to e, gf-arch65). The weights below
// are the ADR-0001 table written out, block / flow, in 1/100 KiB of parse heap;
// each expected sum is spelled out addition by addition, so the test is an
// oracle independent of src. Tokens are pinned on yaml 2.9.1
// (`new Lexer().lex(text)`). The addition order is the Tech Lead's (note
// e028c3e3): each token adds its own weight as one addition (a quoted token:
// scalar + 22 per "\n" + d; a SCALAR marker: scalar, then its body: 22 per
// "\n"), then a "\n" or "\r\n" at depth 0 adds the line's bare weight as a
// separate addition, and the end of the text adds the last line's bare weight;
// the budget is checked after every addition. Nothing here parses YAML: the
// counter builds no CST and no nodes.
import { Lexer } from "yaml";
import { describe, expect, it } from "vitest";
import { PARSE_WORK_MAX, parseWork } from "../../../src/core/model/yaml.js";

// ADR-0001 weights, [block, flow], with P4b parts a and b.
const WS = [15, 20] as const;
const SCALAR = [12, 90] as const;
const OPEN = [55, 110] as const; // b: a block-mode open adds 55
const CLOSE = [6, 60] as const; // g (gf-arch73): a flow-mode close adds 60
const DASH = [65, 90] as const;
const QMARK = [70, 90] as const;
const COLON = [90, 90] as const;
const COMMA = [15, 30] as const;
const ALIAS = [40, 110] as const; // a
const LINE = 22; // c: each "\n" inside a scalar
const BARE = 65; // e: each node token on a depth-0 line with no indicator
// d: a double-quoted token longer than 128 adds 4 x (length - 128)
const B = 0;
const F = 1;

const DOC = "\u0002"; // document start
const SC = "\u001f"; // SCALAR marker; the next token is its body
const FLOW_END = "\u0018"; // flow-error-end

const X127 = "x".repeat(127);
const X126 = "x".repeat(126);

interface Row {
  name: string;
  text: string;
  tokens: string[];
  /** One entry per addition, in the counter's order. */
  adds: number[];
}

const TABLE: Row[] = [
  // a: the alias weight
  {
    name: "a: a block alias after a dash adds alias 40; the line has a dash, so no bare",
    text: "- *a\n",
    tokens: [DOC, "-", " ", "*a", "\n"],
    adds: [WS[B], DASH[B], WS[B], ALIAS[B], WS[B]],
  },
  {
    name: "a: a block alias on its own line adds alias 40 and is a bare node",
    text: "k: v\n*a\n",
    tokens: [DOC, SC, "k", ":", " ", SC, "v", "\n", "*a", "\n"],
    adds: [
      WS[B],
      SCALAR[B],
      LINE * 0,
      COLON[B],
      WS[B],
      SCALAR[B],
      LINE * 0,
      WS[B],
      ALIAS[B],
      WS[B],
      BARE * 1,
    ],
  },
  {
    name: "a: aliases inside a flow seq add alias 110; the open is the one bare node",
    text: "[*a, *b]\n",
    tokens: [DOC, "[", "*a", ",", " ", "*b", "]", "\n"],
    adds: [
      WS[B],
      OPEN[B],
      ALIAS[F],
      COMMA[F],
      WS[F],
      ALIAS[F],
      CLOSE[B],
      WS[B],
      BARE * 1,
    ],
  },
  // b: block opens
  {
    name: "b: a block [ adds 55; the line ends at the end of the text",
    text: "[\n",
    tokens: [DOC, "[", "\n"],
    adds: [WS[B], OPEN[B], WS[F], BARE * 1],
  },
  {
    name: "b: a block { adds 55",
    text: "{\n",
    tokens: [DOC, "{", "\n"],
    adds: [WS[B], OPEN[B], WS[F], BARE * 1],
  },
  {
    name: "b: a nested [ stays flow 110",
    text: "[[a]]\n",
    tokens: [DOC, "[", "[", SC, "a", "]", "]", "\n"],
    adds: [
      WS[B],
      OPEN[B],
      OPEN[F],
      SCALAR[F],
      LINE * 0,
      CLOSE[F],
      CLOSE[B],
      WS[B],
      BARE * 1,
    ],
  },
  {
    name: "b: a [ inside a { stays flow 110",
    text: "{[a]}\n",
    tokens: [DOC, "{", "[", SC, "a", "]", "}", "\n"],
    adds: [
      WS[B],
      OPEN[B],
      OPEN[F],
      SCALAR[F],
      LINE * 0,
      CLOSE[F],
      CLOSE[B],
      WS[B],
      BARE * 1,
    ],
  },
  // c: lines in a scalar
  {
    name: "c: a plain body with 2 breaks adds 22 x 2 after its marker",
    text: "a\nb\nc\n",
    tokens: [DOC, SC, "a\nb\nc", "\n"],
    adds: [WS[B], SCALAR[B], LINE * 2, WS[B], BARE * 1],
  },
  {
    name: "c: a \\r\\n inside a plain body counts once",
    text: "k: a\r\n  b\r\n",
    tokens: [DOC, SC, "k", ":", " ", SC, "a\r\n  b", "\r\n"],
    adds: [
      WS[B],
      SCALAR[B],
      LINE * 0,
      COLON[B],
      WS[B],
      SCALAR[B],
      LINE * 1,
      WS[B],
    ],
  },
  {
    name: "c: a double-quoted token with 2 breaks is one addition, scalar + 22 x 2",
    text: '"a\nb\nc"\n',
    tokens: [DOC, '"a\nb\nc"', "\n"],
    adds: [WS[B], SCALAR[B] + LINE * 2, WS[B], BARE * 1],
  },
  {
    name: "c: a single-quoted token with 1 break, scalar + 22",
    text: "'a\nb'\n",
    tokens: [DOC, "'a\nb'", "\n"],
    adds: [WS[B], SCALAR[B] + LINE * 1, WS[B], BARE * 1],
  },
  {
    name: "c, e: a block-scalar body after its header is not a node; its 2 lines add 22 x 2",
    text: "k: |\n  a\n  b\n",
    tokens: [DOC, SC, "k", ":", " ", "|", "\n", SC, "  a\n  b\n"],
    adds: [
      WS[B],
      SCALAR[B],
      LINE * 0,
      COLON[B],
      WS[B],
      WS[B],
      WS[B],
      SCALAR[B],
      LINE * 2,
    ],
  },
  {
    name: "c, e: a bare folded header is the line's one node; its body is not",
    text: ">\n  a\n",
    tokens: [DOC, ">", "\n", SC, "  a\n"],
    adds: [WS[B], WS[B], WS[B], BARE * 1, SCALAR[B], LINE * 1],
  },
  // d: long double-quoted scalars
  {
    name: "d: a double-quoted token of length 128 adds nothing more",
    text: `"${X126}"\n`,
    tokens: [DOC, `"${X126}"`, "\n"],
    adds: [WS[B], SCALAR[B], WS[B], BARE * 1],
  },
  {
    name: "d: a double-quoted token of length 129 adds 4 x (129 - 128)",
    text: `"${X127}"\n`,
    tokens: [DOC, `"${X127}"`, "\n"],
    adds: [WS[B], SCALAR[B] + 4 * (129 - 128), WS[B], BARE * 1],
  },
  {
    name: "d: a single-quoted token of length 129 adds nothing more",
    text: `'${X127}'\n`,
    tokens: [DOC, `'${X127}'`, "\n"],
    adds: [WS[B], SCALAR[B], WS[B], BARE * 1],
  },
  {
    name: "d: a double-quoted token of length 129 in flow, flow scalar + 4",
    text: `["${X127}"]\n`,
    tokens: [DOC, "[", `"${X127}"`, "]", "\n"],
    adds: [
      WS[B],
      OPEN[B],
      SCALAR[F] + 4 * (129 - 128),
      CLOSE[B],
      WS[B],
      BARE * 1,
    ],
  },
  // e: bare nodes
  {
    name: "e: two quoted nodes on one line add bare 65 x 2",
    text: '"x" "y"\n',
    tokens: [DOC, '"x"', " ", '"y"', "\n"],
    adds: [WS[B], SCALAR[B], WS[B], SCALAR[B], WS[B], BARE * 2],
  },
  {
    name: "e: two aliases on one line add bare 65 x 2",
    text: "*a *b\n",
    tokens: [DOC, "*a", " ", "*b", "\n"],
    adds: [WS[B], ALIAS[B], WS[B], ALIAS[B], WS[B], BARE * 2],
  },
  {
    name: "e: an open at depth 0 and a plain scalar at depth 0 are nodes; the scalar inside is not",
    text: "[a] b\n",
    tokens: [DOC, "[", SC, "a", "]", " ", SC, "b", "\n"],
    adds: [
      WS[B],
      OPEN[B],
      SCALAR[F],
      LINE * 0,
      CLOSE[B],
      WS[B],
      SCALAR[B],
      LINE * 0,
      WS[B],
      BARE * 2,
    ],
  },
  {
    name: "e: an anchor and a tag are not nodes",
    text: "&a !t x\n",
    tokens: [DOC, "&a", " ", "!t", " ", SC, "x", "\n"],
    adds: [
      WS[B],
      WS[B],
      WS[B],
      WS[B],
      WS[B],
      SCALAR[B],
      LINE * 0,
      WS[B],
      BARE * 1,
    ],
  },
  {
    name: "e: a line with a ? at depth 0 adds nothing",
    text: "? a\n",
    tokens: [DOC, "?", " ", SC, "a", "\n"],
    adds: [WS[B], QMARK[B], WS[B], SCALAR[B], LINE * 0, WS[B]],
  },
  {
    name: "e: a : at depth 1 is not an indicator for the line",
    text: "[a: 1]\n",
    tokens: [DOC, "[", SC, "a", ":", " ", SC, "1", "]", "\n"],
    adds: [
      WS[B],
      OPEN[B],
      SCALAR[F],
      LINE * 0,
      COLON[F],
      WS[F],
      SCALAR[F],
      LINE * 0,
      CLOSE[B],
      WS[B],
      BARE * 1,
    ],
  },
  {
    name: "e: a \\n at depth 1 does not end the line",
    text: "[a,\nb]\n",
    tokens: [DOC, "[", SC, "a", ",", "\n", SC, "b", "]", "\n"],
    adds: [
      WS[B],
      OPEN[B],
      SCALAR[F],
      LINE * 0,
      COMMA[F],
      WS[F],
      SCALAR[F],
      LINE * 0,
      CLOSE[B],
      WS[B],
      BARE * 1,
    ],
  },
  {
    name: "e: the tally resets at \\n: a bare line, then a dash line",
    text: '"x"\n- a\n',
    tokens: [DOC, '"x"', "\n", "-", " ", SC, "a", "\n"],
    adds: [
      WS[B],
      SCALAR[B],
      WS[B],
      BARE * 1,
      DASH[B],
      WS[B],
      SCALAR[B],
      LINE * 0,
      WS[B],
    ],
  },
  {
    name: "e: the indicator resets at \\n: a dash line, then a bare line",
    text: '- a\n"x"\n',
    tokens: [DOC, "-", " ", SC, "a", "\n", '"x"', "\n"],
    adds: [
      WS[B],
      DASH[B],
      WS[B],
      SCALAR[B],
      LINE * 0,
      WS[B],
      SCALAR[B],
      WS[B],
      BARE * 1,
    ],
  },
  {
    name: "e: the tally resets at \\r\\n",
    text: '"x"\r\n- a\r\n',
    tokens: [DOC, '"x"', "\r\n", "-", " ", SC, "a", "\r\n"],
    adds: [
      WS[B],
      SCALAR[B],
      WS[B],
      BARE * 1,
      DASH[B],
      WS[B],
      SCALAR[B],
      LINE * 0,
      WS[B],
    ],
  },
  {
    name: "e: a \\r\\n at depth 0 ends a bare line",
    text: "a\r\n",
    tokens: [DOC, SC, "a", "\r\n"],
    adds: [WS[B], SCALAR[B], LINE * 0, WS[B], BARE * 1],
  },
  {
    name: "e: the end of the text ends a quoted bare line",
    text: '"a"',
    tokens: [DOC, '"a"'],
    adds: [WS[B], SCALAR[B], BARE * 1],
  },
  {
    name: "e: the end of the text ends a plain bare line",
    text: "a",
    tokens: [DOC, SC, "a"],
    adds: [WS[B], SCALAR[B], LINE * 0, BARE * 1],
  },
  {
    name: "pin (gf-arch65): - [a\\n- b\\n counts 382; the flow \\n is not a line end, both lines' dashes count",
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
    adds: [
      WS[B],
      DASH[B],
      WS[B],
      OPEN[B],
      SCALAR[F],
      LINE * 0,
      WS[F],
      WS[B],
      DASH[B],
      WS[B],
      SCALAR[B],
      LINE * 0,
      WS[B],
    ],
  },
];

const sum = (parts: readonly number[]) => parts.reduce((a, b) => a + b, 0);

describe("CAP-103 criteria 1 and B1: the P4b counter, addition by addition", () => {
  for (const row of TABLE) {
    it(`${row.name}: ${JSON.stringify(row.text).slice(0, 40)}`, () => {
      // The pinned tokens (yaml 2.9.1): a yaml upgrade that changes them fails here.
      expect([...new Lexer().lex(row.text)]).toEqual(row.tokens);
      expect(parseWork(row.text)).toBe(sum(row.adds));
      // The budget is checked after every addition: one point under each
      // running sum, the count stops at the addition that reaches that sum.
      let running = 0;
      for (const add of row.adds) {
        running += add;
        if (add === 0) continue;
        expect(parseWork(row.text, running - 1)).toBe(running);
      }
    });
  }

  it("the sums, spelled out", () => {
    expect(TABLE.map((r) => [r.text, sum(r.adds)])).toEqual([
      ["- *a\n", 150],
      ["k: v\n*a\n", 279],
      ["[*a, *b]\n", 426],
      ["[\n", 155],
      ["{\n", 155],
      ["[[a]]\n", 416],
      ["{[a]}\n", 416],
      ["a\nb\nc\n", 151],
      ["k: a\r\n  b\r\n", 181],
      ['"a\nb\nc"\n', 151],
      ["'a\nb'\n", 129],
      ["k: |\n  a\n  b\n", 218],
      [">\n  a\n", 144],
      [`"${X126}"\n`, 107],
      [`"${X127}"\n`, 111],
      [`'${X127}'\n`, 107],
      [`["${X127}"]\n`, 250],
      ['"x" "y"\n', 199],
      ["*a *b\n", 255],
      ["[a] b\n", 338],
      ["&a !t x\n", 167],
      ["? a\n", 127],
      ["[a: 1]\n", 446],
      ["[a,\nb]\n", 386],
      ['"x"\n- a\n', 214],
      ['- a\n"x"\n', 214],
      ['"x"\r\n- a\r\n', 214],
      ["a\r\n", 107],
      ['"a"', 92],
      ["a", 92],
      ["- [a\n- b\n", 382],
    ]);
  });
});

describe("CAP-103 criteria 1 and B1: the order of the additions", () => {
  it("a: the count stops at the alias that crosses the budget (15, 80, 95, then 135)", () => {
    expect(parseWork("- *a\n", 134)).toBe(135);
    expect(parseWork("- *a\n", 135)).toBe(150);
  });

  it("c: a quoted token is one addition (15, then 15 + 12 + 44 = 71)", () => {
    expect(parseWork('"a\nb\nc"\n', 26)).toBe(71);
  });

  it("c: a SCALAR marker and its body's breaks are two additions (15, 27, then 71)", () => {
    expect(parseWork("a\nb\nc\n", 26)).toBe(27);
    expect(parseWork("a\nb\nc\n", 27)).toBe(71);
  });

  it("d: the long-quote weight is part of the quoted token's one addition", () => {
    expect(parseWork(`"${X127}"\n`, 15)).toBe(15 + 12 + 4);
  });

  it("e: the newline adds its ws, then the line's bare weight, each checked", () => {
    expect(parseWork("a\n", 41)).toBe(42);
    expect(parseWork("a\n", 42)).toBe(107);
    expect(parseWork("a\n", 107)).toBe(107);
  });

  it("e: the end-of-text bare weight is checked too", () => {
    expect(parseWork("a", 26)).toBe(27);
    expect(parseWork("a", 27)).toBe(92);
    expect(parseWork("a", 92)).toBe(92);
  });
});

describe("CAP-103 B1: the default-budget pins", () => {
  it("[ x 1310719 counts 15 + 55 + 110 x 1310718 + 65 = 144179115, at most PARSE_WORK_MAX", () => {
    const n = parseWork("[".repeat(1310719));
    expect(n).toBe(15 + 55 + 110 * 1310718 + 65);
    expect(n).toBe(144179115);
    expect(n).toBeLessThanOrEqual(PARSE_WORK_MAX);
  }, 60_000);

  it("[ x 1310720 counts 144179225 and is over: it crosses at the end-of-text bare weight", () => {
    const n = parseWork("[".repeat(1310720));
    expect(n).toBe(15 + 55 + 110 * 1310719 + 65);
    expect(n).toBe(144179225);
    expect(n).toBeGreaterThan(PARSE_WORK_MAX);
  }, 60_000);
});

// The Architect's token alphabet (gf-arch65): 20 parts, so 20 + 400 + 8000 =
// 8420 units of 1 to 3 parts.
const UNIT_ALPHABET = [
  "[",
  "]",
  "{",
  "}",
  ",",
  ":",
  "-",
  "?",
  " ",
  "\n",
  "x",
  '"',
  "'",
  "*a",
  "&a",
  "!a",
  "#",
  "|",
  ">",
  "\t",
];

describe("CAP-103 B2: the bound per byte", () => {
  it("every text made by repeating one of the 8420 units to about 30000 bytes counts at most 110 per byte plus a fixed 25", () => {
    // 25 per text: the zero-byte document start (15) plus one unclosed depth-0
    // open and its bare weight (55 + 65 - 110 = 10). "[" repeated reaches it.
    const FIXED = 15 + (55 + 65 - 110);
    expect(FIXED).toBe(25);
    const units: string[] = [];
    for (const a of UNIT_ALPHABET) {
      units.push(a);
      for (const b of UNIT_ALPHABET) {
        units.push(a + b);
        for (const c of UNIT_ALPHABET) units.push(a + b + c);
      }
    }
    expect(units).toHaveLength(8420);
    let worst = Number.NEGATIVE_INFINITY;
    let worstUnit = "";
    const over: string[] = [];
    for (const unit of units) {
      const text = unit.repeat(Math.ceil(30000 / unit.length));
      const excess = parseWork(text) - 110 * Buffer.byteLength(text);
      if (excess > FIXED) over.push(unit);
      if (excess > worst) {
        worst = excess;
        worstUnit = unit;
      }
    }
    expect(over).toEqual([]);
    expect([worst, worstUnit]).toEqual([25, "["]);
  }, 120_000);

  it("1048576 bytes of [ count 15 + 55 + 110 x 1048575 + 65 = 115343385, at most PARSE_WORK_MAX", () => {
    const n = parseWork("[".repeat(1048576));
    expect(n).toBe(15 + 55 + 110 * 1048575 + 65);
    expect(n).toBe(115343385);
    expect(n).toBeLessThanOrEqual(PARSE_WORK_MAX);
  }, 60_000);

  it("65536 bytes of [ count 15 + 55 + 110 x 65535 + 65 = 7208985, at most PARSE_WORK_MAX", () => {
    const n = parseWork("[".repeat(65536));
    expect(n).toBe(15 + 55 + 110 * 65535 + 65);
    expect(n).toBe(7208985);
    expect(n).toBeLessThanOrEqual(PARSE_WORK_MAX);
  }, 60_000);
});
