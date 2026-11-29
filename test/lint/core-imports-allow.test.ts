// CAP-052 G1 to G3 (ADR-0002 rule 2, gf-arch26): for node:process and node:crypto the
// rule lists the names src/core may import, and node:perf_hooks is banned whole. Lints
// source text under virtual paths against the real eslint.config.js, with the type-aware
// layer off (as core-routes.test.ts does). Each positive case asserts the rule id and
// the gf-arch26 tag in the message; each core-only ban has its src/cli "no error" case.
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
const CONTEXT = "src/core/context/x.ts";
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

const processNamed = [
  "hrtime",
  "uptime",
  "getBuiltinModule",
  "binding",
  "dlopen",
];
const processCases = [
  ...processNamed.map(
    (name) => `import { ${name} } from "node:process"; ${name};`,
  ),
  'import * as p from "node:process"; p;',
  'export { hrtime } from "node:process";',
  'import { uptime } from "process"; uptime;',
];
const processDefault = 'import process from "node:process"; process.exitCode;';

const cryptoCases = [
  'import { getRandomValues } from "node:crypto"; getRandomValues;',
  'import { webcrypto } from "node:crypto"; webcrypto.getRandomValues(new Uint8Array(4));',
  'import { randomUUIDv7 } from "node:crypto"; randomUUIDv7;',
  'import crypto from "node:crypto"; crypto;',
  'import { getRandomValues } from "crypto"; getRandomValues;',
];
const cryptoExtras = [
  'import * as c from "node:crypto"; c;',
  'import type { Hash } from "node:crypto"; export type H = Hash;',
];
const createHash =
  'import { createHash } from "node:crypto"; export const h = createHash("sha256");';

const perfCases = [
  'import { performance } from "node:perf_hooks"; export const t = performance.timeOrigin;',
  'import { performance as p } from "node:perf_hooks"; p.now();',
  'import * as ph from "perf_hooks"; ph;',
];
const perfInTiers = perfCases.flatMap((code) =>
  [BOOK, CONTEXT, MODEL].map((file): [string, string] => [code, file]),
);

describe("criterion 19: node:process allows only the default import in src/core/book (G1)", () => {
  it.each(processCases)("refuses %s in book", (code) =>
    expectTagged(code, BOOK),
  );
  it("allows the default import of node:process in book", () =>
    expectNone(processDefault, BOOK));
  it.each(processCases)("gives no import error for %s in src/cli", (code) =>
    expectNone(code, CLI),
  );
});

describe("criterion 20: node:crypto allows only createHash (G2)", () => {
  it.each(cryptoCases)("refuses %s in book", (code) =>
    expectTagged(code, BOOK),
  );
  it.each(cryptoCases)("refuses %s in model", (code) =>
    expectTagged(code, MODEL),
  );
  it.each(cryptoExtras)("refuses the class-wide case %s in book", (code) =>
    expectTagged(code, BOOK),
  );
  it.each(cryptoExtras)("refuses the class-wide case %s in model", (code) =>
    expectTagged(code, MODEL),
  );
  it.each([BOOK, MODEL])("allows createHash in %s", (file) =>
    expectNone(createHash, file),
  );
  it.each([...cryptoCases, ...cryptoExtras])(
    "gives no import error for %s in src/cli",
    (code) => expectNone(code, CLI),
  );
});

describe("criterion 21: node:perf_hooks and perf_hooks are banned whole (G3)", () => {
  it.each(perfInTiers)("refuses %s in %s", (code, file) =>
    expectTagged(code, file),
  );
  it.each(perfCases)("gives no import error for %s in src/cli", (code) =>
    expectNone(code, CLI),
  );
});
