// CAP-160 QE (task cap160-qe): attacks on the comment-blanking reader of
// scripts/gate-tier.mjs. Each synthetic source holds one real import of m.ts beside a
// form that could confuse the reader. The import must join the closure or the file must
// fail closed: a real import is never dropped silently. Synthetic trees only; the real
// tree is not read or edited.
import { describe, expect, it } from "vitest";
import { closure } from "../../scripts/gate-tier.mjs";

const G = "test/core/model/parse-work-calibration-p4b-2.test.ts";
const M = "src/core/model/m.ts";
const S = "../../../src/core/model/m.js";

/** The closure of G over a tree that holds `source` and an empty m.ts. */
const scan = (source: string) =>
  closure(G, {
    has: (p: string) => p === G || p === M,
    read: (p: string) => (p === G ? source : ""),
  });

const imp = `import{z}from"${S}";`;
const bt = "`";
const BOM = String.fromCharCode(0xfeff);

describe("QE: a real import beside a confusing form joins the closure", () => {
  const joins: [string, string][] = [
    ["// in a string", `const u = "a // b"; ${imp}\n`],
    ["/* in a string", `const u = "/* x"; ${imp}\n`],
    ["a quote of the other kind in a string", `const u = '"//'; ${imp}\n`],
    ["an escaped quote in a string", `const u = "a\\"//"; ${imp}\n`],
    ["a line continuation (LF)", `const u = "a\\\nb"; ${imp}\n`],
    ["a line continuation (CRLF)", `const u = "a\\\r\nb"; ${imp}\r\n`],
    ["// in template text", `const t = ${bt}// x \${1}${bt}; ${imp}\n`],
    [
      "nested templates",
      `const t = ${bt}a\${${bt}b\${${bt}c\${1}${bt}}${bt}}d${bt}; ${imp}\n`,
    ],
    [
      "braces and a quoted } inside ${}",
      `const t = ${bt}a\${ {x:1}.x }b\${"}"}c${bt}; ${imp}\n`,
    ],
    [
      "a backtick in a string inside ${}",
      `const t = ${bt}a\${ "${bt}" }b${bt}; ${imp}\n`,
    ],
    [
      "a block comment with a backtick inside ${}",
      `const t = ${bt}a\${ /* ${bt} */ 1 }b${bt}; ${imp}\n`,
    ],
    [
      "a line comment with a backtick inside ${}",
      `const t = ${bt}a\${ // ${bt}\n 1 }b${bt};\n${imp}\n`,
    ],
    [
      "a regex with a backtick and } inside ${}",
      `const t = ${bt}a\${ /${bt}}/.source }b${bt}; ${imp}\n`,
    ],
    [
      "an escaped backtick and \\${ in template text",
      `const t = ${bt}a\\${bt}b\\\${c}${bt}; ${imp}\n`,
    ],
    ["// in a regex", `const r = /\\/\\//; ${imp}\n`],
    ["/* in a regex", `const r = /a\\/*b/; ${imp}\n`],
    ["a / in a regex class", `const r = /[/"]/; ${imp}\n`],
    ["a quote in a regex", `const r = /"/; ${imp}\n`],
    ["a backtick in a regex", `const r = /${bt}/; ${imp}\n`],
    ["a regex after return", `function f(s){ return /"/.test(s); }\n${imp}\n`],
    ["a division chain", `const n = 6 / 3 / 2; ${imp}\n`],
    ["a generic cast", `const a = <string>"x"; ${imp}\n`],
    ["comparisons", `const a = 1 < 2 > false; ${imp}\n`],
    ["CRLF line ends", `// c\r\n${imp}\r\nconst a = "x";\r\n`],
    [
      "the criterion 12 form 1 with CRLF line ends",
      `import {\r\n  a, // first; then b\r\n  b,\r\n} from "${S}";\r\n`,
    ],
    ["a byte order mark", `${BOM}${imp}\n`],
    ["a #! line", `#!/usr/bin/env node\n${imp}\n`],
    ["import type, compact", `import type{Z}from"${S}";\n`],
    ["export * as, compact", `export*as ns from"${S}";\n`],
    ["export { } from, compact", `export{z}from"${S}";\n`],
    ["a default import, compact", `import d from"${S}";\n`],
    ["import attributes", `import j from"${S}"with{type:"json"};\n`],
    ["typeof import() in a type", `type T = typeof import("${S}");\n`],
    [
      "an object literal inside ${} before a dist literal",
      `const t = ${bt}\${ {a: 1}.a + "../../../dist/core/model/m.js" }${bt};\n`,
    ],
    [
      "a dist template chunk that ends at its backtick (H3 control)",
      `const u = ${bt}\${root}/dist/core/model/m.js${bt};\n`,
    ],
  ];
  it.each(joins)("%s", (_, source) => {
    const c = scan(source);
    expect(Array.isArray(c), String(c)).toBe(true);
    expect(c).toContain(M);
  });
});

describe("QE: a form the reader cannot read fails closed", () => {
  const closed: [string, string, string][] = [
    ["a string open at the end", `${imp}\nconst s = "abc`, "string at line 2"],
    [
      "a template open at the end",
      `${imp}\nconst s = ${bt}abc`,
      "template at line 2",
    ],
    [
      "a block comment open at the end",
      `${imp}\n/* abc`,
      "block comment at line 2",
    ],
    [
      "a regex open at the end",
      `${imp}\nconst r = /abc`,
      "regex literal at line 2",
    ],
    [
      "a regex after ) read as a division, with a quote",
      `if (globalThis.x) /"/.test("a");\n${imp}\n`,
      "string at line 1",
    ],
    [
      "import = require",
      `import fs = require("${S}");\n`,
      "an import this reader cannot finish at line 1",
    ],
    [
      "import() of a template literal",
      `const m = await import(${bt}${S}${bt});\n`,
      "unrecognised import( form",
    ],
    [
      "H3: a dist chunk at ${ with no ${ before it",
      `const u = ${bt}../../../dist/core/model/m.js\${q}${bt};\n`,
      "a dist path with more text in its string at line 1",
    ],
    [
      "H3: a dist chunk at ${ in a nested template",
      `const u = ${bt}a\${${bt}\${r}/dist/core/model/m.js\${q}${bt}}b${bt};\n`,
      "a dist path with more text in its string at line 1",
    ],
    [
      "a block comment after a division on the same line",
      `const n = a / b; /* note */ ${imp}\n`,
      "block comment after a division at line 1",
    ],
  ];
  it.each(closed)("%s", (_, source, reason) => {
    const c = scan(source);
    expect(typeof c).toBe("string");
    expect(c).toContain(reason);
  });
});

describe("QE: a rule word inside a comment does not fire", () => {
  it.each([
    "// DIST(name)\n",
    "/* require(name) */\n",
    "// import (name)\n",
    "// createRequire(import.meta.url)\n",
    '// "../../../dist/a.js?v=1"\n',
    "/* export = x; import a = b; */\n",
  ])("%j stays clean", (source) => {
    expect(scan(source)).toEqual([G]);
  });
});

// ---- CAP-160 QE round 5 (cap160-qe5): the proven-slash rule of 40f99712. Appended.

describe("QE round 5: a slash the reader takes as proven is read as JS reads it", () => {
  const hidden = `import {\n  a, // first; then b\n} from "${S}";\n// a ${bt} b\n`;
  const re = `/${bt}/`;

  it.each([
    ["typeof", `const h = typeof ${re}.source;\n`],
    ["instanceof", `const h = x instanceof ${re}.constructor;\n`],
    ["in", `const h = "source" in ${re};\n`],
    ["new", `const h = new ${re}.constructor("a");\n`],
    ["delete", `delete ${re}.lastIndex;\n`],
    ["throw", `function f() { throw ${re}.source; }\n`],
    ["case", `switch (s) { case ${re}.source: break; }\n`],
    ["do", `do ${re}.test(s); while (x);\n`],
    ["else", `if (x) f(); else ${re}.test(s);\n`],
    ["=>", `const f = () => ${re}.test(s);\n`],
    ["a spread", `const h = [...${re}.source];\n`],
    ["a division", `const h = 1 / ${re}.lastIndex;\n`],
    ["{", `if (x) {${re}.test(s); }\n`],
  ])("a regex after %s joins", (_, lead) => {
    expect(scan(lead + hidden)).toEqual([M, G]);
  });

  it.each([
    ["]", "a[0]"],
    ["a template", `f${bt}a${bt}`],
    ["a regex", "/a/g"],
  ])("a division after %s joins", (_, operand) => {
    const lead = `const h = ${operand} / 2 + "/${bt}";\n`;
    expect(scan(lead + hidden)).toEqual([M, G]);
  });

  it.each([
    ["a regex after await", `const h = await ${re}.exec(s);\n`],
    [
      "a division that goes on after a line the reader kept as code",
      `const h = (a) / b / c\n  / 2 + "/${bt}";\n`,
    ],
    [
      "a dist path in single quotes after a slash with no proof",
      `const h = (a) / 2 / f('../../../dist/core/model/m.js?v=1');\n`,
    ],
  ])("%s fails closed", (_, lead) => {
    expect(scan(lead + hidden)).toContain("cannot read comments and strings");
  });

  it("yield can name a variable in a .cts file too, so a division there fails closed", () => {
    const y = "test/core/model/y.cts";
    const files: Record<string, string> = {
      [G]: 'import "./y.cts";\n',
      [y]: `const h = [...yield / 2]; const s = "/${bt}";\n`,
    };
    const c = closure(G, {
      has: (p: string) => p in files,
      read: (p: string) => files[p] ?? "",
    });
    expect(c).toContain("string after a regex literal at line 1");
  });
});
