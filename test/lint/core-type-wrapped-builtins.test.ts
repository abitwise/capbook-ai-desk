// CAP-098 lint cases for ADR-0002 (gf-arch62): no type-wrapped Date, Math, Atomics,
// WeakRef or FinalizationRegistry in src/core, and the no-require-imports pin (I1). Same
// mechanics as core-alias-routes.test.ts: the real eslint.config.js, a virtual path under
// src/, and only the type-aware layer switched off. Every case first asserts that no
// message is fatal, so a text that fails to parse cannot pass a "gives none" or "exactly
// 1" case.
import { fileURLToPath } from "node:url";
import { ESLint } from "eslint";
import tseslint from "typescript-eslint";
import { describe, expect, it } from "vitest";

const root = fileURLToPath(new URL("../../", import.meta.url));
const eslint = new ESLint({
  cwd: root,
  overrideConfig: tseslint.configs.disableTypeChecked,
});

const R1 = "ADR-0002 rule 1, gf-arch62";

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

// Criterion 1: type-wrapped built-ins (texts 1 to 20), every tier.
const wrapped = [
  "export class X extends (WeakRef satisfies WeakRefConstructor)<object> {}",
  "export class X extends (WeakRef as new (t: object) => WeakRef<object>) {}",
  "export class X extends WeakRef!<object> {}",
  "export class X extends (<WeakRefConstructor>WeakRef) {}",
  "export const C = class extends (FinalizationRegistry satisfies FinalizationRegistryConstructor)<string> {};",
  "export const r = new (WeakRef satisfies WeakRefConstructor)({});",
  "export const f = new (FinalizationRegistry as any)(() => 0);",
  "export const n = (Date satisfies DateConstructor).now();",
  "export const d = new (Date satisfies DateConstructor)();",
  "export const s = (Date satisfies DateConstructor)();",
  "export const r = (Math satisfies Math).random();",
  "export const r = (Math as Math).random();",
  "export const r = Math!.random();",
  "export const s = (Math satisfies Math).sin(1);",
  "export const w = (Atomics satisfies typeof Atomics).wait;",
  "export const w = (Atomics as any).wait;",
  "export const w = (<any>Atomics).waitAsync;",
  "export const n = (Date as unknown as DateConstructor).now();",
  "export const r = new (WeakRef<object>)({});",
  "export class X extends (WeakRef<object>) {}",
];

// Criterion 3: allowed controls (16 texts).
const controls = [
  "export const c = { a: 1 } as const satisfies Record<string, number>;",
  "export const l = [1] as number[];",
  "export const o = { Date: 1 } satisfies object;",
  "export const d = new Date(0) as Date;",
  "const x: unknown = 0;\nexport const d = x as Date;",
  "export const u = Date.UTC(2020, 0, 1) satisfies number;",
  "export const p = Date.prototype as object;",
  "export const m = Math.max(1, 2) as number;",
  "export const f = Math.max as (a: number, b: number) => number;",
  "export const l = Atomics.load as unknown;",
  "export const d = new Date(0);",
  "export const f = Math.floor(1.5);",
  "export const b = WeakRef.prototype;",
  "export type W = WeakRef<object>;",
  "const x: unknown = 0;\nexport const i = x instanceof WeakRef;",
  // The A1 alias: a clean control, not a pin of the accepted risk.
  "const D = Date;\nexport const n = D.now();",
];

// Criterion 4: the I1 pin, the import-equals require form.
const processRequire =
  'import p = require("node:process");\nexport const e = p.env;';
const cryptoRequire =
  'import c = require("node:crypto");\nexport const r = c.randomUUID();';

const cross = (texts: string[], paths: string[]) =>
  texts.flatMap((text) => paths.map((path): [string, string] => [text, path]));

describe("CAP-098 criterion 1: type-wrapped built-ins give exactly one tagged report", () => {
  it.each(cross(wrapped, everyTier))("%j at %s", async (text, path) => {
    const found = await reports(text, path, policy);
    expect(found.map((m) => m.rule)).toEqual(["no-restricted-syntax"]);
    expect(found[0]?.message).toContain(R1);
  });
});

describe("CAP-098 criterion 2: src/cli is not refused", () => {
  it.each(wrapped)(
    "%j at src/cli/x.ts gives no no-restricted-syntax message",
    async (text) => {
      expect(await reports(text, "src/cli/x.ts", syntax)).toEqual([]);
    },
  );
});

describe("CAP-098 criterion 3: allowed controls", () => {
  it.each(cross(controls, ["src/core/book/x.ts", "src/core/model/x.ts"]))(
    "%j at %s gives no policy message",
    async (text, path) => {
      expect(await reports(text, path, policy)).toEqual([]);
    },
  );
});

describe("CAP-098 criterion 4: the require form is refused by no-require-imports only", () => {
  it.each([
    [processRequire, "src/core/book/x.cts"],
    [cryptoRequire, "src/core/book/x.cts"],
    [cryptoRequire, "src/core/model/x.cts"],
  ])(
    "%j at %s gives exactly the one no-require-imports message",
    async (text, path) => {
      const messages = await lint(text, path);
      expect(messages.map((m) => m.ruleId)).toEqual([
        "@typescript-eslint/no-require-imports",
      ]);
    },
  );
});
