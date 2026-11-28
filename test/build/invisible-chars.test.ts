// CAP-058 (Trojan Source hygiene): tracked files under src/ and test/ must hold no raw
// invisible or bidi character. The set is written as numeric ranges, so this file holds
// none itself. A test that needs one builds it at run time with String.fromCodePoint.
import { execFileSync } from "node:child_process";
import {
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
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

// CAP-058 QE: the ranges checked against the ticket's set written out independently, the
// boundaries, line numbering, and a real git index with tracked, untracked and outside files.
describe("CAP-058 QE: the guard's set, boundaries, lines and tracked-file scope", () => {
  // The ticket's PCRE class, transcribed as hex text; the regex is built at run time.
  const TICKET_SET = [
    "007F-009F",
    "00AD",
    "061C",
    "180E",
    "200B-200F",
    "2028-202E",
    "2060-206F",
    "FEFF",
    "FFF9-FFFB",
    "E0000-E007F",
  ];
  const bs = String.fromCharCode(92);
  const oracle = new RegExp(
    "^[" +
      TICKET_SET.map((r) =>
        r
          .split("-")
          .map((h) => bs + "u{" + h + "}")
          .join("-"),
      ).join("") +
      "]$",
    "u",
  );
  const hex = (cp: number): string =>
    "U+" + cp.toString(16).toUpperCase().padStart(4, "0");

  it("flags exactly the ticket's set over every Unicode scalar value", () => {
    const parts: string[] = [];
    const want: string[] = [];
    let line = 1;
    for (let cp = 0; cp <= 0x10ffff; cp += 1) {
      if (cp >= 0xd800 && cp <= 0xdfff) continue;
      const ch = String.fromCodePoint(cp);
      parts.push(ch);
      if (cp === 0x0a) line += 1;
      if (oracle.test(ch)) want.push(`all.ts:${line}: ${hex(cp)}`);
    }
    // 33 + 1 + 1 + 1 + 5 + 7 + 16 + 1 + 3 + 128 code points.
    expect(want).toHaveLength(196);
    const text = parts.join("");
    expect(findInvisible(["all.ts"], () => text)).toEqual(want);
  });

  it("flags both ends of every range and neither neighbour outside it", () => {
    for (const r of TICKET_SET) {
      const [lo, hi] = r.split("-").map((h) => parseInt(h, 16)) as [
        number,
        number | undefined,
      ];
      const top = hi ?? lo;
      for (const cp of [lo, top]) {
        expect(findInvisible(["b.ts"], () => String.fromCodePoint(cp))).toEqual(
          [`b.ts:1: ${hex(cp)}`],
        );
      }
      for (const cp of [lo - 1, top + 1]) {
        expect(findInvisible(["b.ts"], () => String.fromCodePoint(cp))).toEqual(
          [],
        );
      }
    }
  });

  it("counts lines by LF, so CRLF files keep their line numbers, and keeps order", () => {
    const rlo = String.fromCodePoint(0x202e);
    const tag = String.fromCodePoint(0xe0041);
    const files: Record<string, string> = {
      "a.ts": rlo + "x\r\ny\r\nz" + tag + rlo + "\r\n",
      "b.ts": "clean\n",
      "c.ts": "\n\n" + tag,
    };
    expect(
      findInvisible(["a.ts", "b.ts", "c.ts"], (f) => files[f] ?? ""),
    ).toEqual([
      "a.ts:1: U+202E",
      "a.ts:3: U+E0041",
      "a.ts:3: U+202E",
      "c.ts:3: U+E0041",
    ]);
  });

  it("scans tracked src/ and test/ files only: not untracked files, not other folders", () => {
    const env = gitEnv();
    const dir = mkdtempSync(join(tmpdir(), "invisible-chars-qe-"));
    const rlo = String.fromCodePoint(0x202e);
    try {
      execFileSync("git", ["init", "-q"], { cwd: dir, env });
      for (const sub of ["src", "test", "docs"]) mkdirSync(join(dir, sub));
      writeFileSync(join(dir, "src/a.ts"), "export const a = 1;\n");
      writeFileSync(
        join(dir, "test/new.test.ts"),
        '// ok\nconst s = "' + rlo + '";\n',
      );
      writeFileSync(join(dir, "test/untracked.ts"), rlo + "\n");
      writeFileSync(join(dir, "docs/d.md"), rlo + "\n");
      writeFileSync(join(dir, "top.ts"), rlo + "\n");
      execFileSync(
        "git",
        ["add", "src/a.ts", "test/new.test.ts", "docs/d.md", "top.ts"],
        { cwd: dir, env },
      );
      const files = tracked(dir);
      expect(files).toEqual(["src/a.ts", "test/new.test.ts"]);
      expect(
        findInvisible(files, (f) => readFileSync(join(dir, f), "utf8")),
      ).toEqual(["test/new.test.ts:2: U+202E"]);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it("throws when git cannot list files, so the real run cannot pass on a git error", () => {
    // Assumes the temp directory is not inside a git repository, as on CI and dev hosts.
    const dir = mkdtempSync(join(tmpdir(), "invisible-chars-qe-nogit-"));
    try {
      expect(() => tracked(dir)).toThrow();
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});
