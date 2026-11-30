// CAP-073 QE (ADR-0002 rule 2, gf-arch40): edge cases of the folder-name rule and the
// data-only import rule that criteria 1 to 6 do not name. checkSrc is file-local to
// test/build/src-layout.test.ts, so this file reads that file's text, takes the tier
// constants and checkSrc, and runs that exact code, as src-layout-qe.test.ts does; it
// copies no rule. Every non-ASCII code point is written as an escape (CAP-058).
import { readFileSync } from "node:fs";
import path from "node:path/posix";
import { fileURLToPath } from "node:url";
import { runInThisContext } from "node:vm";
import ts from "typescript";
import { describe, expect, it } from "vitest";

type CheckSrc = (
  files: readonly string[],
  read: (file: string) => string,
) => string[];

const source = readFileSync(
  fileURLToPath(new URL("./src-layout.test.ts", import.meta.url)),
  "utf8",
);
const startMark = "const coreBuiltins";
const endMark = "return failures;\n}";
const start = source.indexOf(startMark);
const end = source.indexOf(endMark, start);

function loadCheckSrc(): CheckSrc {
  const js = ts.transpileModule(source.slice(start, end + endMark.length), {
    compilerOptions: { target: ts.ScriptTarget.ES2022 },
  }).outputText;
  const factory = runInThisContext(
    `(function (ts, path) {\n${js}\nreturn checkSrc;\n})`,
  ) as (t: typeof ts, p: typeof path) => CheckSrc;
  return factory(ts, path);
}

const checkSrc = loadCheckSrc();
const one = (file: string, text: string) => checkSrc([file], () => text);
const line = (file: string, specifier: string) =>
  `${file}: import-boundary rule: ${specifier}`;

describe("CAP-073 QE: the checker under test is the one in src-layout.test.ts", () => {
  it("finds relativeOk and checkSrc in the extracted slice", () => {
    expect(start).toBeGreaterThan(-1);
    expect(end).toBeGreaterThan(start);
    expect(source.slice(start, end)).toContain("function relativeOk(");
    expect(source.slice(start, end)).toContain("function checkSrc(");
  });
});

describe("CAP-073 QE: folder names outside ^[a-z0-9._-]+$ get one layout line", () => {
  it.each([
    ["full-width m", "src/core/\uff4dodel/x.ts"],
    ["Greek omicron", "src/core/m\u03bfdel/x.ts"],
    ["dotless i", "src/core/mod\u0131l/x.ts"],
    ["zero-width space", "src/core/mo\u200bdel/x.ts"],
    ["combining acute", "src/core/mo\u0301del/x.ts"],
    ["Kelvin sign", "src/core/\u212aodel/x.ts"],
    ["deep upper case", "src/core/model/a/b/C/x.ts"],
    ["upper case under tier (a)", "src/core/Positions/x.ts"],
    ["tab", "src/core/model\t/x.ts"],
    ["trailing space", "src/core/model /x.ts"],
    ["empty segment", "src/core//x.ts"],
    ["backslash", "src/core/model\\sub/x.ts"],
    ["tilde", "src/core/model~1/x.ts"],
    ["colon", "src/core/model:x/x.ts"],
    ["upper-case src", "Src/core/x.ts"],
  ])("refuses a folder with a %s", (_label, file) => {
    expect(checkSrc([file], () => "export {};")).toEqual([
      `${file}: layout rule`,
    ]);
  });

  it("gives one layout line and one file-type line, not two layout lines", () => {
    expect(checkSrc(["src/Core/Model/x.TS"], () => "export {};")).toEqual([
      "src/Core/Model/x.TS: layout rule",
      "src/Core/Model/x.TS: file-type rule",
    ]);
  });

  it("leaves an upper-case file name in a lower-case folder alone", () => {
    expect(checkSrc(["src/core/model/X.ts"], () => "export {};")).toEqual([]);
  });

  it("refuses an upper-case folder even when it has no imports to judge", () => {
    expect(checkSrc(["src/cli/A/x.ts"], () => "")).toEqual([
      "src/cli/A/x.ts: layout rule",
    ]);
  });
});

describe("CAP-073 QE: relative paths are judged after they resolve", () => {
  it.each([
    "../../core/model/y.js",
    "../../../src/core/context/y.js",
    "../book/../model/y.js",
    "./index.js",
    "./y.ts",
  ])("accepts %s from src/core/model/x.ts", (specifier) => {
    expect(one("src/core/model/x.ts", `import a from "${specifier}";`)).toEqual(
      [],
    );
  });

  it.each([
    "../../core/book/y.js",
    "../model/../book/y.js",
    "../book/index.js",
    "../book",
    "../book/",
    "../book/y.ts",
    ".",
    "../model",
    "../Model/y.js",
    "../modelx/y.js",
    "../model.js",
    "../Codes.js",
    "../codes",
    "../codes.ts",
    "../codes.mjs",
    "../codes.js/",
    "../../codes.js",
  ])("refuses %s from src/core/model/x.ts with one line", (specifier) => {
    expect(one("src/core/model/x.ts", `import a from "${specifier}";`)).toEqual(
      [line("src/core/model/x.ts", specifier)],
    );
  });

  it.each([
    ["src/core/model/sub/x.ts", "../../book/y.js"],
    ["src/core/context/x.mts", "../book/y.js"],
    ["src/core/artifacts/x.cts", "../positions/y.js"],
  ])("refuses in %s: %s", (file, specifier) => {
    expect(one(file, `import a from "${specifier}";`)).toEqual([
      line(file, specifier),
    ]);
  });
});

describe("CAP-073 QE: every import form from a data-only file is judged", () => {
  const book = "../book/y.js";
  it.each([
    `import type { T } from "${book}";`,
    `import { type T } from "${book}";`,
    `export type { T } from "${book}";`,
    `export * from "${book}";`,
    `export * as ns from "${book}";`,
    `export { a } from "${book}";`,
    `import "${book}";`,
    `import a from "${book}" with { type: "json" };`,
    `export const f = () => import("${book}");`,
    "export const f = () => import(`../book/y.js`);",
    `const r = require("${book}");`,
    "const r = require(`../book/y.js`);",
    `import r = require("${book}");`,
    `type T = import("${book}").T;`,
    `export {};\ndeclare module "${book}" { interface T { a: 1 } }`,
    `export const r = /"/; import a from "${book}";`,
  ])("refuses %j in src/core/model/x.ts with one line", (text) => {
    expect(one("src/core/model/x.ts", text)).toEqual([
      line("src/core/model/x.ts", book),
    ]);
  });

  it.each([
    `// import a from "../book/y.js";\nexport {};`,
    `/* export * from "../book/y.js"; */\nexport {};`,
    `export const s = 'import a from "../book/y.js"';`,
    'export const s = `import a from "../book/y.js"`;',
    `export const s = "require('../book/y.js')";`,
  ])("does not read an import in a comment or string: %j", (text) => {
    expect(one("src/core/model/x.ts", text)).toEqual([]);
  });

  it("gives one line per import, so two imports of one path give two lines", () => {
    const text = 'import a from "../book/y.js";\nimport b from "../book/y.js";';
    expect(one("src/core/model/x.ts", text)).toEqual([
      line("src/core/model/x.ts", "../book/y.js"),
      line("src/core/model/x.ts", "../book/y.js"),
    ]);
  });
});

describe("CAP-073 QE: contract modules import only the other contract module", () => {
  it.each([
    ["src/core/codes.ts", "../core/result.js"],
    ["src/core/codes.ts", "./model/../result.js"],
    ["src/core/result.ts", "../core/codes.js"],
    ["src/core/codes.ts", "node:util/types"],
  ])("accepts in %s: %s", (file, specifier) => {
    expect(one(file, `import a from "${specifier}";`)).toEqual([]);
  });

  it.each([
    ["src/core/codes.ts", "./codes.js"],
    ["src/core/result.ts", "./result.js"],
    ["src/core/codes.ts", "./result"],
    ["src/core/codes.ts", "./result.ts"],
    ["src/core/codes.ts", "./model/y.js"],
    ["src/core/result.ts", "./book/y.js"],
    ["src/core/codes.ts", "node:path"],
    ["src/core/codes.ts", "node:process"],
    ["src/core/result.ts", "node:fs"],
    ["src/core/result.ts", "node:fs/promises"],
  ])("refuses in %s: %s", (file, specifier) => {
    expect(one(file, `import a from "${specifier}";`)).toEqual([
      line(file, specifier),
    ]);
  });

  it("refuses a type-only import of a data-only file from a contract module", () => {
    expect(
      one("src/core/codes.ts", 'import type { R } from "./model/y.js";'),
    ).toEqual([line("src/core/codes.ts", "./model/y.js")]);
  });
});
