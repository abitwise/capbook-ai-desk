// CAP-058 (Trojan Source hygiene): tracked files under src/ and test/ must hold no raw
// invisible or bidi character. The set is written as numeric ranges, so this file holds
// none itself. A test that needs one builds it at run time with String.fromCodePoint.
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const root = fileURLToPath(new URL("../../", import.meta.url));

const RANGES: readonly (readonly [number, number])[] = [
  [0x7f, 0x9f],
  [0xad, 0xad],
  [0x61c, 0x61c],
  [0x180e, 0x180e],
  [0x200b, 0x200f],
  [0x2028, 0x202e],
  [0x2060, 0x206f],
  [0xfeff, 0xfeff],
  [0xfff9, 0xfffb],
  [0xe0000, 0xe007f],
];

// One message per character, as `<file>:<line>: U+XXXX`; only LF starts a new line.
function findInvisible(
  files: readonly string[],
  read: (file: string) => string,
): string[] {
  const found: string[] = [];
  for (const file of files) {
    let line = 1;
    for (const ch of read(file)) {
      const cp = ch.codePointAt(0) as number;
      if (cp === 0x0a) line += 1;
      if (RANGES.some(([lo, hi]) => cp >= lo && cp <= hi)) {
        found.push(
          `${file}:${line}: U+${cp.toString(16).toUpperCase().padStart(4, "0")}`,
        );
      }
    }
  }
  return found;
}

// GIT_* is stripped so a hook-set GIT_DIR or GIT_INDEX_FILE cannot redirect the read.
function gitEnv(): NodeJS.ProcessEnv {
  return Object.fromEntries(
    Object.entries(process.env).filter(([key]) => !key.startsWith("GIT_")),
  );
}

function tracked(cwd: string): string[] {
  const out = execFileSync("git", ["ls-files", "-z", "--", "src", "test"], {
    cwd,
    env: gitEnv(),
    encoding: "utf8",
  });
  return out.split("\0").filter((name) => name !== "");
}

describe("no raw invisible characters in tracked src/ and test/ files", () => {
  it("reports each character of the 10 ranges with file, line and code point", () => {
    const points = [
      0x7f, 0x9f, 0xad, 0x61c, 0x180e, 0x200b, 0x202e, 0x2066, 0xfeff, 0xfffb,
      0xe0001,
    ];
    const text = points
      .map((cp) => "a" + String.fromCodePoint(cp) + "\n")
      .join("");
    expect(findInvisible(["x/s.ts"], () => text)).toEqual([
      "x/s.ts:1: U+007F",
      "x/s.ts:2: U+009F",
      "x/s.ts:3: U+00AD",
      "x/s.ts:4: U+061C",
      "x/s.ts:5: U+180E",
      "x/s.ts:6: U+200B",
      "x/s.ts:7: U+202E",
      "x/s.ts:8: U+2066",
      "x/s.ts:9: U+FEFF",
      "x/s.ts:10: U+FFFB",
      "x/s.ts:11: U+E0001",
    ]);
  });

  it("accepts visible ASCII, tab, LF, CR and the code points just outside the ranges", () => {
    let ascii = "";
    for (let cp = 0x20; cp <= 0x7e; cp += 1) ascii += String.fromCharCode(cp);
    const text =
      ascii +
      "\t\n\r" +
      String.fromCodePoint(
        0x7e,
        0xa0,
        0x200a,
        0x2010,
        0x2027,
        0x202f,
        0x205f,
        0x2070,
        0xfefe,
        0xfffc,
      );
    expect(findInvisible(["x/s.ts"], () => text)).toEqual([]);
  });

  it("finds none in the tracked files, and the list includes src/index.ts and this file", () => {
    const files = tracked(root);
    expect(files).toContain("src/index.ts");
    expect(files).toContain("test/build/invisible-chars.test.ts");
    expect(
      findInvisible(files, (f) => readFileSync(join(root, f), "utf8")),
    ).toEqual([]);
  });
});
