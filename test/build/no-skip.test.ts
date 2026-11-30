// CAP-095 (owner ruling R5): a skipped test is a failure. This guard reads every script
// file under test/, fixtures included, and fails, listing file:line, on any form that
// skips, narrows or defers a test. The patterns are regex literals, and a regex literal
// never matches its own source, so no line of this file is exempt: the guard file is
// scanned like any other. Planted cases are built from fragments for the same reason. Do
// not write a literal skip, only or todo form anywhere in this file, comments included.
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
  /\.skip\(/,
  /\.skip\./,
  /\.skipIf\(/,
  /\.only\(/,
  /\.only\./,
  /\.todo\(/,
  /\b(?:xit|xtest|xdescribe|fit|fdescribe)\(/,
  // QE CAP-095: forms the six call patterns miss. A bare property access (an alias, a
  // spaced call, or a call head whose parenthesis is on the next line).
  /\.(?:skip|skipIf|only|todo)(?:\s+\(|\s*[;,)\]}]|\s*$)/,
  // A computed access with a string key.
  /\[\s*["'`](?:skip|skipIf|only|todo)["'`]\s*\]/,
  // A test options object that sets the flag to true.
  /\b(?:skip|only|todo)\s*:\s*true\b/,
  // The test context's skip taken out by destructuring (a parameter or a const).
  /\{\s*(?:[\w$]+\s*,\s*)*skip\s*(?:,\s*[\w$]+\s*)*\}\s*(?:\)|=(?!=)|:)/,
  // CAP-099 (owner ruling: a platform condition is a skip): the run-if call and chain, a
  // bare property access, and a computed access with a string key.
  /\.runIf\(/,
  /\.runIf\./,
  // The group keeps this line from matching its own text, as in the skip form above.
  /\.(?:runIf)(?:\s+\(|\s*[;,)\]}]|\s*$)/,
  /\[\s*["'`]runIf["'`]\s*\]/,
];
const SCRIPT = /\.(?:ts|mts|cts|js|mjs|cjs)$/;

// 1-based line numbers of every line that holds a form.
function formLines(text: string): number[] {
  const hits: number[] = [];
  text.split("\n").forEach((line, i) => {
    if (FORMS.some((form) => form.test(line))) hits.push(i + 1);
  });
  return hits;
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
const X = "x";
const F = "f";
const Q = '"';
const S = "'";
const B = "`";
const C = ":";
const K = "skip";
const planted: readonly string[] = [
  `it${D}skip("a", f)`,
  `describe${D}skip("a", f)`,
  `test${D}skip("a", f)`,
  `it${D}skip${D}each([1])("a", f)`,
  `it${D}only${D}each([1])("a", f)`,
  `it${D}only("a", f)`,
  `describe${D}skipIf(c)("a", f)`,
  `ctx${D}skip()`,
  `it${D}todo("a")`,
  `${X}it("a", f)`,
  `${X}test("a", f)`,
  `${X}describe("a", f)`,
  `${F}it("a", f)`,
  `${F}describe("a", f)`,
  ` ${F}it("a", f)`,
  `(${F}it("a", f)`,
  // QE CAP-095 additions.
  `test${D}skip${D}for([1])("a", f)`,
  `it${D}concurrent${D}skip("a", f)`,
  `describe${D}skip${D}each([1])("a", f)`,
  `it${D}skip ("a", f)`,
  `const s = it${D}skip;`,
  `wrap(it${D}only)`,
  `[it${D}todo, it]`,
  `it${D}skip`,
  `it[${Q}skip${Q}]("a", f)`,
  `it[${S}only${S}]("a", f)`,
  `it[${B}todo${B}]("a")`,
  `it("a", { skip${C} true }, f)`,
  `describe("a", { only${C} true }, f)`,
  `it("a", { todo${C} true })`,
  `it("a", ({ ${K} }) => ${K}())`,
  `it("a", async ({ expect, ${K} }) => {`,
  `it("a", ({ ${K} }: TestContext) => {`,
  `const { ${K} } = ctx;`,
  // CAP-099 (owner ruling: a platform condition is a skip): the run-if forms, and the
  // skip-if form pinned for it and test.
  `it${D}runIf(c)("a", f)`,
  `describe${D}runIf(c)("a", f)`,
  `test${D}runIf(c)("a", f)`,
  `it${D}runIf(c)${D}each([1])("a", f)`,
  `it${D}runIf ("a", f)`,
  `const r = it${D}runIf;`,
  `it[${Q}runIf${Q}](c)`,
  `it${D}skipIf(c)("a", f)`,
  `test${D}skipIf(c)("a", f)`,
];

describe("no skipped, only or todo test under test/", () => {
  it("the scan of test/ finds nothing", () => {
    expect(scanTree(join(root, "test"), "test")).toEqual([]);
  });

  it.each(planted)("the form %s is reported with its line", (form) => {
    expect(formLines(`ok\n${form}\n`)).toEqual([2]);
  });

  it.each([
    'const a = "the only error";',
    "skipped",
    "expect(r.skipped).toBe(0);",
    "expect(a).toFit(b);",
    "onlyIf(c);",
    "const o = { skip: [] };",
    // QE CAP-095: real option keys and counters on main and the open branches.
    'skip: phase === "read" ? 1 : 0,',
    "if (skip > 0) { skip -= 1; }",
    "const WALK = { skip: [], listOnly: [] };",
    "walk({ skip: [x] });",
    "x.skipped;",
    'it("a", { timeout: 30_000 }, f);',
    // CAP-099: names that only start with the run-if word.
    "runIfNeeded(c);",
    "const runIf = 1;",
    "x.runIfReady();",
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
    const dir = mkdtempSync(join(tmpdir(), "capdesk-no-skip-"));
    try {
      mkdirSync(join(dir, "fixtures", "deep"), { recursive: true });
      const exts = [
        "ts",
        "mts",
        "cts",
        "js",
        "mjs",
        "cjs",
        "json",
        "yaml",
        "md",
      ];
      for (const ext of exts) {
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
