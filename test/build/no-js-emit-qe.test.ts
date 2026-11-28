// QE/E2E re-check of the CAP-001 R1 build guard (Architect ruling 2).
// config.test.ts proves the option values. These cases prove the behaviour: under
// the real tsconfig.build.json options, a TypeScript file that imports a .js, .mjs
// or .cjs file never gets that file into the emitted output. The import fails with
// TS7016, and a hand-written .d.ts beside the JS file still emits no JS for it.
// Each case builds in a fresh temp folder; only rootDir, outDir and types change.
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import ts from "typescript";
import { afterEach, describe, expect, it } from "vitest";

const buildConfig = fileURLToPath(
  new URL("../../tsconfig.build.json", import.meta.url),
);
const parsed = ts.getParsedCommandLineOfConfigFile(
  buildConfig,
  {},
  {
    ...ts.sys,
    onUnRecoverableConfigFileDiagnostic: (d) => {
      throw new Error(ts.flattenDiagnosticMessageText(d.messageText, "\n"));
    },
  },
);
if (!parsed) throw new Error("cannot parse tsconfig.build.json");

const temps: string[] = [];
afterEach(() => {
  for (const dir of temps.splice(0)) rmSync(dir, { recursive: true });
});

function build(files: Record<string, string>, importer: string) {
  const dir = mkdtempSync(join(tmpdir(), "cap001-qe-"));
  temps.push(dir);
  writeFileSync(join(dir, "package.json"), '{ "type": "module" }\n');
  for (const [path, text] of Object.entries(files)) {
    mkdirSync(dirname(join(dir, path)), { recursive: true });
    writeFileSync(join(dir, path), text);
  }
  const options: ts.CompilerOptions = {
    ...parsed!.options,
    rootDir: join(dir, "src"),
    outDir: join(dir, "dist"),
    types: [],
  };
  const program = ts.createProgram([join(dir, importer)], options);
  const emitted: string[] = [];
  const result = program.emit(undefined, (name) => {
    emitted.push(relative(dir, name).split("\\").join("/"));
  });
  const codes = [...ts.getPreEmitDiagnostics(program), ...result.diagnostics]
    .filter((d) => d.category === ts.DiagnosticCategory.Error)
    .map((d) => d.code);
  return { codes, emitted: emitted.sort() };
}

const banned = "export const t = Date.now();\n";

describe("the build config emits no JavaScript source", () => {
  it.each([
    ["src/core/model", "x.js"],
    ["src/core/model", "x.mjs"],
    ["src/core/context", "x.cjs"],
    ["src/core", "deep/er/x.js"],
    ["src/cli", "x.js"],
  ])("a .ts importer in %s of %s fails with TS7016", (folder, file) => {
    const { codes, emitted } = build(
      {
        [`${folder}/${file}`]: banned,
        [`${folder}/y.ts`]: `import { t } from "./${file}";\nexport const y = t;\n`,
      },
      `${folder}/y.ts`,
    );
    expect(codes).toContain(7016);
    const out = file.replace(/\.(m|c)?js$/, "");
    expect(emitted.filter((p) => p.includes(`/${out}.`))).toEqual([]);
  });

  it("emits no JS for a .js file that has a hand-written .d.ts", () => {
    const { codes, emitted } = build(
      {
        "src/core/model/x.js": banned,
        "src/core/model/x.d.ts": "export declare const t: number;\n",
        "src/core/model/y.ts":
          'import { t } from "./x.js";\nexport const y = t;\n',
      },
      "src/core/model/y.ts",
    );
    expect(codes).toEqual([]);
    expect(emitted).toEqual(["dist/core/model/y.d.ts", "dist/core/model/y.js"]);
  });
});
