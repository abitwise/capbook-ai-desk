// CAP-100: no .call, .apply or .bind on Date, WeakRef or FinalizationRegistry, and no Date subclass (ADR-0002, gf-arch63).
import { fileURLToPath } from "node:url";
import { ESLint } from "eslint";
import tseslint from "typescript-eslint";
import { describe, expect, it } from "vitest";

const root = fileURLToPath(new URL("../../", import.meta.url));
const eslint = new ESLint({
  cwd: root,
  overrideConfig: tseslint.configs.disableTypeChecked,
});
const R62 = "ADR-0002 rule 1, gf-arch62";
const R63 = "ADR-0002 rule 1, gf-arch63";
const M1 =
  "No call, apply or bind on Date, WeakRef or FinalizationRegistry in src/core; it hides the Date() and construction bans (ADR-0002 rule 1, gf-arch63, NFR-01).";
const M2 =
  "No Date subclass in src/core; its constructor reads the clock under another name (ADR-0002 rule 1, gf-arch63, NFR-01).";
async function lint(code: string, virtualPath: string) {
  const [result] = await eslint.lintText(code, {
    filePath: `${root}${virtualPath}`,
  });
  const messages = result?.messages ?? [];
  expect(messages.filter((m) => m.fatal)).toEqual([]);
  return messages;
}
const policy = [
  "no-restricted-syntax",
  "no-restricted-globals",
  "no-restricted-imports",
  "no-restricted-properties",
];
async function reports(code: string, p: string) {
  return (await lint(code, p))
    .filter((m) => m.ruleId !== null && policy.includes(m.ruleId))
    .map((m) => ({ rule: m.ruleId, message: m.message }));
}
const everyTier = [
  "src/core/book/x.ts",
  "src/core/context/x.mts",
  "src/core/artifacts/x.cts",
  "src/core/model/x.ts",
];
const refused1 = [
  "export const s = Date.call(null);",
  "export const s = Date.apply(null, []);",
  "export const s = Date.bind(null)();",
  "export const d = new (Date.bind(null))();",
  "export const r = (t: object) => new (WeakRef.bind(null))(t);",
  "export const f = new (FinalizationRegistry.bind(null))(() => {});",
  'export const s = Date["call"](null);',
  "export const s = Date[`apply`](null, []);",
  "export const s = Date.call.call(Date, null);",
  "export const s = Date?.call(null);",
  "const b = Date.bind(null);\nexport const d = new b();",
  "export const f = Date.bind;",
  "export const f = WeakRef.call;",
  'export const s = Date?.["bind"](null)();',
  "export const f = FinalizationRegistry.apply;",
  'export const r = new (WeakRef["bind"](null))({});',
  "export const s = (Date).call(null);",
  "export const s = Date.call.bind(Date)(null);",
  "export const f = Date.bind(null, 0);",
  "export const f = [Date.apply][0];",
];
const refused2 = [
  "class D extends Date {}\nexport const d = new D();",
  "export class D extends Date {}",
  "export const C = class extends Date {};",
  "export default class extends Date {}",
  "export class D extends Date {\n  constructor() {\n    super(0);\n  }\n}",
];
const wrapped = [
  "export const s = (Date as any).call(null);",
  "export const f = (WeakRef as any).bind(null);",
  "export class D extends (Date as DateConstructor) {}",
  "export class D extends (Date satisfies DateConstructor) {}",
];
const controls = [
  "export const u = Date.UTC(2020, 0, 1);",
  "export const d = new Date(0);",
  'export const p = Date.parse("2020-01-01");',
  "export const m = Math.max.apply(null, [1, 2]);",
  "export const a = Array.prototype.slice.call([1]);",
  "export const s = Date.prototype.toISOString.call(new Date(0));",
  "const o = { Date: { call: () => 0 } };\nexport const n = o.Date.call();",
  "const call = (x: number) => x;\nexport const n = call(1);",
  'const o = { call: () => 0 };\nconst k = "call";\nexport const n = o[k]();',
  "export const l = Date.length;",
  "export const p = WeakRef.prototype;",
  "export const n = Number.call(null, 1);",
  "export const s = Date.name;",
  "export const t = new Date(0).getTime.call(new Date(0));",
  "export const f = String.bind(null);",
  "export const t = Date.prototype.getTime.apply(new Date(0));",
  "export type T = typeof Date.call;",
  "export const o = { call: Date.UTC };",
  "export class E extends Error {}",
  "export interface I extends Date {}",
  'export class P implements Pick<Date, "getTime"> {\n  getTime(): number {\n    return 0;\n  }\n}',
  "const o = { Date: class {} };\nexport class D extends o.Date {}",
  "export class F {\n  d = new Date(0);\n}",
];
const cross = (texts: string[], paths: string[]) =>
  texts.flatMap((t) => paths.map((p): [string, string] => [t, p]));
const c1 = [
  ...cross(refused1, everyTier).map(([t, p]) => [t, p, M1]),
  ...cross(refused2, everyTier).map(([t, p]) => [t, p, M2]),
];
describe("C1", () => {
  it.each(c1)("%j at %s", async (t, p, m) => {
    expect(await reports(t, p)).toEqual([
      { rule: "no-restricted-syntax", message: m },
    ]);
  });
});
describe("C2", () => {
  it.each([...refused1, ...refused2])("%j at src/cli", async (t) => {
    expect(await reports(t, "src/cli/x.ts")).toEqual([]);
  });
});
describe("C3", () => {
  it.each(cross(wrapped, everyTier))("%j at %s", async (t, p) => {
    const found = await reports(t, p);
    expect(found.map((m) => m.rule)).toEqual(["no-restricted-syntax"]);
    expect(found[0]?.message).toContain(R62);
    expect(found[0]?.message).not.toContain(R63);
  });
});
describe("C4", () => {
  it.each(cross(controls, ["src/core/book/x.ts", "src/core/model/x.ts"]))(
    "%j at %s",
    async (t, p) => {
      expect(await reports(t, p)).toEqual([]);
    },
  );
});

// QE (cap-100-qe): further forms of the same two selectors. Six places: the four
// every-tier paths, the src/core root (tier a only) and codes.ts (tier b contract module).
const qePlaces = [...everyTier, "src/core/x.ts", "src/core/codes.ts"];
const qeRefused1 = [
  "export const s = Date.call?.(null);",
  "export const s = Date?.call?.(null);",
  "export const s = ((Date)).call(null);",
  'export const s = Date[("call")](null);',
  "export const s = Date['apply'](null, []);",
  "export const s = Date.bind(null).call(null);",
  "export const s = (x: []) => Date.apply(null, ...[x]);",
  "export const s = D\\u0061te.call(null);",
  "export const s = Date.c\\u0061ll(null);",
  'export const s = Date["c\\u0061ll"](null);',
  "export const s = Date[`c\\u0061ll`](null);",
  "export const s = Date.call`x`;",
  "export const s = (0, Date.call)(null);",
  "export const s = new Date.call();",
  "export const f = { f: Date.bind(null) };",
  "export const g = Date.bind.bind;",
  "export class X extends Date.bind(null) {}",
  "export class X extends WeakRef.bind(null) {}",
];
const qeRefused2 = [
  "class D extends (Date) {}\nexport const d = new D();",
  "export class D extends Date<number> {}",
  "let C: unknown;\nC = class extends Date {};\nexport { C };",
  "export const o = { C: class extends Date {} };",
  "export class X {\n  static C = class extends Date {};\n}",
  "export abstract class D extends Date {}",
  "export class D extends Date {\n  constructor() {\n    super();\n  }\n}",
  "export class D extends Date {\n  m() {\n    return super.getTime();\n  }\n}",
];
// Already refused by an older entry: exactly that one report, no gf-arch63 one.
const qeOlderOnly: [string, string][] = [
  ["export const s = Date!.call(null);", R62],
  ["export const s = (<any>Date).bind(null);", R62],
  ['export const s = (Date as DateConstructor)["call"](null);', R62],
  ["export class X extends Date! {}", R62],
  [
    "export const s = WeakRef.prototype.deref.call(new WeakRef({}));",
    "ADR-0002 rule 1, gf-arch46",
  ],
];
const qeOlderRule = [
  "export const s = Date.now.call(null);",
  "export const s = (globalThis.Date).call(null);",
  "export class X extends globalThis.Date {}",
];
const qeControls = [
  "export const f = (x: { Date: Function }) => x.Date.call(null);",
  "export const f = (obj: { Date: { bind: () => 0 } }) => obj.Date.bind();",
  "export type T = typeof Date.bind;",
  'export type T = (typeof Date)["call"];',
  "export const f = (d: typeof Date.apply) => d;",
  "export class P implements Date {\n  [Symbol.toPrimitive]: never;\n}",
  "export const o = { call: 1, apply: 2, bind: 3 };",
  "export class C {\n  call() {\n    return 0;\n  }\n}",
  "export function Date2() {}\nexport const s = Date2.call(null);",
  "export enum E { call, apply, bind }",
  'export const s = "Date.call(null)";',
  "export const t = (d: Date) => d.toISOString();",
  "export type R = Date extends object ? 1 : 0;",
  'export const t = "call" in Date;',
  "export const s = Date.toString.call(Date);",
];
describe("QE refused", () => {
  it.each([
    ...cross(qeRefused1, qePlaces).map(([t, p]) => [t, p, M1]),
    ...cross(qeRefused2, qePlaces).map(([t, p]) => [t, p, M2]),
  ])("%j at %s", async (t, p, m) => {
    expect(await reports(t, p)).toEqual([
      { rule: "no-restricted-syntax", message: m },
    ]);
  });
  it.each([...qeRefused1, ...qeRefused2])("%j at src/cli", async (t) => {
    expect(await reports(t, "src/cli/x.ts")).toEqual([]);
  });
});
describe("QE no double report", () => {
  it.each(
    qeOlderOnly.flatMap(([t, tag]) =>
      qePlaces.map((p): [string, string, string] => [t, p, tag]),
    ),
  )("%j at %s", async (t, p, tag) => {
    const found = await reports(t, p);
    expect(found.map((m) => m.rule)).toEqual(["no-restricted-syntax"]);
    expect(found[0]?.message).toContain(tag);
    expect(found[0]?.message).not.toContain(R63);
  });
  it.each(cross(qeOlderRule, qePlaces))("%j at %s", async (t, p) => {
    const found = await reports(t, p);
    expect(found).toHaveLength(1);
    expect(found[0]?.rule).not.toBe("no-restricted-syntax");
  });
});
describe("QE controls", () => {
  it.each(cross(qeControls, ["src/core/book/x.ts", "src/core/model/x.ts"]))(
    "%j at %s",
    async (t, p) => {
      expect(await reports(t, p)).toEqual([]);
    },
  );
});
