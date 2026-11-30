// CAP-106 QE: further direct forms of the gf-arch68 names and new Date with date parts,
// directives that must not silence them, and look-alike controls (ADR-0002 rule 2, gf-arch68).
// Only direct forms are pinned; wrapped, reflective, expression-built and aliased shapes
// are A1-class under the gf-arch68 stopping rule and stay unpinned.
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
const outside = ["src/cli/x.ts", "test/x.test.ts"];
const MR1 =
  "No type-wrapped key in a destructuring pattern in src/core; it hides the clock, randomness, timer and locale bans (ADR-0002 rule 1, gf-arch68, NFR-01).";
const MLOC = (name: string) =>
  `'${name}' is restricted from being used. Locale-dependent; use byCodeUnit or explicit formatting (ADR-0002).`;
const MTZ = (name: string) =>
  `'${name}' is restricted from being used. Host time zone; use the getUTC or setUTC methods, Date.UTC or toISOString (ADR-0002 rule 1, gf-arch68, NFR-01).`;
const MND =
  "new Date with date parts reads the host time zone; use new Date(Date.UTC(...)) (ADR-0002 rule 1, gf-arch68, NFR-01).";
const MDATE = "Date() reads the clock; pass the as-of date in (ADR-0002).";

type Msg = { rule: string; message: string };
const syn = (message: string): Msg => ({
  rule: "no-restricted-syntax",
  message,
});
const prop = (message: string): Msg => ({
  rule: "no-restricted-properties",
  message,
});

const refused: [string, Msg][] = [
  // Direct forms of the R3 names: optional call, template key, optional computed
  // key, parenthesized key, bind, and every destructuring position.
  ["export const f = (d: Date) => d.getHours?.();", prop(MTZ("getHours"))],
  ["export const f = (d: Date) => d[`getHours`]();", prop(MTZ("getHours"))],
  [
    'export const f = (d: Date) => d?.["getTimezoneOffset"]();',
    prop(MTZ("getTimezoneOffset")),
  ],
  [
    'export const f = (d: Date) => d[("toDateString")]();',
    prop(MTZ("toDateString")),
  ],
  [
    "export const f = (d: Date) => d.getFullYear.bind(d);",
    prop(MTZ("getFullYear")),
  ],
  [
    "export const f = (d: Date) => { const { getHours: h } = d; return h.call(d); };",
    prop(MTZ("getHours")),
  ],
  [
    'export const f = (d: Date) => { const { ["setDate"]: s } = d; return s; };',
    prop(MTZ("setDate")),
  ],
  [
    "export const f = ({ setMinutes }: Date) => setMinutes;",
    prop(MTZ("setMinutes")),
  ],
  [
    "export const f = (d: Date) => { let h; ({ getSeconds: h } = d); return h; };",
    prop(MTZ("getSeconds")),
  ],
  [
    "export const f = (d: Date) => d.toTimeString?.();",
    prop(MTZ("toTimeString")),
  ],
  // Intended refusal: the R3 ban matches the name on any object (ADR-0002 gf-arch68, Cost).
  [
    "export class C { getDay(): number { return 1; } next(): number { return this.getDay() + 1; } }",
    prop(MTZ("getDay")),
  ],
  // A directive has no effect in src/core (gf-arch15).
  [
    "// eslint-disable-next-line no-restricted-properties\nexport const f = (d: Date) => d.getHours();",
    prop(MTZ("getHours")),
  ],
  // Direct forms of the R2 names.
  [
    'export const s = "I".toLocaleLowerCase?.();',
    prop(MLOC("toLocaleLowerCase")),
  ],
  [
    'export const s = "i"?.["toLocaleUpperCase"]();',
    prop(MLOC("toLocaleUpperCase")),
  ],
  [
    "export const f = ({ toLocaleUpperCase }: string) => toLocaleUpperCase;",
    prop(MLOC("toLocaleUpperCase")),
  ],
  [
    '// eslint-disable-next-line no-restricted-properties\nexport const s = "I".toLocaleLowerCase();',
    prop(MLOC("toLocaleLowerCase")),
  ],
  // Direct forms of new Date with date parts.
  ["export const f = (y: number, m: number) => new Date(...[y, m]);", syn(MND)],
  ["export const f = (y: number, m: number) => new (Date)(y, m);", syn(MND)],
  ["export const f = (y: number, m: number) => new Date(y, m,);", syn(MND)],
  [
    "export const f = (y: number, m: number) => new Date(y, m).getTime();",
    syn(MND),
  ],
  [
    "export const f = (p: [number, number]) => new Date(...(p as [number, number]));",
    syn(MND),
  ],
  [
    "// eslint-disable-next-line no-restricted-syntax\nexport const d = new Date(2020, 0);",
    syn(MND),
  ],
  // Date called bare with date parts stays the clock ban, not a second message.
  ["export const f = (y: number, m: number) => Date(y, m);", syn(MDATE)],
  // R1 in further pattern positions: a default value, a nested pattern, a parameter.
  [
    'export const f = (o: { a: number }) => { const { ["a" as const]: a = 1 } = o; return a; };',
    syn(MR1),
  ],
  [
    'export const f = (o: { p: { now: () => number } }) => { const { p: { ["now" as const]: n } } = o; return n(); };',
    syn(MR1),
  ],
  [
    'export function f({ ["now" as const]: n }: DateConstructor) { return n(); }',
    syn(MR1),
  ],
  // Intended refusal: the omit idiom with a wrapped key; `{ [k]: _omit, ...rest }` stays allowed.
  [
    "export const f = <T extends object>(o: T, k: string) => { const { [k as keyof T]: _omit, ...rest } = o; return rest; };",
    syn(MR1),
  ],
  [
    '// eslint-disable-next-line no-restricted-syntax\nconst { ["now" as const]: now } = Date; export const n = now();',
    syn(MR1),
  ],
];

const controls = [
  "export class C { getDay(): number { return 1; } }",
  "export interface Cal { getDate(): string; toDateString(): string }",
  'export const o = { getDate: () => "2020-01-01", setHours: 1 };',
  "export type T = { getDate: string };",
  'export function getDate(s: string) { return s; } export const x = getDate("a");',
  "export const toDateString = (d: string) => d;",
  "export const f = (y: number) => new Date(y);",
  "export const f = (d: Date) => new Date(d);",
  "export const f = (iso: string) => new Date(iso);",
  "export const f = (iso: string) => new Date(`${iso}T00:00:00Z`);",
  "export const f = (d: Date) => d.getUTCDay() + d.getUTCMinutes() + d.getUTCSeconds() + d.getUTCMilliseconds();",
  "export const f = (d: Date) => d.setUTCFullYear(2020, 0, 1);",
  "export const n = Date.UTC(2020, 0, 1, 12, 30);",
  "export const f = (d: Date) => d.toISOString().slice(0, 10);",
  'export const s = "I".toLowerCase().toUpperCase();',
  "export const f = <T extends object, K extends keyof T>(o: T, k: K) => { const { [k]: _omit, ...rest } = o; return rest; };",
  "export const f = (o: { a: number }) => { const { a = 1 as number } = o; return a; };",
  "export const f = ({ a }: { a: number } = { a: 1 as number }) => a;",
  'export const f = (m: Map<string, number>) => m.get("a");',
];

describe("CAP-106 QE direct forms refused in src/core", () => {
  it.each(
    refused.flatMap(([t, e]) =>
      core.map((p): [string, string, Msg] => [t, p, e]),
    ),
  )("%j at %s", async (t, p, e) => {
    expect(await reports(t, p)).toEqual([e]);
  });
});
describe("CAP-106 QE direct forms not refused outside src/core", () => {
  it.each(
    refused.flatMap(([t]) => outside.map((p): [string, string] => [t, p])),
  )("%j at %s", async (t, p) => {
    expect(await reports(t, p)).toEqual([]);
  });
});
describe("CAP-106 QE look-alike controls", () => {
  it.each(
    controls.flatMap((t) =>
      [...core, ...outside].map((p): [string, string] => [t, p]),
    ),
  )("%j at %s", async (t, p) => {
    expect(await reports(t, p)).toEqual([]);
  });
});
