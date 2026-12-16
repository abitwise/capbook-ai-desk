// CAP-030 criterion 8 (ADR-0002 rule 4, gf-arch18): the two markdown escapes.
// Characters are built from code points, so this file holds no raw member of
// the output escape set.
import { describe, expect, it } from "vitest";
import { mdFence, mdInline } from "../../../src/core/model/escape.js";

const BS = String.fromCharCode(92);
const BT = "`";

describe("mdInline (criterion 8)", () => {
  it("escapes the six ASCII characters, then runs the value escape: the 35-character vector", () => {
    const input = `a${BS}b|c${BT}d&e<f[g\n## H${String.fromCodePoint(0x202e)}`;
    const want = `a${BS}${BS}b${BS}|c${BS}${BT}d${BS}&e${BS}<f${BS}[g${BS}x0a## H${BS}u{202e}`;
    expect(want).toHaveLength(35);
    expect(mdInline(input)).toBe(want);
  });

  it.each([
    "ETF_WORLD.X-1",
    "12.50",
    "2026-11-27",
    `sha256:${"0123456789abcdef".repeat(4)}`,
  ])("returns %s unchanged", (s) => {
    expect(mdInline(s)).toBe(s);
  });
});

describe("mdFence (ADR-0002 rule 4)", () => {
  it("wraps in a fence of at least 3 backticks with the info word", () => {
    expect(mdFence("x\n", "yaml")).toBe(
      `${BT.repeat(3)}yaml\nx\n${BT.repeat(3)}\n`,
    );
  });

  it("a run of 4 backticks gets a fence of 5, after the document pass", () => {
    const text = `a ${BT.repeat(4)} b\r\n`;
    expect(mdFence(text, "markdown")).toBe(
      `${BT.repeat(5)}markdown\na ${BT.repeat(4)} b${BS}x0d\n${BT.repeat(5)}\n`,
    );
  });

  it("200000 separate one-backtick runs and one run of 7: no throw, a fence of 8 (CAP-030 F1)", () => {
    const text = `${`${BT} `.repeat(200_000)}${BT.repeat(7)}\n`;
    let out = "";
    expect(() => {
      out = mdFence(text, "markdown");
    }).not.toThrow();
    expect(out.startsWith(`${BT.repeat(8)}markdown\n`)).toBe(true);
    expect(out.endsWith(`\n${BT.repeat(8)}\n`)).toBe(true);
  });
});
