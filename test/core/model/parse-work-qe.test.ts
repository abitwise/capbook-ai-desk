// CAP-094 QE (cap-094-qe): counter rows the criterion 1 table does not hold,
// each summed by hand from the ADR-0001 "YAML parse work (P4)" weights with the
// P4b parts a to e (CAP-103, gf-arch65; block / flow: ws 15/20, scalar 12/90,
// open 55/110, close 6/10, dash 65/90, qmark 70/90, colon 90/90, comma 15/30,
// alias 40/110; \x18 resets the depth and adds block ws 15; each \n inside a
// scalar adds 22; a depth-0 line with no -, ? or : adds 65 per node token at its
// end) over yaml 2.9.1's Lexer tokens, which are pinned too. CRLF, document
// markers, a directive, aliases, a multi-line quoted scalar, a reset from depth
// 2, a document end inside an unclosed flow, and closes before an open.
import { Lexer } from "yaml";
import { describe, expect, it } from "vitest";
import { parseWork } from "../../../src/core/model/yaml.js";

const ROWS: { name: string; text: string; tokens: string[]; sum: number }[] = [
  {
    // \x02 15, scalar 12, its body's one \n 22, : 90, ws 15, scalar 12, \r\n 15
    // (the line holds a colon: no bare)
    name: "CRLF line ends are ws; a plain scalar over CRLF is one token",
    text: "a\r\nb: 1\r\n",
    tokens: ["\x02", "\x1f", "a\r\nb", ":", " ", "\x1f", "1", "\r\n"],
    sum: 181,
  },
  {
    // \x02 15, --- 15, \n 15, scalar 12, \n 15, bare 65, ... 15, \n 15
    name: "document start and end markers are ws",
    text: "---\na\n...\n",
    tokens: ["\x02", "---", "\n", "\x1f", "a", "\n", "...", "\n"],
    sum: 167,
  },
  {
    // %YAML 15, \n 15, \x02 15, --- 15, \n 15, scalar 12, \n 15, bare 65
    name: "a directive is ws",
    text: "%YAML 1.2\n---\na\n",
    tokens: ["%YAML 1.2", "\n", "\x02", "---", "\n", "\x1f", "a", "\n"],
    sum: 167,
  },
  {
    // \x02 15, [ 55, *a 110, , 30, ws 20, *b 110, ] 6, \n 15, line-end bare 65
    name: "an alias adds the flow alias weight inside a flow seq",
    text: "[*a, *b]\n",
    tokens: ["\x02", "[", "*a", ",", " ", "*b", "]", "\n"],
    sum: 426,
  },
  {
    // \x02 15, one quoted scalar 12 + its one \n 22, \n 15, bare 65
    name: "a multi-line double-quoted scalar is one scalar",
    text: '"a\nb"\n',
    tokens: ["\x02", '"a\nb"', "\n"],
    sum: 129,
  },
  {
    // \x02 15, - 65, ws 15, [ 55, [ 110, a 90, \n 20, \x18 15, - 65, ws 15, b 12, \n 15
    // (the depth-0 line holds a dash: no bare)
    name: "flow-error-end resets a depth of 2 to 0",
    text: "- [[a\n- b\n",
    tokens: [
      "\x02",
      "-",
      " ",
      "[",
      "[",
      "\x1f",
      "a",
      "\n",
      "\x18",
      "-",
      " ",
      "\x1f",
      "b",
      "\n",
    ],
    sum: 492,
  },
  {
    // \x02 15, --- 15, ws 15, [ 55, a 90, \n 20, \x18 15, --- 15, ws 15, b 12, \n 15,
    // bare 65 x 2 (the [ and b; the flow \n does not end the line)
    name: "a document start inside an unclosed flow seq comes after flow-error-end",
    text: "--- [a\n--- b\n",
    tokens: [
      "\x02",
      "---",
      " ",
      "[",
      "\x1f",
      "a",
      "\n",
      "\x18",
      "---",
      " ",
      "\x1f",
      "b",
      "\n",
    ],
    sum: 412,
  },
  {
    // \x02 15, ] 6, ] 6, [ 55, a 90, ] 6, \n 15, bare 65
    name: "two stray closes keep the depth at 0, so the next open is a block open",
    text: "]][a]\n",
    tokens: ["\x02", "]", "]", "[", "\x1f", "a", "]", "\n"],
    sum: 258,
  },
  {
    // BOM 15, \x02 15, --- 15, \n 15
    name: "a BOM before a document marker",
    text: "\ufeff---\n",
    tokens: ["\ufeff", "\x02", "---", "\n"],
    sum: 60,
  },
];

describe("CAP-094 QE: counter rows beyond the criterion 1 table", () => {
  it.each(ROWS)("$name", ({ text, tokens, sum }) => {
    expect([...new Lexer().lex(text)]).toEqual(tokens);
    expect(parseWork(text)).toBe(sum);
  });

  it("one point over the budget is over, exactly at it is not (an alias row)", () => {
    // "[*a, *b]\n" sums 426; at 425 the crossing addition is the line-end bare
    // (361 + 65), at 360 it is the last newline (346 + 15).
    expect(parseWork("[*a, *b]\n", 426)).toBe(426);
    expect(parseWork("[*a, *b]\n", 425)).toBe(426);
    expect(parseWork("[*a, *b]\n", 360)).toBe(361);
  });
});
