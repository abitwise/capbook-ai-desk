// CAP-096 lint cases for ADR-0002 (gf-arch60): no import-equals alias, no type-wrapped
// `process`, no renamed `node:process` default (import or re-export), and no `WeakRef`
// or `FinalizationRegistry` subclass in src/core. Same mechanics as
// core-ambient-process.test.ts: the real eslint.config.js, a virtual path under src/, and
// only the type-aware layer switched off. Every case first asserts that no message is
// fatal, so a text that fails to parse cannot pass a "gives none" or "exactly 1" case.
import { fileURLToPath } from "node:url";
import { ESLint } from "eslint";
import tseslint from "typescript-eslint";
import { describe, expect, it } from "vitest";

const root = fileURLToPath(new URL("../../", import.meta.url));
const eslint = new ESLint({
  cwd: root,
  overrideConfig: tseslint.configs.disableTypeChecked,
});

const R2 = "ADR-0002 rule 2, gf-arch60";
const R1 = "ADR-0002 rule 1, gf-arch60";

async function lint(code: string, virtualPath: string) {
  const [result] = await eslint.lintText(code, {
    filePath: `${root}${virtualPath}`,
  });
  const messages = result?.messages ?? [];
  expect(messages.filter((m) => m.fatal)).toEqual([]);
  return messages;
}

// Messages of the given rule ids that carry the tag (all of them when no tag is given).
async function reports(
  code: string,
  virtualPath: string,
  rules: string[],
  tag = "",
) {
  const messages = await lint(code, virtualPath);
  return messages
    .filter((m) => m.ruleId !== null && rules.includes(m.ruleId))
    .filter((m) => m.message.includes(tag))
    .map((m) => ({ rule: m.ruleId, message: m.message }));
}

const syntax = ["no-restricted-syntax"];
const policy = [
  "no-restricted-syntax",
  "no-restricted-globals",
  "no-restricted-imports",
  "no-restricted-properties",
];

const everyTier = [
  "src/core/book/x.ts",
  "src/core/context/x.mts",
  "src/core/artifacts/x.cts",
  "src/core/model/x.ts",
];
const tierA = ["src/core/book/x.ts", "src/core/positions/x.ts"];

// Criterion 1: import-equals with an entity name (texts 1 to 5), every tier.
const importEquals = [
  'import F = globalThis.File;\nexport const t = new F([], "a").lastModified;',
  "import ff = globalThis.fetch;\nexport const g = ff;",
  "export import G = globalThis.fetch;",
  "import D = globalThis.Date;\nexport const n = D.now();",
  "import p = globalThis.process;\nexport const e = p.env;",
];
// Criterion 2: type-wrapped `process` (texts 6 to 14), tier (a).
const typeWrapped = [
  "export const a = (process as { pid: number }).pid;",
  "export const a = (process as any).env;",
  "export const a = (process satisfies object).cwd();",
  "export const a = (<any>process).pid;",
  "export const a = process!.pid;",
  "type T = { pid: number };\nexport const a = (process as unknown as T).pid;",
  "const { env } = process as { env: unknown };\nexport const a = env;",
  "(process as any).kill(1, 0);",
  "const p = process as { pid: number };\nexport const a = p.pid;",
];
// Criterion 3: renamed node:process default and its re-export (texts 15 to 22), tier (a).
const renamedDefault = [
  'import p from "node:process";\nexport const e = p.pid;',
  'import { default as p } from "node:process";\nexport const e = p.pid;',
  'import { "default" as p } from "node:process";\nexport const e = p.pid;',
  'import p from "process";\nexport const e = p.pid;',
  'import process, { default as p } from "node:process";\nexport const e = [process.kill, p.pid];',
  'export { default as p } from "node:process";',
  'export { default } from "node:process";',
  'export { default as process } from "process";',
];
// Criterion 4: WeakRef and FinalizationRegistry subclasses (texts 23 to 25), every tier.
const subclasses = [
  "class R extends WeakRef<object> {}\nexport const r = new R({});",
  "export const C = class extends FinalizationRegistry<string> {};",
  "export class S extends WeakRef<object> {}",
];

const cross = (texts: string[], paths: string[]) =>
  texts.flatMap((text) => paths.map((path): [string, string] => [text, path]));

describe("CAP-096 criteria 1 to 4: refused with the gf-arch60 tag", () => {
  it.each(cross(importEquals, everyTier))(
    "Q1 import-equals %j at %s",
    async (text, path) => {
      expect((await reports(text, path, syntax, R2)).length).toBeGreaterThan(0);
    },
  );

  it.each(cross(typeWrapped, tierA))(
    "Q2 type-wrapped process %j at %s",
    async (text, path) => {
      expect((await reports(text, path, syntax, R2)).length).toBeGreaterThan(0);
    },
  );

  it.each(cross(renamedDefault, tierA))(
    "Q3 renamed node:process default %j at %s",
    async (text, path) => {
      expect((await reports(text, path, syntax, R2)).length).toBeGreaterThan(0);
    },
  );

  it.each(cross(subclasses, everyTier))(
    "Q5 WeakRef subclass %j at %s",
    async (text, path) => {
      expect((await reports(text, path, syntax, R1)).length).toBeGreaterThan(0);
    },
  );
});

describe("CAP-096 criteria 1 to 4: src/cli is not refused", () => {
  it.each([...importEquals, ...typeWrapped, ...renamedDefault, ...subclasses])(
    "%j at src/cli/x.ts gives no no-restricted-syntax message",
    async (text) => {
      expect(await reports(text, "src/cli/x.ts", syntax)).toEqual([]);
    },
  );
});

describe("CAP-096 criterion 5: no double report in tiers (b) and (c)", () => {
  it.each([
    [typeWrapped[0]!, "src/core/model/x.ts", "no-restricted-globals"],
    [typeWrapped[0]!, "src/core/context/x.mts", "no-restricted-globals"],
    [renamedDefault[0]!, "src/core/model/x.ts", "no-restricted-imports"],
    [renamedDefault[0]!, "src/core/context/x.mts", "no-restricted-imports"],
  ])("%j at %s gives exactly one %s message", async (text, path, ruleId) => {
    const found = await reports(text, path, policy);
    expect(found.map((m) => m.rule)).toEqual([ruleId]);
    expect(found.filter((m) => m.message.includes("gf-arch60"))).toEqual([]);
  });
});

describe("CAP-096 criterion 6: allowed controls", () => {
  it.each([
    ["process.kill(1, 0);", "src/core/book/x.ts"],
    ["export const k = process.kill;", "src/core/book/x.ts"],
    [
      'import process from "node:process";\nexport const k = process.kill;',
      "src/core/book/x.ts",
    ],
    [
      'import { default as process } from "node:process";\nexport const k = process.kill;',
      "src/core/book/x.ts",
    ],
    ['import "node:process";', "src/core/book/x.ts"],
    ["export const b = WeakRef.prototype;", "src/core/book/x.ts"],
    ["export const b = WeakRef.prototype;", "src/core/model/x.ts"],
    ["class A {}\nexport class B extends A {}", "src/core/book/x.ts"],
  ])("%j at %s gives no policy message", async (text, path) => {
    expect(await reports(text, path, policy)).toEqual([]);
  });
});
