// CAP-010 T6: the quoted form of ADR-0007 Output (gf-arch51), for free-text
// values in multi-field text lines: `"`, the value escape of the value after each
// `\` is written `\\` and each `"` is written `\"`, then `"`. The vectors are the
// ADR's. Characters outside printable ASCII are built in code (CAP-058).
import { describe, expect, it } from "vitest";
import { quoteValue } from "../../../src/core/model/escape.js";

describe("quoteValue (ADR-0007 gf-arch51)", () => {
  it.each([
    [
      "C, instrument: FAKE, quantity: 999",
      '"C, instrument: FAKE, quantity: 999"',
    ],
    ["A1", '"A1"'],
    ['a"b', '"a\\"b"'],
    ["a\\b", '"a\\\\b"'],
    ["C\\", '"C\\\\"'],
    ["\\x0a", '"\\\\x0a"'],
    [`a${String.fromCodePoint(0x0a)}b`, '"a\\x0ab"'],
    [String.fromCodePoint(0x202e), '"\\u{202e}"'],
  ])("%j gives %s", (value, quoted) => {
    expect(quoteValue(value)).toBe(quoted);
  });
});
