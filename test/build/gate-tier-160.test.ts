// CAP-160 (ADR-0035 §2.4): the T1 selector fails closed, or joins the closure, on the
// forms the Architect (H1 to H3), QE (G-b to G-f, S21, S22) and the CAP-154 code review
// (L-1, L-2) found. Synthetic sources run through closure() and select(); the git-level
// forms run main() in temporary repositories, which are removed. The real tree is only
// read. No case runs a heavy file or a child vitest.
import { execFileSync } from "node:child_process";
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { closure, GATED, main, select } from "../../scripts/gate-tier.mjs";

const root = fileURLToPath(new URL("../../", import.meta.url));
const CASE_TIMEOUT_MS = 60_000;

const P4B2 = "test/core/model/parse-work-calibration-p4b-2.test.ts";
const PINNED = [...GATED].sort();
const OTHERS = PINNED.filter((g) => g !== P4B2);
const YAML = "src/core/model/yaml.ts";
const YAML_JS = "src/core/model/yaml.js";
const M = "src/core/model/m.ts";
const M_JS = "src/core/model/m.js";
const M_CJS = "src/core/model/m.cjs";
const M_SPEC = "../../../src/core/model/m.js";

type Tree = { has(p: string): boolean; read(p: string): string };
type Closure = string[] | string;

function treeOf(files: Readonly<Record<string, string>>): Tree {
  return {
    has: (p) => Object.hasOwn(files, p),
    read: (p) => files[p] ?? "",
  };
}

const realTree: Tree = {
  has: (p) => existsSync(join(root, p)),
  read: (p) => readFileSync(join(root, p), "utf8"),
};
const realClosures: Record<string, Closure> = Object.fromEntries(
  GATED.map((g) => [g, closure(g, realTree)]),
);

/** The closure of P4B2 over a synthetic tree that holds `source` and m.ts. */
const scan = (source: string, more: Record<string, string> = {}) =>
  closure(P4B2, treeOf({ [P4B2]: source, [M]: "", [YAML]: "", ...more }));

/** P4B2's closure holds `target`, and a diff that edits only `target` runs P4B2. */
function expectJoins(c: Closure, target: string, label: string): void {
  expect(Array.isArray(c), `${label}: ${String(c)}`).toBe(true);
  expect(c, label).toContain(target);
  const out = select([target], { ...realClosures, [P4B2]: c });
  expect(out.run, label).toEqual([P4B2]);
  expect(out.exclude, label).toEqual(OTHERS);
  expect(out.reasons[P4B2], label).toEqual([target]);
}

/** P4B2 fails closed with `reason` and runs on any diff. */
function expectFailsClosed(c: Closure, reason: string, label: string): void {
  expect(typeof c, label).toBe("string");
  expect(c, label).toContain(reason);
  const out = select([], { ...realClosures, [P4B2]: c });
  expect(out.run, label).toEqual([P4B2]);
  expect(out.exclude, label).toEqual(OTHERS);
  expect(out.reasons[P4B2], label).toBe(c);
}

// Recorded from the real gated files (as in gate-tier.test.ts c12).
const DIST_FN =
  'const DIST = (rel: string) =>\n  pathToFileURL(path.resolve(import.meta.dirname, "../../../dist", rel)).href;\n';
const DIST_CONST =
  'const DIST = pathToFileURL(\n  path.resolve(import.meta.dirname, "../../../dist/core/model/yaml.js"),\n);\n';

describe("criterion 1: each named form runs the gated file (ADR-0035 §2.4)", () => {
  it("H1 a DIST( call with a non-literal argument outside import( fails closed", () => {
    expectFailsClosed(
      scan(`${DIST_FN}const r = spawnSync(process.execPath, [DIST(name)]);\n`),
      "DIST( with a non-literal argument at line 3",
      "H1",
    );
  });

  it("H2 a second const of the name, or an initializer with another literal, fails closed", () => {
    expectFailsClosed(
      scan(
        `${DIST_CONST}const C = \`\nconst DIST = "../../../dist/core/model/m.js";\nconst { a } = await import(\${JSON.stringify(DIST)});\n\`;\n`,
      ),
      "unrecognised import( form",
      "H2a",
    );
    expectFailsClosed(
      scan(
        'const DIST = "../../../dist/core/model/yaml.js".replace("yaml", "m");\nconst C = `await import(${JSON.stringify(DIST)})`;\n',
      ),
      "unrecognised import( form",
      "H2b",
    );
  });

  it("H3 a quoted dist/…js path with more text in its string fails closed", () => {
    for (const source of [
      'const u = "../../../dist/core/model/m.js?v=1";\n',
      'const c = "node dist/cli/index.js --x";\n',
    ])
      expectFailsClosed(
        scan(source),
        "a dist path with more text in its string at line 1",
        source,
      );
  });

  it("G-c the compact static form and the spaced import ( with a literal join the closure", () => {
    for (const source of [
      `import{z}from"${M_SPEC}";\n`,
      `export*from"${M_SPEC}";\n`,
      `const m = await import ("${M_SPEC}");\n`,
    ])
      expectJoins(scan(source), M, source);
  });

  it("G-c a spaced import ( with a non-literal argument in code fails closed", () => {
    expectFailsClosed(
      scan("const m = await import (name);\n"),
      "spaced import ( with a non-literal argument at line 1",
      "spaced",
    );
  });

  it("G-d require and createRequire(…)( with a literal join; any other form fails closed", () => {
    const spec = "../../../src/core/model/m.cjs";
    for (const source of [
      `const m = require("${spec}");\n`,
      `import { createRequire } from "node:module";\nconst m = createRequire(import.meta.url)("${spec}");\n`,
    ])
      expectJoins(scan(source, { [M_CJS]: "" }), M_CJS, source);
    expectFailsClosed(
      scan("const m = require(name);\n"),
      "require( with a non-literal argument at line 1",
      "require(name)",
    );
    expectFailsClosed(
      scan(
        'import { createRequire } from "node:module";\nconst req = createRequire(import.meta.url);\n',
      ),
      "createRequire in an unrecognised form at line 2",
      "createRequire",
    );
  });
});

describe("criterion 12: a comment cannot hide an import (L-1)", () => {
  it("a ; in a comment inside an import's braces does not hide it", () => {
    expectJoins(
      scan(`import {\n  a, // first; then b\n  b,\n} from "${M_SPEC}";\n`),
      M,
      "L-1 form 1",
    );
  });

  it("an unclosed quote in a comment above an import does not hide it", () => {
    expectJoins(
      scan(`// we import rows from 'x\nimport { a } from "${M_SPEC}";\n`),
      M,
      "L-1 form 2",
    );
  });

  it("a ; inside a quoted import name is read to its from, so the import joins", () => {
    expectJoins(
      scan(`import { "a;b" as c } from "${M_SPEC}";\n`),
      M,
      "quoted name",
    );
  });

  it("an import or export the reader cannot finish fails closed and names the line", () => {
    expectFailsClosed(
      scan("const a = 1;\nimport fs = foo.bar;\n"),
      "an import this reader cannot finish at line 2",
      "import alias",
    );
    expectFailsClosed(
      scan("export = foo;\n"),
      "an export this reader cannot finish at line 1",
      "export =",
    );
  });

  it("a string, template, ${, block comment or regex literal left open fails closed", () => {
    const open: [string, string][] = [
      ['const a = 1;\nconst s = "abc\n";\n', "string at line 2"],
      ["const t = `abc\n", "template at line 1"],
      ["const t = `a${b\n", "${ at line 1"],
      ["const t = `a${b}", "template at line 1"],
      ["const a = 1;\n/* never closed\n", "block comment at line 2"],
      ["const r = /abc\n", "regex literal at line 1"],
    ];
    for (const [source, where] of open)
      expectFailsClosed(
        scan(source),
        `cannot read comments and strings: ${where}`,
        source,
      );
  });

  it("negative controls stay clean: strings, regex literals, templates and prose", () => {
    const clean = [
      'const u = "http://x";\n',
      'const r = /["\']/;\nconst s = x.replace(/\'/g, "");\n',
      'const t = `a${"}"}b`;\n',
      "const n = a / b / c;\n",
      "// positions import (CAP-017)\n",
      'const o = { kind: "import", file: "x" };\n',
      "const e = { import: { message: 1 }, export: 2 };\n",
      '// see "../../dist/x.js?y"\n',
      "export type { A };\nexport { b as c };\nexport const d = 1;\n",
      "const url = import.meta.url;\n",
    ];
    for (const source of clean) expect(scan(source), source).toEqual([P4B2]);
    expect(
      scan(
        `${DIST_FN}const C = \`\nconst { parseWork } = await import(\${JSON.stringify(DIST("core/model/yaml.js"))});\n\`;\n`,
      ),
    ).toEqual([YAML, P4B2].sort());
    expect(
      scan(
        `${DIST_CONST}const C = \`\nconst { parseBook } = await import(\${JSON.stringify(DIST)});\n\`;\n`,
      ),
    ).toEqual([YAML, P4B2].sort());
  });
});

describe("criterion 13: a committed .js beside a closure .ts (L-2), synthetic", () => {
  it("a tracked m.js beside closure member m.ts joins the closure", () => {
    expectJoins(
      scan(`import { a } from "${M_SPEC}";\n`, { [M_JS]: "" }),
      M_JS,
      "L-2",
    );
  });
});

describe("criterion 4: no selection change on today's tree", () => {
  it("each real closure is a list, stable, and holds no symlink, sibling .js or reason", () => {
    for (const g of GATED) {
      const c = realClosures[g];
      expect(Array.isArray(c), `${g}: ${String(c)}`).toBe(true);
      expect(closure(g, realTree), g).toEqual(c);
      expect(
        (c as string[]).filter((p) => p.endsWith(".js")),
        g,
      ).toEqual([]);
    }
    const docs = select(["docs/x.md"], realClosures);
    expect(docs.run).toEqual([]);
    expect(docs.exclude).toEqual(PINNED);
  });
});

describe("criteria 2, 3 and 13 in a temporary git repository", () => {
  const env = {
    ...Object.fromEntries(
      Object.entries(process.env).filter(([key]) => !key.startsWith("GIT_")),
    ),
    GIT_CONFIG_GLOBAL: "/dev/null",
    GIT_CONFIG_NOSYSTEM: "1",
  };
  const git = (dir: string, ...args: string[]) =>
    execFileSync(
      "git",
      ["-c", "user.name=t", "-c", "user.email=t@example.invalid", ...args],
      { cwd: dir, env, encoding: "utf8", timeout: 10_000 },
    );
  const write = (dir: string, p: string, text: string) => {
    mkdirSync(join(dir, dirname(p)), { recursive: true });
    writeFileSync(join(dir, p), text);
  };

  /** A repo whose main holds the 5 gated files (closure: yaml.ts) and docs/a.md. */
  function withRepo(
    body: (dir: string) => void,
    setup: (dir: string) => void = (dir) => write(dir, YAML, ""),
  ): void {
    const dir = mkdtempSync(join(tmpdir(), "capdesk-gate-tier-160-"));
    try {
      git(dir, "init", "-q", "-b", "main");
      for (const g of GATED)
        write(dir, g, 'import "../../../src/core/model/yaml.js";\n');
      setup(dir);
      write(dir, "docs/a.md", "a\n");
      git(dir, "add", "-A");
      git(dir, "commit", "-q", "-m", "base");
      git(dir, "checkout", "-q", "-b", "ticket");
      body(dir);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  }
  /** main on the repo; every gated file must run, and each reason is `reason`. */
  const decide = (dir: string) => {
    const r = main(["--base", "main"], dir);
    expect(r.code).toBe(0);
    expect(r.stderr).toBe("");
    return JSON.parse(r.stdout) as {
      run: string[];
      exclude: string[];
      reasons: Record<string, string[] | string>;
    };
  };
  const expectAllRun = (dir: string, reason: string) => {
    const out = decide(dir);
    expect(out.run).toEqual(PINNED);
    expect(out.exclude).toEqual([]);
    for (const g of PINNED) expect(out.reasons[g], g).toBe(reason);
    return out;
  };
  const docsCommit = (dir: string) => {
    write(dir, "docs/a.md", "b\n");
    git(dir, "commit", "-q", "-am", "docs");
  };

  it(
    "G-b a symlinked closure member whose target is edited runs the gated files",
    { timeout: CASE_TIMEOUT_MS },
    () => {
      withRepo(
        (dir) => {
          write(dir, "src/core/model/real.ts", "export const x = 2;\n");
          git(dir, "commit", "-q", "-am", "edit the target");
          expectAllRun(dir, `${YAML}: closure member is a symlink at HEAD`);
        },
        (dir) => {
          write(dir, "src/core/model/real.ts", "export const x = 1;\n");
          symlinkSync("real.ts", join(dir, YAML));
        },
      );
    },
  );

  it(
    "S21 an assume-unchanged or skip-worktree tracked file runs all 5 and names it",
    { timeout: CASE_TIMEOUT_MS },
    () => {
      for (const [flag, name] of [
        ["--assume-unchanged", "assume-unchanged"],
        ["--skip-worktree", "skip-worktree"],
      ] as const) {
        withRepo((dir) => {
          docsCommit(dir);
          git(dir, "update-index", flag, YAML);
          expect(
            git(dir, "status", "--porcelain", "--untracked-files=no"),
          ).toBe("");
          expectAllRun(dir, `tracked file is marked ${name}: ${YAML}`);
        });
      }
    },
  );

  it(
    "S22 an untracked or ignored .js beside a closure .ts runs all 5 and names it",
    { timeout: CASE_TIMEOUT_MS },
    () => {
      const reason = `untracked or ignored .js beside a closure .ts: ${YAML_JS}`;
      withRepo((dir) => {
        docsCommit(dir);
        write(dir, YAML_JS, "export const x = 1;\n");
        expectAllRun(dir, reason);
      });
      withRepo((dir) => {
        write(dir, ".gitignore", "*.js\n");
        git(dir, "add", ".gitignore");
        git(dir, "commit", "-q", "-m", "ignore js");
        write(dir, YAML_JS, "export const x = 1;\n");
        expect(git(dir, "status", "--porcelain")).toBe("");
        expectAllRun(dir, reason);
      });
    },
  );

  it(
    "G-f git missing from PATH says git could not be run, exit 0, all 5 run",
    { timeout: CASE_TIMEOUT_MS },
    () => {
      withRepo((dir) => {
        docsCommit(dir);
        const saved = process.env["PATH"];
        process.env["PATH"] = join(dir, "no-such-bin");
        let out;
        try {
          out = decide(dir);
        } finally {
          process.env["PATH"] = saved;
        }
        expect(out.run).toEqual(PINNED);
        expect(out.exclude).toEqual([]);
        for (const g of PINNED) {
          expect(out.reasons[g], g).toMatch(/^git could not be run: /);
          expect(out.reasons[g], g).not.toContain("base does not resolve");
        }
      });
    },
  );

  it(
    "L-2 a ticket that adds, or edits, a tracked .js beside a closure .ts runs the gated files",
    { timeout: CASE_TIMEOUT_MS },
    () => {
      withRepo((dir) => {
        write(dir, YAML_JS, "export const x = 1;\n");
        git(dir, "add", YAML_JS);
        git(dir, "commit", "-q", "-m", "add yaml.js");
        const out = decide(dir);
        expect(out.run).toEqual(PINNED);
        expect(out.exclude).toEqual([]);
        for (const g of PINNED) expect(out.reasons[g], g).toEqual([YAML_JS]);
      });
      withRepo(
        (dir) => {
          write(dir, YAML_JS, "export const x = 2;\n");
          git(dir, "commit", "-q", "-am", "edit yaml.js");
          const out = decide(dir);
          expect(out.run).toEqual(PINNED);
          expect(out.exclude).toEqual([]);
          for (const g of PINNED) expect(out.reasons[g], g).toEqual([YAML_JS]);
        },
        (dir) => {
          write(dir, YAML, "");
          write(dir, YAML_JS, "export const x = 1;\n");
        },
      );
    },
  );
});

// ---- CAP-160 code review b42376a0, findings 1 and 2. Appended.

describe("review fixes: H3 in a template chunk, and a comment after a division", () => {
  it("H3 a template chunk with a dist/…js path that ends at ${ fails closed", () => {
    expectFailsClosed(
      scan("const u = `${root}/dist/core/model/m.js${q}`;\n"),
      "a dist path with more text in its string at line 1",
      "chunk ends at ${",
    );
    expectJoins(
      scan("const u = `${root}/dist/core/model/m.js`;\n"),
      M,
      "chunk ends at its backtick",
    );
  });

  it("a block comment that opens on the same line after a division fails closed", () => {
    const hidden = `import {\n  a, // first; then b\n  b,\n} from "${M_SPEC}";\n/** doc */\n`;
    expectFailsClosed(
      scan(`if (x) /\\/*/.test(s);\n${hidden}`),
      "cannot read comments and strings: block comment after a division at line 1",
      "after )",
    );
    expectFailsClosed(
      scan(`if (x) {}\n/\\/*/.test(s);\n${hidden}`),
      "cannot read comments and strings: block comment after a division at line 2",
      "after }",
    );
    expect(scan("const h = a / b;\n/* note */\nconst c = 1;\n")).toEqual([
      P4B2,
    ]);
  });
});

// ---- CAP-160 QE b09de099, classes A and B: a misread `/` or a line end other than LF
// must not hide an import. Appended.

describe("QE fixes: a misread slash or another line end cannot hide an import", () => {
  const hidden = `import {\n  a, // first; then b\n} from "${M_SPEC}";\n`;
  const cannot = "cannot read comments and strings: ";
  const tail = `import{z}from"${M_SPEC}"; // "\n`;

  it("A1 a regex after ) read as a division, whose backtick would open a template, fails closed", () => {
    expectFailsClosed(
      scan(
        `if (globalThis.x) /\`/.test("a");\n${hidden}const t = "\`"; // "\n`,
      ),
      `${cannot}template after a division at line 1`,
      "A1",
    );
  });

  it("A2 and B1 a division after n!, x++ or o.in is read as one, so the import joins", () => {
    expectJoins(
      scan(
        `const n: number | undefined = 4; const h = n! / 2; const s = "/\`";\n${hidden}const t = "\`"; // "\n`,
      ),
      M,
      "A2",
    );
    for (const lead of ["n! / 2;", "x++ / 2;", "o.in / 2;", "6 / 3 / 2;"])
      expectJoins(scan(`const h = ${lead} ${tail}`), M, lead);
  });

  it("A3 and B3 a lone CR, U+2028 or U+2029 fails closed", () => {
    for (const end of ["\r", "\u2028", "\u2029"]) {
      for (const source of [
        `// note${end}${hidden}`,
        `// note${end}import{z}from"${M_SPEC}";\n`,
      ])
        expectFailsClosed(
          scan(source),
          `${cannot}a line end other than LF at line 1`,
          JSON.stringify(source),
        );
    }
  });

  it("B1, B2 and B4 a same-line import after an unsure slash fails closed", () => {
    const forms: [string, string][] = [
      [
        `const of = 4; const h = of / 2; ${tail}`,
        "string after a regex literal at line 1",
      ],
      [
        `if (globalThis.x) /"/.test("a"); ${tail}`,
        "string after a division at line 1",
      ],
      [
        `if (x) {}\n/"/.test("a"); ${tail}`,
        "string after a division at line 2",
      ],
      [
        `if (x) /[//]/.test(s); ${tail}`,
        "line comment after a division at line 1",
      ],
    ];
    forms.push([
      `const n = a / b; /* note */ ${tail}`,
      "block comment after a division at line 1",
    ]);
    for (const [source, where] of forms)
      expectFailsClosed(scan(source), cannot + where, source);
  });

  it("controls stay clean: CRLF, divisions, and a string after a sure regex or division", () => {
    for (const source of [
      "const a = 1;\r\nconst b = 2;\r\n",
      "const h = x++ / 2;\nconst k = n! / 2;\nconst p = o.in / 2;\n",
      'const s = t.replace(/x/g, "");\n',
      'const w = `${(a + b) / 2}`;\nconst q = 6 / 3 + "x";\n',
      "const h = (a) / b;\n// note\nconst u = `x`;\n",
    ])
      expect(scan(source), JSON.stringify(source)).toEqual([P4B2]);
  });
});

// ---- CAP-160 QE 0536a9c1: four keyword forms. Appended.

describe("QE re-check: a regex after default, extends or a spread yield, and a non-null after a string", () => {
  const hidden = `import {\n  a, // first; then b\n} from "${M_SPEC}";\n`;
  it("each of the four is read as its JS form, so the import joins", () => {
    for (const lead of [
      "export default /`/;\n",
      "class Q extends /`/.constructor {}\n",
      "function* g() { return [...yield /`/]; }\n",
      'const h = "a"! / 2; const s = "/`";\n',
    ])
      expectJoins(scan(`${lead}${hidden}const t = "\`"; // "\n`), M, lead);
  });
});

// ---- CAP-160 note 6d2ffaf8: a `/` is read only where the code before it proves what it
// is; any other `/` that could change how later text is read fails closed. Appended.

describe("a slash the reader cannot prove never hides an import on a later line", () => {
  const hidden = `import {\n  a, // first; then b\n} from "${M_SPEC}";\n// a \` b\n`;
  const template =
    "cannot read comments and strings: template after a division";
  const string = "cannot read comments and strings: string after a division";
  const division = '/ 2; const s = "/`";\n';

  it.each([
    ["let x", "let x\n/`/.test(s);\n", `${template} at line 2`],
    ["type A = B", "type A = B\n/`/.test(s);\n", `${template} at line 2`],
    ["string[]", "let x: string[]\n/`/.test(s);\n", `${template} at line 2`],
    ["import", 'import "node:fs"\n/`/.test(s);\n', `${template} at line 2`],
    [
      "x as Foo<number>",
      `const h = x as Foo<number> ${division}`,
      `${string} at line 1`,
    ],
    ["({a:1}!", 'const h = ({a:1}! / 2) + "/`";\n', `${string} at line 1`],
    ["x as void", `const h = x as void ${division}`, "string after a regex"],
    ["x as yield", `const h = x as yield ${division}`, "string after a regex"],
    [
      "typeof default",
      `const h = x as typeof default ${division}`,
      "string after a regex",
    ],
    ["a line end in a comment", "let x /*\n*/ /`/.test(s);\n", template],
    ["if (x) !", "if (x) !/`/.test(s);\n", `${template} at line 1`],
    ["an odd quote", 'if (x) /"/.test("a");\n', ": string at line 1"],
    ["a brace in ${", "const t = `${x > /}/.y}`;\n", "brace after a division"],
  ])("%s fails closed", (label, lead, reason) => {
    expectFailsClosed(scan(lead + hidden), reason, label);
  });

  it.each([
    ["++ before a regex", "++/`/.lastIndex;\n"],
    ["1.", `const h = 1. ${division}`],
    ["this.#in", `class C { #in = 1; m() { return this.#in ${division}}}\n`],
    ["o . in", `const h = o . in ${division}`],
    ["1.1.in", `const h = 1.1.in ${division}`],
    ["a name outside ASCII", `const h = \u00e9 ${division}`],
    ["an escape in a name", `const h = \\u{61}in ${division}`],
  ])("%s is read as its JS form, so the import joins", (label, lead) => {
    expectJoins(scan(lead + hidden), M, label);
  });

  it("yield can name a variable in a .cjs file, so a division there fails closed", () => {
    const lead = `const h = [...yield / 2]; const s = "/\`";\n`;
    const c = scan('import "./y.cjs";\n', {
      "test/core/model/y.cjs": `${lead}const m = require("./m.cjs");\n// a \` b\n`,
      "test/core/model/m.cjs": "",
    });
    expectFailsClosed(c, "string after a regex literal at line 1", "yield");
  });

  it("a slash with no proof stays clean when its line holds nothing it could hide", () => {
    for (const source of [
      "const h = (a + b) / 2 + (c + d) / 3;\nconst s = `x`;\n",
      'const h = (a + b) / 2 + "x";\n',
      "let x\n/a[b]/.test(s);\nconst u = 'y';\n",
      "const h = a\n  / b;\n// note\n",
    ])
      expect(scan(source), source).toEqual([P4B2]);
    expectJoins(scan(`if (x) /{=/\n${hidden}`), M, "regex ends the line");
  });
});

// ---- CAP-160 QE ddc9ff41: the last dot of a spread is not a member access. Appended.

describe("a spread before an import form does not hide it", () => {
  it("...createRequire(…)(…) joins", () => {
    expectJoins(
      scan(
        'const o = { ...createRequire(import.meta.url)("../../../src/core/model/m.cjs") };\n',
        { [M_CJS]: "" },
      ),
      M_CJS,
      "createRequire",
    );
  });

  it("...require(…) in a .cjs file joins", () => {
    const target = "test/core/model/m.cjs";
    const c = scan('import "./y.cjs";\n', {
      "test/core/model/y.cjs": 'const o = { ...require("./m.cjs") };\n',
      [target]: "",
    });
    expectJoins(c, target, "require");
  });

  it("...import(…) joins", () => {
    expectJoins(scan(`f(...import("${M_SPEC}"));\n`), M, "import(");
  });

  it("...import (…) with a space joins", () => {
    expectJoins(scan(`f(...import ("${M_SPEC}"));\n`), M, "import (");
  });

  it("...DIST(…) with a non-literal argument fails closed", () => {
    expectFailsClosed(
      scan(`${DIST_FN}const r = [...DIST(name)];\n`),
      "DIST( with a non-literal argument at line 3",
      "DIST(",
    );
  });
});
