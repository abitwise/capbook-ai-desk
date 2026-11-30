// CAP-101: no type-wrapped key on Date, Math, Atomics, WeakRef or FinalizationRegistry, no type-wrapped locale method key, and toLocaleTimeString banned (ADR-0002, gf-arch66).
import { fileURLToPath } from "node:url";
import { ESLint } from "eslint";
import tseslint from "typescript-eslint";
import { describe, expect, it } from "vitest";

const root = fileURLToPath(new URL("../../", import.meta.url));
const eslint = new ESLint({
  cwd: root,
  overrideConfig: tseslint.configs.disableTypeChecked,
});
const M66 =
  "No type-wrapped key on Date, Math, Atomics, WeakRef or FinalizationRegistry, and no type-wrapped locale method key, in src/core; it hides the clock, randomness, timer, call and locale bans (ADR-0002 rule 1, gf-arch66, NFR-01).";
const MLT =
  "'toLocaleTimeString' is restricted from being used. Locale-dependent; use byCodeUnit or explicit formatting (ADR-0002).";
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
const core = [
  "src/core/book/x.ts",
  "src/core/positions/x.ts",
  "src/core/x.ts",
  "src/core/context/x.mts",
  "src/core/artifacts/x.cts",
  "src/core/codes.ts",
  "src/core/model/x.ts",
];
const eight = [...core, "src/cli/x.ts"];
const refused = [
  'export const s = Date["call" as const](null);',
  'export const s = Date["call" satisfies "call"](null);',
  'export const s = Date[<const>"call"](null);',
  "export const s = Date[`apply` as const](null, []);",
  'export const d = new (Date["bind" as const](null))();',
  'export const r = (t: object) => new (WeakRef["bind" as const](null))(t);',
  "export const f = FinalizationRegistry[`bind` as const];",
  'export const f = WeakRef["call" as const];',
  'export const s = Date?.["call" as const](null);',
  'export const s = Date[("call" as const) satisfies "call"](null);',
  'export const s = Date["call"!](null);',
  'export const s = Date[(("call" as const) satisfies "call") satisfies "call"](null);',
  'export const n = Date["now" as const]();',
  'export const n = Date["now" satisfies "now"]();',
  'export const n = Date[<const>"now"]();',
  'export const n = Math["random" as const]();',
  "export const n = Math[`random` as const]();",
  'export const n = Math?.["random" as const]();',
  'export const f = Atomics["wait" as const];',
  'export const f = Atomics["waitAsync" satisfies "waitAsync"];',
  'export const n = Math["sin" as const](1);',
  'export const n = Math[("random" as const) as "random"]();',
  'export const n = "a"["localeCompare" as const]("b");',
  'export const n = "a"[`localeCompare` as const]("b");',
  'export const f = (s: string) => s?.["localeCompare" as const]("b");',
  'export const s = new Date(0)["toLocaleString" as const]();',
  'export const s = new Date(0)["toLocaleDateString" as const]();',
  'export const f = (n: number) => n["toLocaleString" satisfies "toLocaleString"]();',
  'export const f = (n: number) => n[<const>"toLocaleString"]();',
  'export const n = "a"[("localeCompare" as const) satisfies "localeCompare"]("b");',
  'export const n = "a"[(`localeCompare` as const) satisfies "localeCompare"]("b");',
  'export const n = "a"[(("localeCompare" as const) satisfies "localeCompare") satisfies "localeCompare"]("b");',
  'export const n = "a"["localeCompare"!]("b");',
  'export const n = Math["max" as const](1, 2);',
  'export const u = Date["UTC" as const](2020, 0, 1);',
  'export const p = WeakRef["prototype" as const];',
  'export const f = (k: "max" | "min") => Math[k as "max"](1, 2);',
  'export const s = new Date(0)["toLocaleTimeString" as const]();',
  'export const s = new Date(0)[`toLocaleTimeString` satisfies "toLocaleTimeString"]();',
  'export const s = Date["toLocaleString" as const]();',
  'export const s = Math[("toLocaleString" as const) satisfies "toLocaleString"]();',
  'export const c = ("localeCompare" as const)[0 as number];',
  'export const f = (o: Record<string, () => number>) => o["localeCompare" as string]!();',
];
const intended = new Set([34, 35, 36, 37, 42, 43]);
const timeTexts = [
  "export const s = new Date(0).toLocaleTimeString();",
  "export const s = new Date(0)?.toLocaleTimeString();",
  'export const s = new Date(0)["toLocaleTimeString"]();',
];
const controls = [
  'export const n = Math["max"](1, 2);',
  'export const u = Date["UTC"](2020, 0, 1);',
  'const k = "max" as const;\nexport const n = Math[k](1, 2);',
  "const o = { a: 1 };\nexport const f = (k: string) => o[k as keyof typeof o];",
  "export const f = (a: number[], i?: number) => a[i!];",
  'const o = { a: 1 };\nexport const n = o["a" as const];',
  "export const f = (a: number[]) => a[0 as number];",
  'export const o = { ["a" as const]: 1 };',
  'export const c = { a: "x" } as const satisfies Record<string, string>;',
  'export type M = (typeof Math)["max"];',
  "export const n = Math.floor(1.5);",
  "export const d = new Date(0);",
  'export const f = (x: string) => x["length" as const];',
  'export const f = (x: unknown, k: string) => (x as Record<string, number>)[k as "a"];',
  'export const g = (f: (s: string) => number[], k: number) => f("localeCompare")[k as 0];',
  'const k = "localeCompare" as const;\nexport const n = "a"[k]("b");',
  'export const o = { m: "toLocaleString" as const };',
  'export const f = (s: string, k: "localeCompare") => s[k as "localeCompare"]("b");',
  "export const s = new Date(0).toISOString();",
  'export const s = "i".toLocaleUpperCase();',
  'export const s = Date[`ca${"ll"}`](null);',
  'export const n = Date[`n${"ow"}`]();',
  'export const n = Math[`rand${"om"}`]();',
  'export const n = "a"[`locale${"Compare"}`]("b");',
  'export const f = (c: boolean) => Date[c ? "call" : "call"](null);',
  'export const f = (c: boolean) => "a"[c ? "localeCompare" : "localeCompare"]("b");',
];
const cross = (texts: string[], paths: string[]) =>
  texts.flatMap((t) => paths.map((p): [string, string] => [t, p]));
const c1 = refused.flatMap((t, i) =>
  core.map((p): [string, string, string] => [
    intended.has(i + 1) ? "intended refusal" : "refused",
    t,
    p,
  ]),
);
describe("C1", () => {
  it.each(c1)("%s %j at %s", async (_k, t, p) => {
    expect(await reports(t, p)).toEqual([
      { rule: "no-restricted-syntax", message: M66 },
    ]);
  });
});
describe("C2", () => {
  it.each(cross(timeTexts, core))("%j at %s", async (t, p) => {
    expect(await reports(t, p)).toEqual([
      { rule: "no-restricted-properties", message: MLT },
    ]);
  });
});
describe("C3", () => {
  it.each([...refused, ...timeTexts])("%j at src/cli", async (t) => {
    expect(await reports(t, "src/cli/x.ts")).toEqual([]);
  });
});
describe("C5", () => {
  it.each(cross(controls, eight))("%j at %s", async (t, p) => {
    expect(await reports(t, p)).toEqual([]);
  });
});

// QE (cap-101-qe): further wrapper shapes, receivers and keys, measured on the branch config.
const qeRefused = [
  'export const n = Date?.["now" as const]?.();',
  'export const n = Date[<"now">"now"]();',
  'export const n = Date["now"!]();',
  "export const n = Date[`now`!]();",
  'export const n = Math[`random` satisfies "random"]();',
  'export const n = Date[<const>("now"! as "now") satisfies "now"]();',
  'export const n = Math[((<"random">("random")!) satisfies "random")!]();',
  "export const n = Math[0 as never];",
  'export const n = Math[("ran" + "dom") as "random"]();',
  'export const n = Date["\\u006eow" as const]();',
  'export const n = "a"["\\u006cocaleCompare" as const]("b");',
  'export const n = "a"[`localeCompare`!]("b");',
  'export const n = "a"[<"localeCompare">`localeCompare`]("b");',
  'export const n = (x: any) => (x as any)["localeCompare" as const]("b");',
  'export const n = (x: any) => (<any>x)["toLocaleTimeString" satisfies string]();',
  'export const n = (x: any) => x!["toLocaleTimeString"!]();',
  'export const s = Date.prototype["toLocaleTimeString" as const].call(new Date(0));',
  'export const n = Date["now" as const]["call" as const](null);',
  'export const s = Date["call" as const]["call" as const](Date, null);',
  'export class X extends Date["bind" as const](null) {}',
  'export const n = Atomics["wait" as const](new Int32Array(new SharedArrayBuffer(4)), 0, 0, 0);',
  'export const f = (labels: Record<"toLocaleString" | "x", string>) => labels["toLocaleString" as const];',
];
const qeTimeOnly = [
  "export const s = Date.prototype.toLocaleTimeString.call(new Date(0));",
  "export const f = (d: Date) => { const { toLocaleTimeString } = d; return toLocaleTimeString; };",
  'export const f = (d: Date) => { const { ["toLocaleTimeString"]: t } = d; return t; };',
  "export const f = (x: any) => (x as any).toLocaleTimeString();",
  'export const s = (d: Date) => d.toLocaleTimeString["call" as const](d);',
];
const M62 =
  "No type-wrapped Date, Math, Atomics, WeakRef or FinalizationRegistry in src/core; it hides the clock, randomness, timer and GC bans (ADR-0002 rule 1, gf-arch62, NFR-01).";
const MNOW =
  "'Date.now' is restricted from being used. Clock, randomness, env, argv and cwd are read only in src/cli and passed in (ADR-0002).";
const qeOlderOnly: [string, string, string][] = [
  [
    'export const n = (Date as any)["now" as const]();',
    "no-restricted-syntax",
    M62,
  ],
  [
    'export const n = (Math as Math)["random" as const]();',
    "no-restricted-syntax",
    M62,
  ],
  ['export const n = Date[("now")]();', "no-restricted-properties", MNOW],
];
const qeControls = [
  "export interface T { a: number; b: string }\nexport const f = (o: T, k: string) => o[k as keyof T];",
  'export enum E { A = 1, B = 2 }\nexport const n = E["A" as const];',
  "export enum E { A = 1, B = 2 }\nexport const s = E[1 as E];",
  "export const f = (t: readonly [number, string]) => t[0 as 0];",
  "export const f = (t: readonly [number, string]) => t[1 satisfies 1];",
  "export const f = (o: Record<string, number>, k?: string) => o[k!];",
  "export const f = (a: string[], i: number) => a[<number>i];",
  'export const KINDS = ["localeCompare", "other"] as const;\nexport const g = (i: number) => KINDS[i as 0];',
  'export const g = (o: Record<string, number>) => o["toLocaleStringX" as const];',
  'export const g = (o: Record<string, number>) => o["xlocaleCompare" as const];',
  'export type K = (typeof Date)["now" & keyof DateConstructor];',
];
describe("QE refused, exactly one gf-arch66 report", () => {
  it.each(cross(qeRefused, core))("%j at %s", async (t, p) => {
    expect(await reports(t, p)).toEqual([
      { rule: "no-restricted-syntax", message: M66 },
    ]);
  });
});
describe("QE toLocaleTimeString, exactly one locale report", () => {
  it.each(cross(qeTimeOnly, core))("%j at %s", async (t, p) => {
    expect(await reports(t, p)).toEqual([
      { rule: "no-restricted-properties", message: MLT },
    ]);
  });
});
describe("QE older entry only, no gf-arch66 report", () => {
  it.each(
    qeOlderOnly.flatMap(([t, rule, message]) =>
      core.map((p): [string, string, string, string] => [t, p, rule, message]),
    ),
  )("%j at %s", async (t, p, rule, message) => {
    expect(await reports(t, p)).toEqual([{ rule, message }]);
  });
});
describe("QE src/cli negatives", () => {
  it.each([...qeRefused, ...qeTimeOnly, ...qeOlderOnly.map(([t]) => t)])(
    "%j at src/cli",
    async (t) => {
      expect(await reports(t, "src/cli/x.ts")).toEqual([]);
    },
  );
});
describe("QE controls", () => {
  it.each(cross(qeControls, eight))("%j at %s", async (t, p) => {
    expect(await reports(t, p)).toEqual([]);
  });
});
