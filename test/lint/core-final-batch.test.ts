// CAP-106: no type-wrapped destructuring key, toLocaleLowerCase and toLocaleUpperCase banned, no host-time-zone Date method or new Date with date parts (ADR-0002, gf-arch68).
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
const eight = [...core, "src/cli/x.ts"];
const MR1 =
  "No type-wrapped key in a destructuring pattern in src/core; it hides the clock, randomness, timer and locale bans (ADR-0002 rule 1, gf-arch68, NFR-01).";
const MLOC = (name: string) =>
  `'${name}' is restricted from being used. Locale-dependent; use byCodeUnit or explicit formatting (ADR-0002).`;
const M66 =
  "No type-wrapped key on Date, Math, Atomics, WeakRef or FinalizationRegistry, and no type-wrapped locale method key, in src/core; it hides the clock, randomness, timer, call and locale bans (ADR-0002 rule 1, gf-arch66, NFR-01).";
const MTZ = (name: string) =>
  `'${name}' is restricted from being used. Host time zone; use the getUTC or setUTC methods, Date.UTC or toISOString (ADR-0002 rule 1, gf-arch68, NFR-01).`;
const MND =
  "new Date with date parts reads the host time zone; use new Date(Date.UTC(...)) (ADR-0002 rule 1, gf-arch68, NFR-01).";

type Msg = { rule: string; message: string };
type Case = [kind: string, text: string, expected: Msg];
const syn = (message: string): Msg => ({
  rule: "no-restricted-syntax",
  message,
});
const prop = (message: string): Msg => ({
  rule: "no-restricted-properties",
  message,
});

const r1: Case[] = [
  [
    "refused",
    'const { ["now" as const]: now } = Date; export const n = now();',
    syn(MR1),
  ],
  [
    "refused",
    'const { ["random" satisfies "random"]: r } = Math; export const n = r();',
    syn(MR1),
  ],
  [
    "refused",
    'const { [<const>"now"]: c } = Date; export const n = c();',
    syn(MR1),
  ],
  ["refused", "const { [`now`!]: c } = Date; export const n = c();", syn(MR1)],
  [
    "refused",
    'const { ["wait" as const]: w } = Atomics; export const f = w;',
    syn(MR1),
  ],
  [
    "refused",
    'export const f = ({ ["now" as const]: n } = Date) => n();',
    syn(MR1),
  ],
  [
    "refused",
    'export function f(): number { let r: () => number; ({ ["random" as const]: r } = Math); return r(); }',
    syn(MR1),
  ],
  [
    "refused",
    'const { ["localeCompare" as const]: lc } = "a"; export const n = lc.call("ä", "z");',
    syn(MR1),
  ],
  [
    "refused",
    'export const f = (n: number) => { const { ["toLocaleString" as const]: t } = n; return t.call(n); };',
    syn(MR1),
  ],
  [
    "refused",
    'export const f = (d: Date) => { const { ["toLocaleTimeString" satisfies string]: t } = d; return t.call(d); };',
    syn(MR1),
  ],
  [
    "refused",
    'const { [("now" as const) satisfies "now"]: now } = Date; export const n = now();',
    syn(MR1),
  ],
  [
    "intended refusal",
    'export function f(rows: { a: number }[], k: "a") { let s = 0; for (const { [k as "a"]: v } of rows) s += v; return s; }',
    syn(MR1),
  ],
  [
    "intended refusal",
    'export const f = (o: { a: number }) => { const { ["a" as const]: a } = o; return a; };',
    syn(MR1),
  ],
  [
    "refused",
    'const { ["toLocaleLowerCase" as const]: l } = "İ"; export const s = l.call("İ");',
    syn(MR1),
  ],
  [
    "refused",
    'export const f = (d: Date) => { const { ["getHours" as const]: h } = d; return h.call(d); };',
    syn(MR1),
  ],
];
const r2: Case[] = [
  [
    "refused",
    'export const s = "İ".toLocaleLowerCase();',
    prop(MLOC("toLocaleLowerCase")),
  ],
  [
    "refused",
    'export const s = "i".toLocaleUpperCase();',
    prop(MLOC("toLocaleUpperCase")),
  ],
  [
    "refused",
    "export const f = (s: string) => s?.toLocaleLowerCase();",
    prop(MLOC("toLocaleLowerCase")),
  ],
  [
    "refused",
    'export const s = "İ"["toLocaleLowerCase"]();',
    prop(MLOC("toLocaleLowerCase")),
  ],
  [
    "refused",
    'export const s = "i"[`toLocaleUpperCase`]();',
    prop(MLOC("toLocaleUpperCase")),
  ],
  [
    "intended refusal",
    'export const s = "İ".toLocaleLowerCase("tr");',
    prop(MLOC("toLocaleLowerCase")),
  ],
  [
    "refused",
    'export const { toLocaleLowerCase } = "İ";',
    prop(MLOC("toLocaleLowerCase")),
  ],
  [
    "refused",
    'export const s = String.prototype.toLocaleUpperCase.call("i");',
    prop(MLOC("toLocaleUpperCase")),
  ],
];
const r2w: Case[] = [
  [
    "refused",
    'export const s = "i"["toLocaleUpperCase" as const]();',
    syn(M66),
  ],
  [
    "refused",
    'export const s = "İ"[`toLocaleLowerCase` satisfies string]();',
    syn(M66),
  ],
  [
    "refused",
    'export const s = "İ"[("toLocaleLowerCase" as const) satisfies "toLocaleLowerCase"]();',
    syn(M66),
  ],
];
const tz = (t: string, name: string): Case => ["refused", t, prop(MTZ(name))];
const r3: Case[] = [
  tz("export const f = (d: Date) => d.getFullYear();", "getFullYear"),
  tz("export const f = (d: Date) => d.getYear();", "getYear"),
  tz("export const f = (d: Date) => d.getMonth();", "getMonth"),
  tz("export const f = (d: Date) => d.getDate();", "getDate"),
  tz("export const f = (d: Date) => d.getDay();", "getDay"),
  tz("export const f = (d: Date) => d.getHours();", "getHours"),
  tz("export const f = (d: Date) => d.getMinutes();", "getMinutes"),
  tz("export const f = (d: Date) => d.getSeconds();", "getSeconds"),
  tz("export const n = new Date(0).getTimezoneOffset();", "getTimezoneOffset"),
  tz("export const f = (d: Date) => d.setFullYear(2020);", "setFullYear"),
  tz("export const f = (d: Date) => d.setYear(2020);", "setYear"),
  tz("export const f = (d: Date) => d.setMonth(0);", "setMonth"),
  tz("export const f = (d: Date) => d.setDate(1);", "setDate"),
  tz("export const f = (d: Date) => d.setHours(0);", "setHours"),
  tz("export const f = (d: Date) => d.setMinutes(0);", "setMinutes"),
  tz("export const f = (d: Date) => d.setSeconds(0);", "setSeconds"),
  tz("export const s = new Date(0).toDateString();", "toDateString"),
  tz("export const s = new Date(0).toTimeString();", "toTimeString"),
  tz('export const f = (d: Date) => d["getMonth"]();', "getMonth"),
  tz("export const f = (d: Date) => d?.getHours();", "getHours"),
  tz(
    "export const f = (d: Date) => { const { getDay } = d; return getDay; };",
    "getDay",
  ),
  tz(
    "export const f = (d: Date) => Date.prototype.getHours.call(d);",
    "getHours",
  ),
];
const r3n: Case[] = [
  ["refused", "export const d = new Date(2020, 0, 1);", syn(MND)],
  ["refused", "export const d = new Date(2020, 0);", syn(MND)],
  ["refused", "export const f = (p: [number]) => new Date(...p);", syn(MND)],
  [
    "refused",
    "export const f = (p: number[]) => new Date(2020, ...p);",
    syn(MND),
  ],
];
const controls = [
  'export const s = "A".toLowerCase();',
  'export const s = "a".toUpperCase();',
  "export const f = (d: Date) => d.getUTCFullYear();",
  "export const f = (d: Date) => d.getUTCMonth();",
  "export const f = (d: Date) => d.getUTCDate();",
  "export const f = (d: Date) => d.getUTCDay();",
  "export const f = (d: Date) => d.getUTCHours();",
  "export const f = (d: Date) => d.setUTCHours(0);",
  "export const f = (d: Date) => d.setUTCDate(1);",
  "export const s = new Date(0).toISOString();",
  "export const s = new Date(0).toUTCString();",
  "export const s = new Date(0).toJSON();",
  "export const n = Date.UTC(2020, 0, 1);",
  "export const d = new Date(0);",
  "export const d = new Date(Date.UTC(2020, 0, 1));",
  'export const d = new Date("2020-01-01");',
  "export const f = (d: Date) => d.getTime();",
  "export const f = (d: Date) => d.valueOf();",
  "export const f = (d: Date) => d.getMilliseconds();",
  "export const f = (d: Date) => d.setMilliseconds(0);",
  "export const f = (o: { a: number }) => { const { a } = o; return a; };",
  "export const f = (o: Record<string, number>, k: string) => { const { [k]: v } = o; return v; };",
  'export const f = (o: { a: number }) => { const { ["a"]: a } = o; return a; };',
  "export const f = ({ a }: { a: number }) => a;",
  "export const [x] = [1 as number];",
  'export const o = { ["a" as const]: 1 };',
  "export const n = Math.floor(1.5);",
];
const groups: [string, Case[]][] = [
  ["C1 R1 wrapped destructuring key", r1],
  ["C2 R2 locale names", r2],
  ["C3 R2 wrapped locale key", r2w],
  ["C4 R3 local-time Date methods", r3],
  ["C5 R3 new Date with date parts", r3n],
];
for (const [name, cases] of groups) {
  describe(name, () => {
    it.each(
      cases.flatMap(([k, t, e]) =>
        core.map((p): [string, string, string, Msg] => [k, t, p, e]),
      ),
    )("%s %j at %s", async (_k, t, p, e) => {
      expect(await reports(t, p)).toEqual([e]);
    });
  });
}
describe("C6 not in src/cli", () => {
  it.each(groups.flatMap(([, cases]) => cases.map(([, t]) => t)))(
    "%j at src/cli",
    async (t) => {
      expect(await reports(t, "src/cli/x.ts")).toEqual([]);
    },
  );
});
describe("C7 allowed controls", () => {
  it.each(controls.flatMap((t) => eight.map((p): [string, string] => [t, p])))(
    "%j at %s",
    async (t, p) => {
      expect(await reports(t, p)).toEqual([]);
    },
  );
});
