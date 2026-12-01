// CAP-122 criterion 2: the POSIX shell quoting function (ADR-0007 Output, gf-arch18).
// The vectors are the ADR's. Characters outside printable ASCII are built in code
// (CAP-058).
import { describe, expect, it } from "vitest";
import { joinCommand, quoteArg } from "../../../src/core/model/shell.js";

describe("quoteArg (ADR-0007 gf-arch18)", () => {
  it.each([
    ["ETF-WORLD", "ETF-WORLD"],
    ["A 1", "'A 1'"],
    ["a'b", "'a'\\''b'"],
    ["$(id)", "'$(id)'"],
    ["~x", "'~x'"],
    [String.fromCodePoint(0xe9), `'${String.fromCodePoint(0xe9)}'`],
    ["", "''"],
    ["isin:IE00B4L5Y983=ETF-WORLD", "'isin:IE00B4L5Y983=ETF-WORLD'"],
  ])("quoteArg(%j) is %s", (arg, quoted) => {
    expect(quoteArg(arg)).toBe(quoted);
  });

  it("writes every bare-set character as it is", () => {
    const bare =
      "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789_./:@%+,-";
    expect(quoteArg(bare)).toBe(bare);
  });

  it("quotes = and ~ and every other character outside the bare set", () => {
    expect(quoteArg("a=b")).toBe("'a=b'");
    expect(quoteArg("a~b")).toBe("'a~b'");
    for (const c of " !\"#$&'()*;<=>?[\\]^`{|}~\t\n") {
      expect(quoteArg(`a${c}b`)).not.toBe(`a${c}b`);
      expect(quoteArg(`a${c}b`).startsWith("'")).toBe(true);
    }
  });

  it("writes each single quote as '\\'' and keeps a lone quote valid", () => {
    expect(quoteArg("'")).toBe("''\\'''");
    expect(quoteArg("''")).toBe("''\\'''\\'''");
  });

  it("is pure: the same argument gives the same bytes", () => {
    expect(quoteArg("A 1")).toBe(quoteArg("A 1"));
  });
});

describe("joinCommand", () => {
  it("quotes each argument and joins them with one space", () => {
    expect(joinCommand(["capdesk", "positions", "import", "A 1", ""])).toBe(
      "capdesk positions import 'A 1' ''",
    );
    expect(joinCommand(["--map", "isin:X=Y"])).toBe("--map 'isin:X=Y'");
  });

  it("gives the empty string for no arguments", () => {
    expect(joinCommand([])).toBe("");
  });
});
