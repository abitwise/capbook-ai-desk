// Source guards for the output escape set (CAP-055 criteria 4, 18 and 19): one
// enumerated copy of the set, imported by every writer, and no raw member in the
// vector test sources or the docs. Built from this file's own range list.
import { readFileSync, readdirSync } from "node:fs";
import { describe, expect, it } from "vitest";

const root = new URL("../../../", import.meta.url);
const read = (file: string) => readFileSync(new URL(file, root), "utf8");
const BS = String.fromCharCode(92);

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

describe("one enumerated set (criteria 4 and 18)", () => {
  it("escape.ts uses no Unicode property class", () => {
    expect(read("src/core/model/escape.ts")).not.toContain(`${BS}p{`);
  });

  it("main.ts defines no clean function and imports its escapes from escape.ts", () => {
    const main = read("src/cli/main.ts");
    expect(main).not.toMatch(/function\s+clean\b|\bclean\s*=/);
    expect(main).toMatch(
      /import \{[^}]*\bescapeValue\b[^}]*\} from "\.\.\/core\/model\/escape\.js"/,
    );
    expect(main).toMatch(
      /import \{[^}]*\bescapeDocument\b[^}]*\} from "\.\.\/core\/model\/escape\.js"/,
    );
  });

  it.each(["src/core/model/canonical.ts", "src/core/model/yaml.ts"])(
    "%s imports the set from ./escape.js",
    (file) => {
      expect(read(file)).toMatch(/from "\.\/escape\.js";/);
    },
  );

  it("no other file under src holds the set's distinctive range bounds", () => {
    const bounds = /0x(?:0*61c|180e|2066|206f|fff9|fffb|e0000|e007f)\b/i;
    const files = readdirSync(new URL("src/", root), { recursive: true })
      .map(String)
      .filter((f) => /\.[cm]?[jt]s$/.test(f))
      .map((f) => `src/${f.replaceAll(BS, "/")}`);
    expect(files).toContain("src/core/model/escape.ts");
    const holders = files.filter((f) => bounds.test(read(f))).sort();
    expect(holders).toEqual([
      "src/core/book/paths.ts",
      "src/core/model/escape.ts",
    ]);
    // ADR-0002 rule 4 (gf-arch28): paths.ts holds git's fold set, a separate set;
    // the only bound it may share with the escape set is 0x206f.
    const inPaths = read("src/core/book/paths.ts").match(
      new RegExp(bounds.source, "gi"),
    );
    expect(inPaths).toEqual(["0x206f"]);
  });
});

describe("no raw member of the set in the vector sources or docs (criterion 19)", () => {
  it.each([
    "test/core/model/escape.test.ts",
    "test/core/model/canonical-escape.test.ts",
    "test/core/model/yaml-escape.test.ts",
    "test/cli/escape.test.ts",
    "docs/commands.md",
  ])("%s holds none", (file) => {
    const raw = [...read(file)]
      .map((c) => c.codePointAt(0) ?? 0)
      .filter(inAdrSet)
      .map((cp) => `U+${cp.toString(16).toUpperCase()}`);
    expect(raw).toEqual([]);
  });

  it("the check sees a raw member when one is there", () => {
    expect(
      [...`a${String.fromCodePoint(0x202e)}`].some((c) =>
        inAdrSet(c.codePointAt(0) ?? 0),
      ),
    ).toBe(true);
  });
});
