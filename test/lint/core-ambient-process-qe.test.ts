// CAP-077 QE (ADR-0002 rule 1 and rule 2, gf-arch46): variants of the ambient-declaration
// ban, the tier (a) process allow-list, G6, G7 and the contract modules that the criteria
// do not name. Several are listed in ADR-0002 gf-arch46 "Measured" but had no case. Every
// case here passes on the gf-arch46 config; the bypasses QE found (import-equals of a
// globalThis member, a type assertion around process, a renamed node:process default
// import, a WeakRef subclass) are reported in the QE note and deliberately not pinned here.
// Harness as core-ambient-process.test.ts: the real eslint.config.js, a virtual path, the
// type-aware layer off, no fatal message, then the named rule id and tag.
import { fileURLToPath } from "node:url";
import { ESLint } from "eslint";
import tseslint from "typescript-eslint";
import { describe, expect, it } from "vitest";

const root = fileURLToPath(new URL("../../", import.meta.url));
const eslint = new ESLint({
  cwd: root,
  overrideConfig: tseslint.configs.disableTypeChecked,
});

const R2T = "ADR-0002 rule 2, gf-arch46";
const R1T = "ADR-0002 rule 1, gf-arch46";
const syntax = ["no-restricted-syntax"];
const syntaxOrProperties = ["no-restricted-syntax", "no-restricted-properties"];

async function reports(
  code: string,
  virtualPath: string,
  rules: string[],
  tag = "",
) {
  const [result] = await eslint.lintText(code, {
    filePath: `${root}${virtualPath}`,
  });
  const messages = result?.messages ?? [];
  expect(messages.filter((m) => m.fatal)).toEqual([]);
  return messages
    .filter((m) => m.ruleId !== null && rules.includes(m.ruleId))
    .filter((m) => m.message.includes(tag))
    .map((m) => ({ rule: m.ruleId, message: m.message }));
}

const cross = (
  forms: [string, string][],
  paths: string[],
): [string, string, string][] =>
  forms.flatMap(([form, code]) =>
    paths.map((path): [string, string, string] => [form, path, code]),
  );

describe("CAP-077 QE: further ambient declaration forms are refused", () => {
  const forms: [string, string][] = [
    ["declare module shorthand", 'declare module "node:http";'],
    ["declare module with an identifier", "declare module Foo {}"],
    ["declare namespace A.B", "declare namespace A.B {}"],
    ["export declare let", "export declare let a: number;"],
    ["export declare var", "export declare var a: number;"],
    ["export declare enum", "export declare enum E { A }"],
    ["export declare const enum", "export declare const enum E { A }"],
    ["export declare namespace", "export declare namespace N {}"],
    ["export declare abstract class", "export declare abstract class C {}"],
    [
      "declare global with a var, then a read",
      "declare global { var File: { lastModified: number } }\nexport const t = File.lastModified;",
    ],
    [
      "declare const inside a namespace",
      "export namespace N { declare const File: { lastModified: number }; export const t = File.lastModified; }",
    ],
    [
      "export declare function inside a namespace",
      "export namespace N { export declare function setTimeout(f: () => void): void; setTimeout(() => {}); }",
    ],
  ];
  const paths = [
    "src/core/book/x.ts",
    "src/core/model/x.ts",
    "src/core/context/x.mts",
    "src/core/artifacts/x.cts",
    "src/core/x.ts",
  ];

  it.each(cross(forms, paths))(
    "refuses %s in %s",
    async (_form, path, code) => {
      const found = await reports(code, path, syntax, R2T);
      expect(found.length, JSON.stringify(found)).toBeGreaterThan(0);
    },
  );
});

describe("CAP-077 QE: the contract modules keep the coreSyntax gf-arch46 entries", () => {
  const contract = ["src/core/codes.ts", "src/core/result.ts"];

  it.each(contract)("refuses an ambient declaration in %s", async (path) => {
    const code =
      "declare const process: { env: unknown };\nexport const a = process.env;";
    const found = await reports(code, path, syntax, R2T);
    expect(found.length, JSON.stringify(found)).toBeGreaterThan(0);
  });

  it.each(
    cross(
      [
        ["new WeakRef", "export const a = new WeakRef({});"],
        ["import.meta.url", "export const a = import.meta.url;"],
      ],
      contract,
    ),
  )("refuses %s in %s", async (_form, path, code) => {
    const found = await reports(code, path, syntax, R1T);
    expect(found.length, JSON.stringify(found)).toBeGreaterThan(0);
  });

  it.each(contract)(
    "gives process.pid in %s no processSyntax report (no double report)",
    async (path) => {
      const code = "export const a = process.pid;";
      expect(await reports(code, path, syntax, "gf-arch46")).toEqual([]);
      const globals = await reports(code, path, ["no-restricted-globals"]);
      expect(globals.length, JSON.stringify(globals)).toBeGreaterThan(0);
    },
  );
});

describe("CAP-077 QE: further tier (a) process forms are refused", () => {
  const forms: [string, string][] = [
    ['process["env"]', 'export const a = process["env"];'],
    ["process[`env`]", "export const a = process[`env`];"],
    ['process?.["pid"]', 'export const a = process?.["pid"];'],
    ["process?.env", "export const a = process?.env;"],
    ["typeof process.env as a value", "export const t = typeof process.env;"],
    [
      "a renamed destructuring",
      "const { env: e } = process;\nexport const a = e;",
    ],
    [
      "a rest destructuring",
      "const { ...rest } = process;\nexport const a = rest;",
    ],
    [
      "a nested destructuring",
      "const { report: { getReport } } = process;\nexport const a = getReport;",
    ],
    [
      "a parameter default",
      "export function f({ pid } = process) { return pid; }",
    ],
    [
      "an arrow parameter default",
      "export const f = ({ pid } = process) => pid;",
    ],
    [
      "a renamed assignment destructuring",
      "let e: unknown;\n({ env: e } = process);\nexport const a = e;",
    ],
  ];

  it.each(cross(forms, ["src/core/book/x.ts", "src/core/positions/x.ts"]))(
    "refuses %s in %s",
    async (_form, path, code) => {
      const found = await reports(code, path, syntax, R2T);
      expect(found.length, JSON.stringify(found)).toBeGreaterThan(0);
    },
  );

  it.each(forms)("does not refuse %s in src/cli", async (_form, code) => {
    expect(await reports(code, "src/cli/x.ts", syntax, R2T)).toEqual([]);
  });

  it("still refuses globalThis.process in tier (a)", async () => {
    const found = await reports(
      "export const a = globalThis.process.pid;",
      "src/core/book/x.ts",
      ["no-restricted-globals"],
    );
    expect(found.length, JSON.stringify(found)).toBeGreaterThan(0);
  });
});

describe("CAP-077 QE: names that are not process member reads stay allowed", () => {
  const allowed: [string, string][] = [
    ["typeof process.env in a type", "export type E = typeof process.env;"],
    [
      "an object key and member named process",
      "export const o = { process: 1 };\nexport const a = o.process;",
    ],
    [
      "an interface key named process",
      "export interface I { process: number }",
    ],
    [
      "process.kill through the default import",
      'import process from "node:process";\nprocess.kill(1, 0);',
    ],
  ];

  it.each(cross(allowed, ["src/core/book/x.ts", "src/core/x.ts"]))(
    "allows %s in %s",
    async (_name, path, code) => {
      const found = await reports(code, path, [
        "no-restricted-syntax",
        "no-restricted-globals",
        "no-restricted-imports",
        "no-undef",
      ]);
      expect(found, JSON.stringify(found)).toEqual([]);
    },
  );
});

describe("CAP-077 QE: further G7 and G6 forms are refused", () => {
  const forms: [string, string][] = [
    ["new (WeakRef)", "export const a = new (WeakRef)({});"],
    ["new WeakRef<object>", "export const a = new WeakRef<object>({});"],
    ['Atomics["wait"]', 'export const a = Atomics["wait"];'],
    ["Atomics[`waitAsync`]", "export const a = Atomics[`waitAsync`];"],
    ["Atomics?.wait", "export const a = Atomics?.wait;"],
    [
      "const { wait } = Atomics",
      "const { wait } = Atomics;\nexport const a = wait;",
    ],
    [
      "const { waitAsync: w } = Atomics",
      "const { waitAsync: w } = Atomics;\nexport const a = w;",
    ],
    ["const m = import.meta", "const m = import.meta;\nexport const a = m;"],
    ["import.meta.main", "export const a = import.meta.main;"],
    [
      "const { dirname } = import.meta",
      "const { dirname } = import.meta;\nexport const a = dirname;",
    ],
  ];

  it.each(cross(forms, ["src/core/book/x.ts", "src/core/model/x.ts"]))(
    "refuses %s in %s",
    async (_form, path, code) => {
      const found = await reports(code, path, syntaxOrProperties, R1T);
      expect(found.length, JSON.stringify(found)).toBeGreaterThan(0);
    },
  );

  it("refuses import.meta in a .cts file", async () => {
    const found = await reports(
      "export const a = import.meta.url;",
      "src/core/x.cts",
      syntax,
      R1T,
    );
    expect(found.length, JSON.stringify(found)).toBeGreaterThan(0);
  });

  const allowed: [string, string][] = [
    [
      "FinalizationRegistry.prototype",
      'export const a = Reflect.get(FinalizationRegistry.prototype, "unregister");',
    ],
    ["a WeakRef type", "export let a: WeakRef<object> | undefined;"],
    ["Atomics.notify", "export const a = Atomics.notify;"],
  ];

  it.each(cross(allowed, ["src/core/book/x.ts", "src/core/model/x.ts"]))(
    "allows %s in %s",
    async (_name, path, code) => {
      const found = await reports(code, path, [
        ...syntaxOrProperties,
        "no-restricted-globals",
        "no-undef",
      ]);
      expect(found, JSON.stringify(found)).toEqual([]);
    },
  );
});
