// ADR-0002 rule 2 (gf-arch15, CAP-056): the lint tiers are drawn by folder and file
// extension, so the tracked files under src/ must keep that layout, use a TypeScript
// extension, and src/core must import only src/core, node:*, yaml and zod.
// CAP-073 (gf-arch40) adds lower-case folder names and data-only imports through relative paths.
import { execFileSync } from "node:child_process";
import {
  existsSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  mkdirSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import path from "node:path/posix";
import { fileURLToPath } from "node:url";
import ts from "typescript";
import { describe, expect, it, vi } from "vitest";

const root = fileURLToPath(new URL("../../", import.meta.url));

// ADR-0002 rule 2, gf-arch26 (and gf-arch27 for node:fs/promises): a node: specifier in a
// src/core file must be on its tier's list, matched as the whole specifier. dataOnlyTier
// mirrors the eslint.config.js globs src/core/{context,artifacts}/** and src/core/model/**.
const coreBuiltins = [
  "node:fs",
  "node:fs/promises",
  "node:path",
  "node:child_process",
  "node:crypto",
  "node:process",
  "node:util/types",
];
const dataOnlyBuiltins = ["node:crypto", "node:util/types"];
const dataOnlyTier = /^src\/core\/(?:model|context|artifacts)\//;

// gf-arch40 (CAP-063 QE gap 3): a data-only file imports only data-only files and the
// ADR-0007 contract modules; a contract module imports only the other one.
const contractFiles = ["src/core/codes.ts", "src/core/result.ts"];
const contractTargets = ["src/core/codes.js", "src/core/result.js"];
function relativeOk(file: string, target: string): boolean {
  if (dataOnlyTier.test(file)) {
    return dataOnlyTier.test(target) || contractTargets.includes(target);
  }
  const own = contractFiles.indexOf(file);
  if (own !== -1) return target === contractTargets[1 - own];
  return /^src\/core(?:\/|$)/.test(target);
}

// CAP-063 QE gap 1 (ADR-0002 rule 2, gf-arch15 and gf-arch30): ts.preProcessFile is a token
// scan, not a parser. It skips `export * as ns from "<spec>"`, and a regex literal holding
// a quote or a backtick makes it read a string, so every import after it is hidden. The
// specifiers are therefore also read from the syntax tree. The scan's result is kept
// as it is; the tree adds only the literals the scan missed, keyed by the position of the
// opening quote (the scan's pos), so two imports of one specifier still give two lines.
function moduleSpecifiers(file: string, text: string): string[] {
  const found = ts.preProcessFile(text, true, true).importedFiles;
  const seen = new Set(found.map(({ pos }) => pos));
  const names = found.map(({ fileName }) => fileName);
  const tree = ts.createSourceFile(file, text, ts.ScriptTarget.Latest);
  const visit = (node: ts.Node): void => {
    let literal: ts.Node | undefined;
    if (ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) {
      literal = node.moduleSpecifier;
    } else if (ts.isExternalModuleReference(node)) {
      literal = node.expression;
    } else if (
      ts.isImportTypeNode(node) &&
      ts.isLiteralTypeNode(node.argument)
    ) {
      literal = node.argument.literal;
    } else if (
      ts.isCallExpression(node) &&
      (node.expression.kind === ts.SyntaxKind.ImportKeyword ||
        (ts.isIdentifier(node.expression) &&
          node.expression.text === "require"))
    ) {
      literal = node.arguments[0];
    }
    if (
      literal !== undefined &&
      ts.isStringLiteralLike(literal) &&
      !seen.has(literal.getStart(tree))
    ) {
      seen.add(literal.getStart(tree));
      names.push(literal.text);
    }
    ts.forEachChild(node, visit);
  };
  visit(tree);
  return names;
}

function checkSrc(
  files: readonly string[],
  read: (file: string) => string,
): string[] {
  const failures: string[] = [];
  for (const file of files) {
    // gf-arch40, gap 2: every folder segment is lower-case ASCII; "or" keeps one line per file.
    if (
      file
        .split("/")
        .slice(0, -1)
        .some((s) => !/^[a-z0-9._-]+$/.test(s)) ||
      (file !== "src/index.ts" &&
        !file.startsWith("src/cli/") &&
        !file.startsWith("src/core/"))
    ) {
      failures.push(`${file}: layout rule`);
    }
    if (!/\.(?:ts|mts|cts)$/.test(file)) {
      failures.push(`${file}: file-type rule`);
    }
    if (!file.startsWith("src/core/")) continue;
    for (const fileName of moduleSpecifiers(file, read(file))) {
      // CAP-052 B1: a backslash fails wherever it would resolve (tsc reads it as a
      // separator). B2: each yaml/zod subpath segment is non-empty, not . or ..
      // (ADR-0002 rule 2, gf-arch23).
      // B3: % is refused, never decoded (ADR-0002 rule 2, gf-arch26).
      // gf-arch30 (CAP-052 QE N1): the whole specifier is ASCII letters, digits, . _ - and
      // /, plus one leading node:. Anything else is refused, never decoded; backslash (B1)
      // and % (B3) are named cases of it. It is the first branch, so a specifier it refuses
      // gets no second line from the tier list.
      // gf-arch26: a node: specifier must be on its tier's list.
      const ok = !/^(?:node:)?[A-Za-z0-9._/-]+$/.test(fileName)
        ? false
        : fileName.startsWith(".")
          ? relativeOk(
              file,
              path.normalize(path.join(path.dirname(file), fileName)),
            )
          : fileName.startsWith("node:")
            ? (dataOnlyTier.test(file) || contractFiles.includes(file)
                ? dataOnlyBuiltins
                : coreBuiltins
              ).includes(fileName)
            : /^(?:yaml|zod)(?:\/(?!\.\.?(?:\/|$))[^/]+)*$/.test(fileName);
      if (!ok) failures.push(`${file}: import-boundary rule: ${fileName}`);
    }
  }
  return failures;
}

// GIT_* is stripped so a hook-set GIT_DIR or GIT_INDEX_FILE can neither redirect the
// read nor let the temp-repo case touch the real repository's index.
function gitEnv(): NodeJS.ProcessEnv {
  return Object.fromEntries(
    Object.entries(process.env).filter(([key]) => !key.startsWith("GIT_")),
  );
}

function trackedSrc(cwd: string): string[] {
  const out = execFileSync("git", ["ls-files", "-z", "--", "src"], {
    cwd,
    env: gitEnv(),
    encoding: "utf8",
  });
  return out.split("\0").filter((name) => name !== "");
}

const none = () => "";
const reading = (text: string) => () => text;

describe("src layout, file types and src/core import boundary", () => {
  it.each([
    "src/core/model/x",
    "src/core/model/x.JS",
    "src/core/model/x.jsx",
    "src/core/model/x.es6",
    "src/cli/x.js",
  ])("rejects %s by file type", (file) => {
    const found = checkSrc([file], none);
    expect(found.some((m) => m.includes(file) && m.includes("file-type"))).toBe(
      true,
    );
    expect(found.filter((m) => m.includes("layout"))).toEqual([]);
  });

  it.each(["src/Core/x.ts", "src/util/x.ts", "src/x.ts"])(
    "rejects %s by layout",
    (file) => {
      const found = checkSrc([file], none);
      expect(found).toHaveLength(1);
      expect(found[0]).toContain(file);
      expect(found[0]).toContain("layout");
    },
  );

  it.each([
    'import a from "../../cli/main.js";',
    'import "../../index.js";',
    'import { readFile } from "fs";',
    'import t from "util/types";',
    'export * from "../../cli/x.js";',
    'import type { Profile } from "../../cli/commands.js";',
  ])("rejects %s in src/core", (text) => {
    const found = checkSrc(["src/core/model/x.ts"], reading(text));
    expect(found).toHaveLength(1);
    expect(found[0]).toContain("src/core/model/x.ts");
    expect(found[0]).toContain("import-boundary");
  });

  it("accepts the allowed imports and TypeScript file types", () => {
    const text = [
      'import { readFile } from "node:fs/promises";',
      'import { parse } from "yaml";',
      'import { z } from "zod";',
      'import { z as v4 } from "zod/v4";',
      'import { order } from "../model/order.js";',
    ].join("\n");
    const files = [
      "src/core/book/x.ts",
      "src/core/model/x.d.ts",
      "src/core/model/x.mts",
      "src/core/model/x.cts",
    ];
    const read = (file: string) =>
      file === "src/core/book/x.ts" ? text : "export {};";
    expect(checkSrc(files, read)).toEqual([]);
  });

  it("does not apply the import boundary outside src/core", () => {
    const text = 'import { r } from "../core/result.js";\nimport fs from "fs";';
    expect(checkSrc(["src/cli/x.ts"], reading(text))).toEqual([]);
  });

  it("passes on the tracked files of this repository", () => {
    const files = trackedSrc(root);
    expect(files).toContain("src/index.ts");
    expect(checkSrc(files, (f) => readFileSync(join(root, f), "utf8"))).toEqual(
      [],
    );
  });

  it("ignores untracked files such as .DS_Store", () => {
    const dir = mkdtempSync(join(tmpdir(), "src-layout-"));
    try {
      const env = gitEnv();
      execFileSync("git", ["init", "-q"], { cwd: dir, env });
      mkdirSync(join(dir, "src/core"), { recursive: true });
      writeFileSync(join(dir, "src/core/a.ts"), "export {};");
      writeFileSync(join(dir, "src/core/.DS_Store"), "");
      execFileSync("git", ["add", "src/core/a.ts"], { cwd: dir, env });
      expect(trackedSrc(dir)).toEqual(["src/core/a.ts"]);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});

// QE (CAP-056, cap-056-qe): edge cases the Tech Lead plan names but the cases above
// do not pin. Each one fails against a checker mutant that the cases above let pass.
describe("src layout checker edge cases (QE)", () => {
  it.each([
    ["src/core/model/x.TS", "file-type"],
    ["src/core/model/x.Ts", "file-type"],
    ["src/core/model/x.tsx", "file-type"],
    ["src/core/model/x.ts.js", "file-type"],
    ["src/index.mts", "layout"],
    ["src/index.ts.ts", "layout"],
  ])("rejects %s by the %s rule", (file, rule) => {
    const found = checkSrc([file], none);
    expect(found).toEqual([`${file}: ${rule} rule`]);
  });

  it.each([
    'import a from "../../core-evil/y.js";',
    'import a from "../../coreX/y.js";',
    'import a from "../../../../src/core/y.js";',
    'import a from "zodx";',
    'import a from "yamlx";',
    'import a from "node:";',
    'const m = await import("../../cli/x.js");',
    'const m = await import("fs");',
    'const m = require("fs");',
    'import m = require("fs");',
    'export { a } from "../../cli/x.js";',
    'export type { A } from "../../cli/x.js";',
    'type T = typeof import("../../cli/x.js");',
  ])("rejects %s in src/core", (text) => {
    const found = checkSrc(["src/core/model/x.ts"], reading(text));
    expect(found).toHaveLength(1);
    expect(found[0]).toMatch(
      /^src\/core\/model\/x\.ts: import-boundary rule: /,
    );
  });

  it("accepts relative paths that leave src/core and come back", () => {
    const text = [
      'import a from "../../core/model/y.js";',
      'import b from "../../cli/../core/y.js";',
      'import c from "..";',
    ].join("\n");
    // CAP-073 criterion 6 (gf-arch40): the importer is tier (a), so the path shape is still tested.
    expect(checkSrc(["src/core/positions/x.ts"], reading(text))).toEqual([]);
  });

  it("strips GIT_* so a hook-set GIT_DIR and GIT_INDEX_FILE cannot reach another index", () => {
    const victim = mkdtempSync(join(tmpdir(), "src-layout-victim-"));
    const dir = mkdtempSync(join(tmpdir(), "src-layout-"));
    try {
      execFileSync("git", ["init", "-q"], { cwd: victim, env: gitEnv() });
      const victimIndex = join(victim, ".git", "index");
      vi.stubEnv("GIT_DIR", join(victim, ".git"));
      vi.stubEnv("GIT_INDEX_FILE", victimIndex);
      const env = gitEnv();
      execFileSync("git", ["init", "-q"], { cwd: dir, env });
      mkdirSync(join(dir, "src/core"), { recursive: true });
      writeFileSync(join(dir, "src/core/a.ts"), "export {};");
      execFileSync("git", ["add", "src/core/a.ts"], { cwd: dir, env });
      expect(trackedSrc(dir)).toEqual(["src/core/a.ts"]);
      expect(existsSync(victimIndex)).toBe(false);
    } finally {
      vi.unstubAllEnvs();
      rmSync(dir, { recursive: true, force: true });
      rmSync(victim, { recursive: true, force: true });
    }
  });
});

// CAP-052 B1 and B2 (CAP-056 QE gaps 1 and 2; ADR-0002 rule 2, gf-arch15 and gf-arch23).
// ts.preProcessFile unescapes the string literal of the virtual source, so a run-time
// backslash in a specifier is written with two backslashes in the source text (String.raw).
describe("import boundary: backslashes and yaml/zod subpaths (CAP-052 B1, B2)", () => {
  it.each([
    [
      String.raw`import type { Profile } from "..\\..\\cli\\commands.js";`,
      String.raw`..\..\cli\commands.js`,
    ],
    [String.raw`import { a } from ".\\y.js";`, String.raw`.\y.js`],
    [String.raw`export * from "..\\..\\index.js";`, String.raw`..\..\index.js`],
    [String.raw`import { z } from "zod\\v4";`, String.raw`zod\v4`],
  ])("rejects a backslash specifier in %s", (text, specifier) => {
    expect(checkSrc(["src/core/model/x.ts"], reading(text))).toEqual([
      `src/core/model/x.ts: import-boundary rule: ${specifier}`,
    ]);
  });

  it.each([
    "yaml/../x",
    "yaml/../../src/cli/main.js",
    "zod/../../src/cli/main.js",
    "zod/./v4",
    "zod/",
    "yaml/",
    "zod//v4",
  ])("rejects the bare specifier %s in src/core", (specifier) => {
    const found = checkSrc(
      ["src/core/book/x.ts"],
      reading(`import a from "${specifier}";`),
    );
    expect(found).toEqual([
      `src/core/book/x.ts: import-boundary rule: ${specifier}`,
    ]);
  });

  it("accepts the named subpaths, bare and relative specifiers", () => {
    const text = [
      'import a from "zod/v4";',
      'import b from "zod/v4/core";',
      'import c from "yaml";',
      'import d from "zod";',
      'import f from "../../core/model/y.js";',
      'import g from "../../cli/../core/y.js";',
      'import h from "../../../src/core/y.js";',
    ].join("\n");
    // CAP-063, gf-arch27: node:fs/promises is a tier (a) built-in, so it lives in a book file.
    const read = (file: string) =>
      file === "src/core/book/x.ts"
        ? 'import e from "node:fs/promises";'
        : text;
    // CAP-073 criterion 6 (gf-arch40): the importer is tier (a), so the path shape is still tested.
    expect(
      checkSrc(["src/core/positions/x.ts", "src/core/book/x.ts"], read),
    ).toEqual([]);
  });
});

// CAP-052 QE: B1 and B2 edge cases the criteria 16 to 18 cases do not reach.
// Measured with ts.resolveModuleName (nodenext): tsc reads a backslash in a bare
// subpath as a separator, so the run-time specifier zod/v4<backslash>core resolves to
// zod/v4/core in typecheck. The B2 regex alone accepts it (one segment, v4<backslash>core),
// so only B1 refuses it. Virtual sources hold two backslashes per run-time backslash.
describe("import boundary: B1 and B2 edge cases (CAP-052 QE)", () => {
  it.each([
    [String.raw`import { z } from "zod/v4\\core";`, String.raw`zod/v4\core`],
    [
      String.raw`import { readFile } from "node:fs\\promises";`,
      String.raw`node:fs\promises`,
    ],
    [
      String.raw`export * from "yaml/x\\..\\..\\..\\src\\cli\\main.js";`,
      String.raw`yaml/x\..\..\..\src\cli\main.js`,
    ],
    [
      String.raw`import a from "../y\\..\\..\\..\\cli\\main.js";`,
      String.raw`../y\..\..\..\cli\main.js`,
    ],
  ])("rejects the backslash specifier in %s", (text, specifier) => {
    expect(checkSrc(["src/core/model/x.ts"], reading(text))).toEqual([
      `src/core/model/x.ts: import-boundary rule: ${specifier}`,
    ]);
  });

  it.each(["zod/.", "zod/..", "yaml/x/..", "yaml/x/.", "zod/v4//", "yaml//"])(
    "rejects the bare specifier %s (a trailing dot or empty segment)",
    (specifier) => {
      expect(
        checkSrc(
          ["src/core/book/x.ts"],
          reading(`import a from "${specifier}";`),
        ),
      ).toEqual([`src/core/book/x.ts: import-boundary rule: ${specifier}`]);
    },
  );

  it("accepts segments that only start with a dot (gf-arch23: neither . nor ..)", () => {
    const text = [
      'import a from "yaml/.hidden";',
      'import b from "zod/...";',
      'import c from "zod/v4/..x";',
      'import d from "zod/v4/locales/en.js";',
    ].join("\n");
    expect(checkSrc(["src/core/book/x.ts"], reading(text))).toEqual([]);
  });
});

// CAP-052 B3 (ADR-0002 rule 2, gf-arch26): a specifier holding the character % is
// refused, never decoded. None of these hold a backslash, so only B3 refuses them (the
// ..%5c..%5c case is the B3-only proof). Only src/core files are read, so src/cli passes.
describe("import boundary: no % in a src/core specifier (CAP-052 B3, gf-arch26)", () => {
  it.each([
    ['export * from "../%2e%2e/cli/x.js";', "../%2e%2e/cli/x.js"],
    ['import { a } from "../%2E%2E/cli/x.js";', "../%2E%2E/cli/x.js"],
    ['import { a } from "../.%2e/cli/x.js";', "../.%2e/cli/x.js"],
    ['import { a } from "..%2f..%2fcli/x.js";', "..%2f..%2fcli/x.js"],
    ['import { a } from "..%5c..%5ccli/x.js";', "..%5c..%5ccli/x.js"],
    ['import { z } from "zod/%2e%2e/x";', "zod/%2e%2e/x"],
    ['import { readFile } from "node:fs%2fpromises";', "node:fs%2fpromises"],
  ])("rejects the specifier in %s", (text, specifier) => {
    expect(checkSrc(["src/core/model/x.ts"], reading(text))).toEqual([
      `src/core/model/x.ts: import-boundary rule: ${specifier}`,
    ]);
  });

  it("reads only src/core files: the same specifier in src/cli gives no failure", () => {
    expect(
      checkSrc(
        ["src/cli/x.ts"],
        reading('export * from "../%2e%2e/cli/x.js";'),
      ),
    ).toEqual([]);
  });
});

// CAP-063 criteria 4 to 6 (ADR-0002 rule 2, gf-arch26, gf-arch27): a node: specifier in
// a src/core file must be on its tier's list, matched as the whole specifier. Tier (a)
// is all of src/core; tiers (b) and (c) are src/core/{model,context,artifacts}.
describe("import boundary: node: built-ins per tier (CAP-063, gf-arch26)", () => {
  const tierA = [
    "node:fs",
    "node:fs/promises",
    "node:path",
    "node:child_process",
    "node:crypto",
    "node:process",
    "node:util/types",
  ];
  const line = (file: string, specifier: string) =>
    `${file}: import-boundary rule: ${specifier}`;

  it.each([
    "node:sqlite",
    "node:repl",
    "node:cluster",
    "node:wasi",
    "node:diagnostics_channel",
    "node:trace_events",
  ])("refuses %s in src/core/book/x.ts with one failure line", (specifier) => {
    expect(
      checkSrc(
        ["src/core/book/x.ts"],
        reading(`import a from "${specifier}";`),
      ),
    ).toEqual([line("src/core/book/x.ts", specifier)]);
  });

  it.each([
    ["src/core/model/x.ts", "node:sqlite"],
    ["src/core/context/x.ts", "node:sqlite"],
    ["src/core/artifacts/x.ts", "node:sqlite"],
    ["src/core/model/x.ts", "node:fs"],
    ["src/core/model/x.ts", "node:fs/promises"],
    ["src/core/model/x.ts", "node:path"],
    ["src/core/model/x.ts", "node:child_process"],
    ["src/core/model/x.ts", "node:process"],
  ])("refuses %s importing %s with one failure line", (file, specifier) => {
    expect(checkSrc([file], reading(`import a from "${specifier}";`))).toEqual([
      line(file, specifier),
    ]);
  });

  it("reads only src/core files: node:sqlite in src/cli gives no failure", () => {
    expect(
      checkSrc(["src/cli/x.ts"], reading('import a from "node:sqlite";')),
    ).toEqual([]);
  });

  it.each(tierA)("accepts %s in src/core/book/x.ts", (specifier) => {
    expect(
      checkSrc(
        ["src/core/book/x.ts"],
        reading(`import a from "${specifier}";`),
      ),
    ).toEqual([]);
  });

  it.each(["node:crypto", "node:util/types"])(
    "accepts %s in src/core/model/x.ts",
    (specifier) => {
      expect(
        checkSrc(
          ["src/core/model/x.ts"],
          reading(`import a from "${specifier}";`),
        ),
      ).toEqual([]);
    },
  );
});

// CAP-063 criterion 8 (ADR-0002 rule 2, gf-arch30, CAP-052 QE N1): Node reads a specifier
// as a URL (it ends the path at ? or # and drops TAB, LF and CR) while the checker reads
// a posix path. The whole specifier must be ASCII letters, digits, . _ - and /, plus one
// leading node:; anything else is refused, never decoded. The TAB, LF and CR forms are
// written as escapes in the virtual source (ts.preProcessFile unescapes them), and the
// expected line holds the run-time character.
describe("import boundary: plain specifier characters (CAP-063, CAP-052 QE N1, gf-arch30)", () => {
  it.each([
    [
      "../../cli/zzq_target.js?/../../core/model/zzq_decoy.js",
      "../../cli/zzq_target.js?/../../core/model/zzq_decoy.js",
    ],
    [
      "../../cli/zzq_target.js#/../../core/model/zzq_decoy.js",
      "../../cli/zzq_target.js#/../../core/model/zzq_decoy.js",
    ],
    ["../.\\t./cli/x.js", "../.\t./cli/x.js"],
    ["../.\\n./cli/x.js", "../.\n./cli/x.js"],
    ["../.\\r./cli/x.js", "../.\r./cli/x.js"],
    [
      "../../../node_modules/yaml/dist/index.js?/../../../../src/core/model/y.js",
      "../../../node_modules/yaml/dist/index.js?/../../../../src/core/model/y.js",
    ],
  ])("refuses %j with one failure line", (written, specifier) => {
    expect(
      checkSrc(
        ["src/core/model/x.ts"],
        reading(`export { where } from "${written}";`),
      ),
    ).toEqual([`src/core/model/x.ts: import-boundary rule: ${specifier}`]);
  });

  it("accepts the control ../model/hash.js", () => {
    expect(
      checkSrc(
        ["src/core/model/x.ts"],
        reading('import { h } from "../model/hash.js";'),
      ),
    ).toEqual([]);
  });
});

// CAP-063 criterion 9 (ADR-0002 rule 2, gf-arch30 with gf-arch26): a specifier that both
// the character rule and the tier list refuse gives one failure line, not two.
describe("import boundary: one line per specifier (CAP-063, gf-arch30)", () => {
  it.each(["src/core/book/x.ts", "src/core/model/x.ts"])(
    "gives node:crypto?x in %s exactly one failure line",
    (file) => {
      expect(
        checkSrc(
          [file],
          reading('import { createHash } from "node:crypto?x";'),
        ),
      ).toEqual([`${file}: import-boundary rule: node:crypto?x`]);
    },
  );
});

// CAP-063 QE gap 1 (ADR-0002 rule 2, gf-arch15, gf-arch26, gf-arch30): ts.preProcessFile
// is a token scan. It skips `export * as ns from`, and a regex literal holding a quote or
// a backtick hides every import after it. Each specifier tsc would emit must still reach
// the checker, once per occurrence.
describe("import boundary: specifiers the token scan misses (CAP-063 QE gap 1)", () => {
  it.each([
    ['export * as sq from "node:sqlite";', "node:sqlite"],
    ['export * as sq from "node:sqlite" with { type: "json" };', "node:sqlite"],
    ['export * as "sq" from "node:sqlite";', "node:sqlite"],
    ['export * as fsp from "node:fs/promises";', "node:fs/promises"],
    [
      'export * as cli from "../../cli/zzq_target.js";',
      "../../cli/zzq_target.js",
    ],
    [
      'export * as w from "../../cli/zzq_target.js?/../../core/model/zzq_decoy.js";',
      "../../cli/zzq_target.js?/../../core/model/zzq_decoy.js",
    ],
  ])("refuses the namespace export %s in src/core/model", (text, specifier) => {
    expect(checkSrc(["src/core/model/x.ts"], reading(text))).toEqual([
      `src/core/model/x.ts: import-boundary rule: ${specifier}`,
    ]);
  });

  it("refuses both namespace exports of the QE proof file, in source order", () => {
    expect(
      checkSrc(
        ["src/core/model/x.ts"],
        reading(
          'export * as sq from "node:sqlite";\nexport * as cli from "../../cli/zzq_target.js";\n',
        ),
      ),
    ).toEqual([
      "src/core/model/x.ts: import-boundary rule: node:sqlite",
      "src/core/model/x.ts: import-boundary rule: ../../cli/zzq_target.js",
    ]);
  });

  it.each([
    ["src/core/model/x.ts", 'export * as h from "../model/hash.js";'],
    ["src/core/book/x.ts", 'export * as fsp from "node:fs/promises";'],
    ["src/core/model/x.ts", 'export * as y from "yaml";'],
  ])("accepts the control in %s: %s", (file, text) => {
    expect(checkSrc([file], reading(text))).toEqual([]);
  });

  it("still reads the imports after a regex literal holding a backtick", () => {
    expect(
      checkSrc(
        ["src/core/model/x.ts"],
        reading(
          'export const tick = /`/;\nimport { DatabaseSync } from "node:sqlite";\nimport { z } from "../../cli/zzq_target.js";\nexport { DatabaseSync, z };\n',
        ),
      ),
    ).toEqual([
      "src/core/model/x.ts: import-boundary rule: node:sqlite",
      "src/core/model/x.ts: import-boundary rule: ../../cli/zzq_target.js",
    ]);
  });

  it.each([
    ['export const q = /"/; import a from "node:sqlite"; export { a };'],
    ['export const q = /\'/; export * from "node:sqlite";'],
  ])(
    "still reads the import after a regex literal holding a quote: %s",
    (text) => {
      expect(checkSrc(["src/core/model/x.ts"], reading(text))).toEqual([
        "src/core/model/x.ts: import-boundary rule: node:sqlite",
      ]);
    },
  );

  it("gives one line per occurrence, keyed by position and not by text", () => {
    expect(
      checkSrc(
        ["src/core/model/x.ts"],
        reading(
          'import a from "node:sqlite";\nimport b from "node:sqlite";\nexport { a, b };\n',
        ),
      ),
    ).toEqual([
      "src/core/model/x.ts: import-boundary rule: node:sqlite",
      "src/core/model/x.ts: import-boundary rule: node:sqlite",
    ]);
  });
});

// CAP-073 criteria 1 and 2 (ADR-0002 rule 2, gf-arch40, CAP-063 QE gap 2): every folder
// segment of a tracked src/ path is lower-case ASCII, a digit, or one of . _ -. A file
// that fails gets one layout line, whatever else is wrong with its path. File names are
// not covered. The Cyrillic o is written as an escape so this source stays ASCII.
describe("folder names are lower-case ASCII (CAP-073, ADR-0002 rule 2 gf-arch40)", () => {
  it.each([
    "src/core/Model/x.ts",
    "src/core/MODEL/x.ts",
    "src/core/mоdel/x.ts",
    "src/core/model/Sub/x.ts",
    "src/core/model/x y/a.ts",
    "src/cli/Sub/x.ts",
  ])("refuses %s with one layout line", (file) => {
    expect(checkSrc([file], reading("export {};"))).toEqual([
      `${file}: layout rule`,
    ]);
  });

  it("gives one layout line for src/Core/x.ts", () => {
    expect(checkSrc(["src/Core/x.ts"], reading("export {};"))).toEqual([
      "src/Core/x.ts: layout rule",
    ]);
  });

  it("leaves the file name to the file-type rule", () => {
    expect(checkSrc(["src/core/model/x.TS"], reading("export {};"))).toEqual([
      "src/core/model/x.TS: file-type rule",
    ]);
  });

  it.each(["src/core/model/a-b_c.1/x.ts", "src/cli/sub/x.ts"])(
    "accepts %s",
    (file) => {
      expect(checkSrc([file], reading("export {};"))).toEqual([]);
    },
  );
});

// CAP-073 criteria 3 to 5 (ADR-0002 rule 2, gf-arch40, CAP-063 QE gap 3): a data-only file
// (src/core/{model,context,artifacts}) imports only data-only files and the ADR-0007
// contract modules (codes.js, result.js); a contract module imports only the other one.
// Tier (a) files are not affected. One line per specifier, and the gf-arch30 character
// rule stays the first branch.
describe("data-only holds through imports (CAP-073, gf-arch40)", () => {
  it.each([
    ["src/core/model/x.ts", "../book/y.js"],
    ["src/core/model/x.ts", "../positions/y.js"],
    ["src/core/model/x.ts", "../x.js"],
    ["src/core/model/x.ts", ".."],
    ["src/core/context/x.ts", "../book/y.js"],
    ["src/core/artifacts/x.ts", "../book/y.js"],
    ["src/core/result.ts", "./model/y.js"],
    ["src/core/codes.ts", "./book/y.js"],
    ["src/core/codes.ts", "node:fs"],
  ])("refuses %s importing %s", (file, specifier) => {
    expect(checkSrc([file], reading(`import a from "${specifier}";`))).toEqual([
      `${file}: import-boundary rule: ${specifier}`,
    ]);
  });

  it.each([
    ["src/core/model/x.ts", "./y.js"],
    ["src/core/model/x.ts", "../context/y.js"],
    ["src/core/model/x.ts", "../artifacts/y.js"],
    ["src/core/model/x.ts", "../codes.js"],
    ["src/core/model/x.ts", "../result.js"],
    ["src/core/model/sub/x.ts", "../y.js"],
    ["src/core/model/sub/x.ts", "../../codes.js"],
    ["src/core/model/sub/x.ts", "../../result.js"],
    ["src/core/artifacts/x.ts", "../model/y.js"],
    ["src/core/result.ts", "./codes.js"],
    ["src/core/codes.ts", "./result.js"],
    ["src/core/codes.ts", "node:crypto"],
    ["src/core/book/x.ts", "../model/y.js"],
    ["src/core/book/x.ts", "../positions/y.js"],
  ])("accepts %s importing %s", (file, specifier) => {
    expect(checkSrc([file], reading(`import a from "${specifier}";`))).toEqual(
      [],
    );
  });

  it("gives one line, not two, for a specifier both rules refuse", () => {
    expect(
      checkSrc(
        ["src/core/model/x.ts"],
        reading('import a from "../book/y.js?x";'),
      ),
    ).toEqual(["src/core/model/x.ts: import-boundary rule: ../book/y.js?x"]);
  });
});
