// CAP-063 QE (ADR-0002 rule 2, gf-arch26, gf-arch27, gf-arch30): edge cases of the
// import-boundary check that criteria 4 to 9 do not name. checkSrc is file-local to
// test/build/src-layout.test.ts, so this file reads that file's text, takes the tier
// constants and the checkSrc function, and runs that exact code; it copies no rule.
// Each refusal expects exactly one failure line, in the form
// `<file>: import-boundary rule: <specifier>`.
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

describe("CAP-063 QE: the checker under test is the one in src-layout.test.ts", () => {
  it("finds the tier constants and checkSrc", () => {
    expect(start).toBeGreaterThan(-1);
    expect(end).toBeGreaterThan(start);
    expect(source.slice(start, end)).toContain("function checkSrc(");
  });
});

describe("CAP-063 QE: tier boundaries are drawn by the file path", () => {
  it.each([
    ["src/core/modelx/x.ts", "node:fs"],
    ["src/core/contexts/x.ts", "node:child_process"],
    ["src/core/model.ts", "node:path"],
    ["src/core/x.ts", "node:fs/promises"],
    ["src/core/positions/x.ts", "node:process"],
  ])("treats %s as tier (a): %s is accepted", (file, specifier) => {
    expect(one(file, `import a from "${specifier}";`)).toEqual([]);
  });

  it.each([
    ["src/core/modelx/x.ts", "node:sqlite"],
    ["src/core/model/sub/deep/x.ts", "node:fs"],
    ["src/core/context/x.mts", "node:fs"],
    ["src/core/artifacts/x.cts", "node:path"],
  ])("refuses in %s: %s", (file, specifier) => {
    expect(one(file, `import a from "${specifier}";`)).toEqual([
      line(file, specifier),
    ]);
  });
});

describe("CAP-063 QE: node: specifiers match the list as the whole text", () => {
  it.each([
    "NODE:fs",
    "Node:fs",
    "node:FS",
    "node:fs/",
    "node:fs/promises/",
    "node:fs/promises/x",
    "node:",
    "node:node:fs",
    "node:./fs",
    "node:path/posix",
    "node:util",
    "node:test",
    "fs",
    "fs/promises",
    "crypto",
    "",
  ])("refuses %j in src/core/book/x.ts with one line", (specifier) => {
    expect(one("src/core/book/x.ts", `import a from "${specifier}";`)).toEqual([
      line("src/core/book/x.ts", specifier),
    ]);
  });
});

describe("CAP-063 QE: characters outside the gf-arch30 class", () => {
  // Each code point is written as a \uXXXX escape in the virtual source (so this file
  // holds no raw invisible character, CAP-058); "@" marks where it goes.
  const cp = (hex: string) => String.fromCharCode(parseInt(hex, 16));
  const escaped: [string, string][] = [
    ["@@/cli/x.js", "FF0E"],
    ["@@/cli/x.js", "2024"],
    ["..@cli/x.js", "2215"],
    ["..@cli/x.js", "FF0F"],
    ["../@li/x.js", "0441"],
    ["z@d", "043E"],
    ["node@crypto", "FF1A"],
    ["./y@.js", "200B"],
    ["../.@./cli/x.js", "2028"],
    ["../.@./cli/x.js", "000B"],
    ["../.@./cli/x.js", "000C"],
    ["../.@./cli/x.js", "0000"],
    ["../.@./cli/x.js", "00A0"],
  ];
  const plain = [
    "../. ./cli/x.js",
    " ../cli/x.js",
    "node:crypto ",
    "node:crypto#x",
    "@scope/x",
  ];
  it.each([
    ...escaped.map(([at, hex]) => [
      at.replaceAll("@", `\\u${hex}`),
      at.replaceAll("@", cp(hex)),
    ]),
    ...plain.map((s) => [s, s]),
  ])(
    "refuses %j in src/core/model/x.ts with one line",
    (written, specifier) => {
      expect(one("src/core/model/x.ts", `import a from "${written}";`)).toEqual(
        [line("src/core/model/x.ts", specifier)],
      );
    },
  );
});

describe("CAP-063 QE: every syntax form that ts.preProcessFile reports is checked", () => {
  it.each([
    'export const f = () => import("node:sqlite");',
    'const r = require("node:sqlite"); export { r };',
    'import x = require("node:sqlite"); export { x };',
    'type T = typeof import("node:sqlite"); export type { T };',
    'export { a } from "node:sqlite";',
    'export * from "node:sqlite";',
    'export type * from "node:sqlite";',
    'import type { A } from "node:sqlite"; export type { A };',
    'export type { A } from "node:sqlite";',
    'import "node:sqlite";',
    'import a from "node:sqlite" with { type: "json" }; export { a };',
  ])("refuses node:sqlite in src/core/model/x.ts via %j", (text) => {
    expect(one("src/core/model/x.ts", text)).toEqual([
      line("src/core/model/x.ts", "node:sqlite"),
    ]);
  });

  it.each([
    'export const f = () => import("../../cli/x.js?a");',
    'const r = require("../../cli/x.js#a"); export { r };',
    'import type { A } from "../../cli/x.js?a"; export type { A };',
  ])("refuses a ? or # specifier via %j with one line", (text) => {
    const specifier = /"([^"]+)"/.exec(text)?.[1] ?? "";
    expect(one("src/core/model/x.ts", text)).toEqual([
      line("src/core/model/x.ts", specifier),
    ]);
  });
});

// CAP-063 QE re-check (QE gap 1 fix, ADR-0002 rule 2, gf-arch15 and gf-arch30): the
// syntax-tree supplement reads a JS string escape the way ts.preProcessFile and tsc do.
// tsc emits `"node:sqlite"` as "node:sqlite", so the checker judges the decoded
// specifier, the one Node loads. "Never decoded" is about % and URL forms, not JS escapes.
describe("CAP-063 QE: specifiers the token scan misses, re-check of the fix", () => {
  it.each([
    [
      "src/core/book/x.ts",
      'export * as s from "node:\\u0073qlite";',
      "node:sqlite",
    ],
    [
      "src/core/book/x.ts",
      'export * as c from "..\\u002f..\\u002fcli/x.js";',
      "../../cli/x.js",
    ],
    ["src/core/model/x.ts", 'export * as f from "node:\\u0066s";', "node:fs"],
    [
      "src/core/book/x.ts",
      'export const q = /"/; import a from "node:\\u0073qlite"; export { a };',
      "node:sqlite",
    ],
    [
      "src/core/model/x.ts",
      "export const q = /`/;\nexport const p = import(`node:sqlite`);",
      "node:sqlite",
    ],
    [
      "src/core/model/x.ts",
      'export const q = /["\'`]/; import a from "node:sqlite"; export { a };',
      "node:sqlite",
    ],
    [
      "src/core/model/x.ts",
      'export * as /* "x" */ a from /* ` */ "node:sqlite";',
      "node:sqlite",
    ],
    [
      "src/core/model/x.ts",
      'export type * as t from "node:sqlite";',
      "node:sqlite",
    ],
    [
      "src/core/model/x.ts",
      'export const r = require?.("node:sqlite");',
      "node:sqlite",
    ],
  ])("in %s refuses %j with one line", (file, text, specifier) => {
    expect(one(file, text)).toEqual([line(file, specifier)]);
  });

  it("gives two namespace exports of one specifier two lines", () => {
    expect(
      one(
        "src/core/model/x.ts",
        'export * as a from "node:sqlite"; export * as b from "node:sqlite";',
      ),
    ).toEqual([
      line("src/core/model/x.ts", "node:sqlite"),
      line("src/core/model/x.ts", "node:sqlite"),
    ]);
  });

  it.each([
    ["src/core/book/x.ts", 'export * as f from "node:\\u0066s";'],
    ["src/core/book/x.ts", 'export * as f from "node:f\\x73";'],
    [
      "src/core/model/x.ts",
      'declare module "node:sqlite" { export const x: number; }',
    ],
    [
      "src/core/model/x.ts",
      'export const q = /"/; declare module "../../cli/x.js" { export const x: number; }',
    ],
    [
      "src/core/model/x.ts",
      'export * as d from "../model/d.js" with { type: "node:sqlite" };',
    ],
    [
      "src/core/model/x.ts",
      'export const q = /"/; export * as d from "../model/d.js" with { type: "node:sqlite" };',
    ],
  ])("in %s accepts %j", (file, text) => {
    expect(one(file, text)).toEqual([]);
  });
});
