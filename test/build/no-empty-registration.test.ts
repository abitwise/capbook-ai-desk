// CAP-102 R-3b (CAP-099 QE G2, owner ruling R5): a registration that is empty on every leg
// registers no test, so neither the skip guards nor a cross-leg total can see it. This guard
// reads every script file under test/, fixtures included, and fails, listing file:line, on
// a table call on it, test or describe (any chain) whose only argument is a literal empty
// array, and on a describe call with a name and no function. The patterns run over the
// whole file text, so a call split over lines is still caught, at the line where it starts.
// The patterns are regex literals, which never match their own source, and planted cases
// are built from fragments, so this file is scanned like any other.
import {
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const root = fileURLToPath(new URL("../../", import.meta.url));

const FORMS: readonly RegExp[] = [
  // A table call on it, test or describe, through any chain, whose only argument is a
  // literal empty array (spaces, line breaks and one trailing comma allowed).
  /\b(?:it|test|describe)(?:\s*\.\s*[\w$]+)*?\s*\.\s*each\s*\(\s*\[\s*\]\s*,?\s*\)/g,
  // A describe call with a string-literal name and no function, or an undefined one.
  /\bdescribe\s*\(\s*(?:"[^"\n]*"|'[^'\n]*'|`[^`\n]*`)\s*(?:,\s*undefined\s*)?,?\s*\)/g,
];
const SCRIPT = /\.(?:ts|mts|cts|js|mjs|cjs)$/;

// 1-based line numbers where a form starts, sorted, each once.
function formLines(text: string): number[] {
  const hits = new Set<number>();
  for (const form of FORMS) {
    for (const m of text.matchAll(form)) {
      hits.add(text.slice(0, m.index).split("\n").length);
    }
  }
  return [...hits].sort((a, b) => a - b);
}

// One `<label>/<path>:<line>` per hit, in path order. Regular files only, no symlinks.
function scanTree(dir: string, label: string): string[] {
  const files = readdirSync(dir, { recursive: true, withFileTypes: true })
    .filter((e) => e.isFile() && SCRIPT.test(e.name))
    .map((e) => relative(dir, join(e.parentPath, e.name)).split(sep).join("/"))
    .sort();
  return files.flatMap((file) =>
    formLines(readFileSync(join(dir, file), "utf8")).map(
      (line) => `${label}/${file}:${String(line)}`,
    ),
  );
}

const D = ".";
const E = "each";
const Q = '"';
const planted: readonly string[] = [
  `it${D}${E}([])("a", f)`,
  `test${D}${E}([ ])("a", f)`,
  `describe${D}${E}([])("g", f)`,
  `it${D}concurrent${D}${E}([])("a", f)`,
  `describe(${Q}g${Q})`,
  `describe(${Q}g${Q}, undefined)`,
];

describe("no registration that is empty on every leg under test/ (CAP-102 R-3b)", () => {
  it("the scan of test/ finds nothing", () => {
    expect(scanTree(join(root, "test"), "test")).toEqual([]);
  });

  it.each(planted)("the form %s is reported with its line", (form) => {
    expect(formLines(`ok\n${form}\n`)).toEqual([2]);
  });

  it("a table call split over lines is reported at the line where it starts", () => {
    expect(formLines(`ok\nit${D}${E}(\n  [],\n)("a", f);\n`)).toEqual([2]);
  });

  it.each([
    `it${D}${E}([1])("a", f)`,
    `it${D}${E}(rows)("a", f)`,
    `describe(${Q}g${Q}, () => {})`,
    "const e = [];",
  ])("the text %s is not reported", (text) => {
    expect(formLines(`ok\n${text}\n`)).toEqual([]);
  });

  it("this file's own text is not reported, and one appended form is", () => {
    const own = readFileSync(fileURLToPath(import.meta.url), "utf8");
    expect(formLines(own)).toEqual([]);
    const last = own.split("\n").length;
    expect(formLines(`${own}${planted[0] ?? ""}`)).toEqual([last]);
  });

  it("reads exactly the six script extensions, at any depth", () => {
    const dir = mkdtempSync(join(tmpdir(), "capdesk-no-empty-"));
    try {
      mkdirSync(join(dir, "fixtures", "deep"), { recursive: true });
      for (const ext of ["ts", "mts", "cts", "js", "mjs", "cjs", "json"]) {
        writeFileSync(
          join(dir, "fixtures", "deep", `a.${ext}`),
          `ok\n${planted[0] ?? ""}\n`,
        );
      }
      expect(scanTree(dir, "tmp")).toEqual(
        ["cjs", "cts", "js", "mjs", "mts", "ts"].map(
          (ext) => `tmp/fixtures/deep/a.${ext}:2`,
        ),
      );
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});
