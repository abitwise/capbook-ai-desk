// CAP-094 QE (cap-094-qe): counter rows the criterion 1 table does not hold,
// each summed by hand from the ADR-0001 "YAML parse work (P4)" weights (block /
// flow: ws 15/20, scalar 12/90, open 30/110, close 6/10, dash 65/90, qmark
// 70/90, colon 90/90, comma 15/30; \x18 resets the depth and adds block ws 15)
// over yaml 2.9.1's Lexer tokens, which are pinned too. CRLF, document markers,
// a directive, aliases, a multi-line quoted scalar, a reset from depth 2, a
// document end inside an unclosed flow, and closes before an open.
import { Lexer } from "yaml";
import { describe, expect, it } from "vitest";
import { parseWork } from "../../../src/core/model/yaml.js";

const ROWS: { name: string; text: string; tokens: string[]; sum: number }[] = [
  {
    // \x02 15, scalar 12, : 90, ws 15, scalar 12, \r\n 15
    name: "CRLF line ends are ws; a plain scalar over CRLF is one token",
    text: "a\r\nb: 1\r\n",
    tokens: ["\x02", "\x1f", "a\r\nb", ":", " ", "\x1f", "1", "\r\n"],
    sum: 159,
  },
  {
    // 15 + 15 + 15 + 12 + 15 + 15 + 15
    name: "document start and end markers are ws",
    text: "---\na\n...\n",
    tokens: ["\x02", "---", "\n", "\x1f", "a", "\n", "...", "\n"],
    sum: 102,
  },
  {
    // %YAML 15, \n 15, \x02 15, --- 15, \n 15, scalar 12, \n 15
    name: "a directive is ws",
    text: "%YAML 1.2\n---\na\n",
    tokens: ["%YAML 1.2", "\n", "\x02", "---", "\n", "\x1f", "a", "\n"],
    sum: 102,
  },
  {
    // \x02 15, [ 30, *a 20, , 30, ws 20, *b 20, ] 6, \n 15
    name: "an alias is ws, in flow mode inside a flow seq",
    text: "[*a, *b]\n",
    tokens: ["\x02", "[", "*a", ",", " ", "*b", "]", "\n"],
    sum: 156,
  },
  {
    // \x02 15, one quoted scalar 12, \n 15
    name: "a multi-line double-quoted scalar is one scalar",
    text: '"a\nb"\n',
    tokens: ["\x02", '"a\nb"', "\n"],
    sum: 42,
  },
  {
    // \x02 15, - 65, ws 15, [ 30, [ 110, a 90, \n 20, \x18 15, - 65, ws 15, b 12, \n 15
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
    sum: 467,
  },
  {
    // \x02 15, --- 15, ws 15, [ 30, a 90, \n 20, \x18 15, --- 15, ws 15, b 12, \n 15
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
    sum: 257,
  },
  {
    // \x02 15, ] 6, ] 6, [ 30, a 90, ] 6, \n 15
    name: "two stray closes keep the depth at 0, so the next open is a block open",
    text: "]][a]\n",
    tokens: ["\x02", "]", "]", "[", "\x1f", "a", "]", "\n"],
    sum: 168,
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
    // "[*a, *b]\n" sums 156; the crossing token is the last newline (141 + 15).
    expect(parseWork("[*a, *b]\n", 156)).toBe(156);
    expect(parseWork("[*a, *b]\n", 155)).toBe(156);
    expect(parseWork("[*a, *b]\n", 140)).toBe(141);
  });
});
