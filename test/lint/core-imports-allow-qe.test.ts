// CAP-052 QE round 2 (ADR-0002 rule 2, gf-arch26): routes past the G1 to G3 entries
// that the criteria do not name. Each refused case asserts the rule id and the gf-arch26
// tag; each has its src/cli "no error" case. Lints source text under virtual paths
// against the real eslint.config.js, with the type-aware layer off (as
// core-imports-allow.test.ts does). Imports nothing from another test file.
import { fileURLToPath } from "node:url";
import { ESLint } from "eslint";
import tseslint from "typescript-eslint";
import { describe, expect, it } from "vitest";

const root = fileURLToPath(new URL("../../", import.meta.url));
const eslint = new ESLint({
  cwd: root,
  overrideConfig: tseslint.configs.disableTypeChecked,
});

const BOOK = "src/core/book/x.ts";
const POSITIONS = "src/core/positions/x.ts";
const CONTEXT = "src/core/context/x.ts";
const ARTIFACTS = "src/core/artifacts/x.ts";
const MODEL = "src/core/model/x.ts";
const CLI = "src/cli/x.ts";
const RULE = "no-restricted-imports";
const TAG = "ADR-0002 rule 2, gf-arch26";

async function lint(code: string, virtualPath: string) {
  const [result] = await eslint.lintText(`${code}\nexport {};\n`, {
    filePath: `${root}${virtualPath}`,
  });
  const messages = result?.messages ?? [];
  expect(messages.filter((m) => m.fatal)).toEqual([]);
  return messages;
}

async function expectTagged(code: string, file: string) {
  const found = (await lint(code, file)).filter((m) => m.ruleId === RULE);
  expect(found.length).toBeGreaterThan(0);
  expect(found.some((m) => m.message.includes(TAG))).toBe(true);
}

async function expectNone(code: string, file: string) {
  const messages = await lint(code, file);
  expect(messages.filter((m) => m.ruleId === RULE)).toEqual([]);
}

// G1: the default import plus a named one, re-export forms, type-only forms, a
// string-literal import name, and a named export renamed to default.
const processRoutes = [
  'import process, { hrtime } from "node:process"; hrtime; process;',
  'export * from "node:process";',
  'export * as p from "node:process";',
  'import type { hrtime } from "node:process"; export type H = typeof hrtime;',
  'import { type hrtime } from "node:process"; export type H = typeof hrtime;',
  'import { "hrtime" as h } from "node:process"; h;',
  'export { hrtime as default } from "node:process";',
  'import { env } from "node:process"; env;',
];
const processPaths = [
  BOOK,
  POSITIONS,
  "src/core/x.ts",
  "src/core/book/deep/x.mts",
];

// G2: createHash next to a refused name, default and string-literal renames, re-export
// forms, an inline type import, and the tiers outside book and model.
const cryptoRoutes = [
  'import { createHash, randomBytes } from "node:crypto"; createHash; randomBytes;',
  'import { default as c } from "node:crypto"; c;',
  'import { "randomBytes" as r } from "node:crypto"; r;',
  'export * from "node:crypto";',
  'export * as c from "node:crypto";',
  'export { randomFillSync } from "node:crypto";',
  'import { type webcrypto } from "node:crypto"; export type W = typeof webcrypto;',
  'import { subtle } from "crypto"; subtle;',
  'import { generateKeyPairSync } from "crypto"; generateKeyPairSync;',
];
const cryptoPaths = [BOOK, POSITIONS, CONTEXT, ARTIFACTS, MODEL];

// G3: default, type, re-export, side-effect, another export, and the remaining tiers.
const perfRoutes = [
  'import ph from "node:perf_hooks"; ph;',
  'import type { Performance } from "node:perf_hooks"; export type P = Performance;',
  'export * from "node:perf_hooks";',
  'export { performance } from "perf_hooks";',
  'import "node:perf_hooks";',
  'import { monitorEventLoopDelay } from "node:perf_hooks"; monitorEventLoopDelay;',
];
const perfPaths = [BOOK, POSITIONS, ARTIFACTS, MODEL];

const cross = (codes: string[], files: string[]) =>
  codes.flatMap((code) => files.map((file): [string, string] => [code, file]));

describe("CAP-052 QE2: node:process allow-list routes (G1)", () => {
  it.each(cross(processRoutes, processPaths))(
    "refuses %s in %s",
    (code, file) => expectTagged(code, file),
  );
  it.each(processRoutes)("gives no import error for %s in src/cli", (code) =>
    expectNone(code, CLI),
  );
});

describe("CAP-052 QE2: node:crypto allow-list routes (G2)", () => {
  it.each(cross(cryptoRoutes, cryptoPaths))("refuses %s in %s", (code, file) =>
    expectTagged(code, file),
  );
  it.each(cryptoRoutes)("gives no import error for %s in src/cli", (code) =>
    expectNone(code, CLI),
  );
});

describe("CAP-052 QE2: node:perf_hooks whole-module routes (G3)", () => {
  it.each(cross(perfRoutes, perfPaths))("refuses %s in %s", (code, file) =>
    expectTagged(code, file),
  );
  it.each(perfRoutes)("gives no import error for %s in src/cli", (code) =>
    expectNone(code, CLI),
  );
  it("refuses import-equals of node:perf_hooks in a .cts file", () =>
    expectTagged(
      'import ph = require("node:perf_hooks"); ph.performance.now();',
      "src/core/book/x.cts",
    ));
});

// allowImportNames does not see TypeScript import-equals: for node:process and
// node:crypto only @typescript-eslint/no-require-imports refuses it. This pins that
// tripwire; if the rule is turned off, the route opens.
describe("CAP-052 QE2: import-equals of the allow-listed modules", () => {
  it.each([
    ['import p = require("node:process"); p.hrtime();', "src/core/book/x.cts"],
    ['import p = require("process"); p.uptime();', "src/core/book/x.cts"],
    [
      'import c = require("node:crypto"); c.randomBytes(4);',
      "src/core/book/x.cts",
    ],
    ['import c = require("crypto"); c.randomBytes(4);', "src/core/model/x.cts"],
    ['export import p = require("node:process");', BOOK],
  ])("refuses %s in %s by no-require-imports", async (code, file) => {
    const messages = await lint(code, file);
    expect(
      messages.some(
        (m) => m.ruleId === "@typescript-eslint/no-require-imports",
      ),
    ).toBe(true);
  });
});
