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
