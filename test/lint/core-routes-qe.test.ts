// CAP-052 QE: edge cases around the L1 to L4 bans (ADR-0002 rule 2, gf-arch13 and
// gf-arch14). Pins the routes the bans do close (computed and destructured members,
// optional chains, template import(), re-exports, import-equals, the other TypeScript
// extensions, nested tier folders) and the L4 scope over every file kind in src.
// The routes the bans do not close are recorded in the QE note, not asserted here.
import { fileURLToPath } from "node:url";
import { ESLint } from "eslint";
import tseslint from "typescript-eslint";
import { describe, expect, it } from "vitest";

const root = fileURLToPath(new URL("../../", import.meta.url));
const eslint = new ESLint({
  cwd: root,
  overrideConfig: tseslint.configs.disableTypeChecked,
});

async function lint(code: string, virtualPath: string) {
  const [result] = await eslint.lintText(`${code}\nexport {};\n`, {
    filePath: `${root}${virtualPath}`,
  });
  const messages = result?.messages ?? [];
  expect(messages.filter((m) => m.fatal)).toEqual([]);
  return messages;
}

async function expectRule(
  code: string,
  file: string,
  ruleId: string,
  tag?: string,
) {
  const found = (await lint(code, file)).filter((m) => m.ruleId === ruleId);
  expect(found.length).toBeGreaterThan(0);
  if (tag !== undefined) {
    expect(found.some((m) => m.message.includes(tag))).toBe(true);
  }
}

const restricted = [
  "no-restricted-globals",
  "no-restricted-properties",
  "no-restricted-syntax",
  "no-restricted-imports",
];

describe("L4 covers every file kind in src (QE)", () => {
  it.each([
    "src/cli/x.mts",
    "src/cli/x.cts",
    "src/cli/x.js",
    "src/index.ts",
    "src/core/book/x.mts",
  ])("flags eval and new Function as %s", async (file) => {
    await expectRule('eval("1");', file, "no-eval");
    await expectRule('new Function("return 1");', file, "no-new-func");
  });

  it.each([
    ['Function("return 1");', "no-new-func"],
    ['(0, eval)("1");', "no-eval"],
    ['globalThis.eval("1");', "no-eval"],
    ['const e = eval; e("1");', "no-eval"],
  ])("flags %s as cli", async (code, ruleId) => {
    await expectRule(code, "src/cli/x.ts", ruleId);
  });
});

describe("L1 and L3 member forms in src/core/book (QE)", () => {
  it.each([
    'process["hrtime"]();',
    "process[`uptime`]();",
    "process?.hrtime?.();",
    "(process).uptime();",
    "const { hrtime } = process;",
    'const { getBuiltinModule: g } = process; g("node:net");',
    "const { binding, dlopen } = process;",
    'crypto["getRandomValues"](new Uint8Array(4));',
  ])("flags %s", async (code) => {
    await expectRule(
      code,
      "src/core/book/x.ts",
      "no-restricted-properties",
      "gf-arch14",
    );
  });

  it.each([
    "globalThis.process.hrtime();",
    "globalThis.performance.now();",
    "globalThis.Temporal.Now.instant();",
  ])("flags %s through the global object ban", async (code) => {
    await expectRule(code, "src/core/book/x.ts", "no-restricted-globals");
  });

  it.each([
    ['require.resolve("node:net");', "src/core/book/x.ts"],
    ["const r = require;", "src/core/model/x.ts"],
    ["module.exports = 1;", "src/core/book/x.cts"],
    ["const t = performance.timeOrigin;", "src/core/context/x.ts"],
  ])("flags %s as %s by the global ban", async (code, file) => {
    await expectRule(code, file, "no-restricted-globals", "gf-arch14");
  });
});

describe("L1 module routes in other forms (QE)", () => {
  it.each([
    ["const m = await import(`node:${'net'}`);", "src/core/model/x.ts"],
    ["const m = await import(`node:net`);", "src/core/book/x.ts"],
    ['const m = await import("./y.js");', "src/core/artifacts/x.ts"],
    ['const m = await import("node:net");', "src/core/book/x.mts"],
  ])("flags %s as %s", async (code, file) => {
    await expectRule(code, file, "no-restricted-syntax", "gf-arch14");
  });

  it.each([
    ['export * from "node:module";', "src/core/book/x.ts"],
    ['export { createRequire } from "module";', "src/core/book/x.ts"],
    ['export * as v from "node:vm";', "src/core/model/x.ts"],
    ['import type { Script } from "vm";', "src/core/model/x.ts"],
    [
      'export type { Worker } from "node:worker_threads";',
      "src/core/book/x.ts",
    ],
    ['import "node:inspector";', "src/core/context/x.ts"],
    ['import m = require("node:module");', "src/core/book/x.cts"],
    ['import h = require("http2");', "src/core/model/x.cts"],
  ])("flags %s as %s", async (code, file) => {
    await expectRule(code, file, "no-restricted-imports", "gf-arch14");
  });
});

describe("tier globs reach every src/core TypeScript file (QE)", () => {
  it.each([
    "src/core/x.ts",
    "src/core/book/deep/x.mts",
    "src/core/positions/x.cts",
  ])("flags process.hrtime() as %s", async (file) => {
    await expectRule(
      "process.hrtime();",
      file,
      "no-restricted-properties",
      "gf-arch14",
    );
  });

  it.each(["src/core/model/sub/deep/x.mts", "src/core/artifacts/a/b.cts"])(
    "flags the process global as %s",
    async (file) => {
      await expectRule(
        "process.exitCode = 1;",
        file,
        "no-restricted-globals",
        "gf-arch14",
      );
    },
  );

  it("keeps the process global in a tier (a) folder outside book", async () => {
    const messages = await lint(
      "process.exitCode = 1;",
      "src/core/positions/x.ts",
    );
    expect(
      messages.filter((m) => m.ruleId === "no-restricted-globals"),
    ).toEqual([]);
  });
});

describe("the core bans stay out of src/cli for every extension (QE)", () => {
  it.each(["src/cli/x.mts", "src/cli/x.cts", "src/cli/sub/x.ts"])(
    "reports no restricted finding as %s",
    async (file) => {
      const code = [
        'import { createRequire } from "node:module";',
        'import * as v from "node:vm";',
        'const m = await import("node:net");',
        "process.hrtime(); process.uptime(); process.exitCode = 1;",
        "const t = performance.timeOrigin;",
        'process.getBuiltinModule("node:net");',
        "crypto.getRandomValues(new Uint8Array(4));",
        "Temporal.Now.instant();",
      ].join("\n");
      const messages = await lint(code, file);
      expect(
        messages.filter(
          (m) => m.ruleId !== null && restricted.includes(m.ruleId),
        ),
      ).toEqual([]);
    },
  );
});
