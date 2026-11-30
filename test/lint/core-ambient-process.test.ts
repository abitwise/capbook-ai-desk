// CAP-077 lint cases for ADR-0002 rule 2 and rule 1 (gf-arch46): no ambient
// declarations in src/core, the tier (a) `process` property allow-list (`kill` only),
// the G7 construction bans, `import.meta`, and the contract modules in tier (b).
// Same mechanics as determinism-breadth.test.ts: the real eslint.config.js, a virtual
// path under src/, and only the type-aware layer switched off. Every case first asserts
// that no message is fatal, so a text that fails to parse cannot pass a "gives none" case.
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
const syntaxOrProperties = ["no-restricted-syntax", "no-restricted-properties"];

describe("CAP-077 criterion 2: ambient declarations", () => {
  const forms: [string, string][] = [
    ["declare const", "declare const File: unknown;"],
    ["declare let", "declare let a: number;"],
    ["declare var", "declare var b: number;"],
    ["declare function", "declare function f(): void;"],
    ["declare class", "declare class C {}"],
    ["declare abstract class", "declare abstract class D {}"],
    ["declare enum", "declare enum E { A }"],
    ["declare const enum", "declare const enum F { A }"],
    ["declare module", 'declare module "node:http" {}'],
    ["declare global", "declare global {}\nexport {};"],
    ["declare namespace", "declare namespace N {}"],
    ["export declare const", "export declare const g: number;"],
    ["export declare function", "export declare function h(): void;"],
    ["export declare class", "export declare class I {}"],
  ];
  const paths = [
    "src/core/book/x.ts",
    "src/core/model/x.ts",
    "src/core/context/x.mts",
    "src/core/artifacts/x.cts",
    "src/core/x.ts",
  ];
  const refused = forms.flatMap(([form, code]) =>
    paths.map((path): [string, string, string] => [form, path, code]),
  );

  it.each(refused)("refuses %s in %s", async (_form, path, code) => {
    const found = await reports(code, path, syntax, R2T);
    expect(found.length, JSON.stringify(found)).toBeGreaterThan(0);
  });

  it.each(forms)("does not refuse %s in src/cli", async (_form, code) => {
    expect(await reports(code, "src/cli/x.ts", syntax, R2T)).toEqual([]);
  });
});

describe("CAP-077 criterion 3: forms that are not ambient declarations", () => {
  const allowed: [string, string][] = [
    [
      "overload signatures with an implementation",
      "export function f(a: string): string;\nexport function f(a: number): number;\nexport function f(a: unknown): unknown { return a; }",
    ],
    ["a class declare field", "export class C { declare x: number; }"],
    ["an interface", "export interface I { a: number; }"],
    ["an enum", "export enum E { A }"],
    ["a const enum", "export const enum F { A }"],
  ];

  it.each(allowed)("does not refuse %s", async (_name, code) => {
    expect(await reports(code, "src/core/model/x.ts", syntax)).toEqual([]);
  });
});

describe("CAP-077 criterion 4: process properties are not double reported", () => {
  it.each(["src/core/model/x.ts", "src/core/context/x.mts"])(
    "process.pid in %s gives the process global ban only",
    async (path) => {
      const code = "export const p = process.pid;";
      const globals = await reports(code, path, ["no-restricted-globals"]);
      expect(
        globals.some((g) => g.message.includes("process")),
        JSON.stringify(globals),
      ).toBe(true);
      expect(await reports(code, path, syntax, "gf-arch46")).toEqual([]);
    },
  );
});

describe("CAP-077 criterion 5: tier (a) process allow-list", () => {
  const forms: [string, string][] = [
    [
      "process.report.getReport()",
      "export const a = process.report.getReport();",
    ],
    ["process.stdin", "export const a = process.stdin;"],
    ["process.cpuUsage()", "export const a = process.cpuUsage();"],
    ["process.resourceUsage()", "export const a = process.resourceUsage();"],
    ["process.execve()", 'process.execve("/bin/true");'],
    ["process.loadEnvFile()", "process.loadEnvFile();"],
    ["process.chdir()", 'process.chdir("/");'],
    ["process.exit()", "process.exit(1);"],
    ["process.pid", "export const a = process.pid;"],
    ["process.nextTick()", "process.nextTick(() => {});"],
    ["process.exitCode = 1", "process.exitCode = 1;"],
    ["process?.pid", "export const a = process?.pid;"],
    ['process["pid"]', 'export const a = process["pid"];'],
    ['process["kill"]()', 'process["kill"](1, 0);'],
    ["process[k]", 'const k = "pid";\nexport const a = process[k];'],
    [
      "const { pid } = process",
      "const { pid } = process;\nexport const a = pid;",
    ],
    [
      "const { kill } = process",
      "const { kill } = process;\nexport const a = kill;",
    ],
    [
      "({ pid } = process)",
      "let pid: unknown;\n({ pid } = process);\nexport const a = pid;",
    ],
    [
      "process.pid after import",
      'import process from "node:process";\nexport const a = process.pid;',
    ],
  ];
  const refused = forms.flatMap(([form, code]) =>
    ["src/core/book/x.ts", "src/core/positions/x.ts"].map(
      (path): [string, string, string] => [form, path, code],
    ),
  );

  it.each(refused)("refuses %s in %s", async (_form, path, code) => {
    const found = await reports(code, path, syntax, R2T);
    expect(found.length, JSON.stringify(found)).toBeGreaterThan(0);
  });

  it.each(forms)("does not refuse %s in src/cli", async (_form, code) => {
    expect(await reports(code, "src/cli/x.ts", syntax, R2T)).toEqual([]);
  });
});

describe("CAP-077 criterion 6: process.kill stays allowed", () => {
  const allowed: [string, string][] = [
    ["a call", "process.kill(1, 0);"],
    ["a read", "export const k = process.kill;"],
  ];
  const cases = allowed.flatMap(([name, code]) =>
    ["src/core/book/x.ts", "src/core/x.ts"].map(
      (path): [string, string, string] => [name, path, code],
    ),
  );

  it.each(cases)(
    "allows process.kill as %s in %s",
    async (_name, path, code) => {
      const found = await reports(code, path, [
        "no-restricted-syntax",
        "no-restricted-globals",
        "no-undef",
      ]);
      expect(found, JSON.stringify(found)).toEqual([]);
    },
  );
});

describe("CAP-077 criterion 8 (a): G7 construction bans", () => {
  const forms: [string, string][] = [
    ["new WeakRef", "export const a = new WeakRef({});"],
    [
      "new FinalizationRegistry",
      "export const a = new FinalizationRegistry(() => {});",
    ],
    [
      "Atomics.wait",
      "export const a = Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0);",
    ],
    [
      "Atomics.waitAsync",
      "export const a = Atomics.waitAsync(new Int32Array(new SharedArrayBuffer(4)), 0, 0);",
    ],
  ];
  const refused = forms.flatMap(([form, code]) =>
    ["src/core/book/x.ts", "src/core/model/x.ts"].map(
      (path): [string, string, string] => [form, path, code],
    ),
  );

  it.each(refused)("refuses %s in %s", async (_form, path, code) => {
    const found = await reports(code, path, syntaxOrProperties, R1T);
    expect(found.length, JSON.stringify(found)).toBeGreaterThan(0);
  });

  it.each(forms)("does not refuse %s in src/cli", async (_form, code) => {
    expect(
      await reports(code, "src/cli/x.ts", syntaxOrProperties, R1T),
    ).toEqual([]);
  });

  it("allows reading the WeakRef prototype in src/core/model", async () => {
    const found = await reports(
      'export const a = Reflect.get(WeakRef.prototype, "deref");',
      "src/core/model/x.ts",
      [...syntaxOrProperties, "no-restricted-globals", "no-undef"],
    );
    expect(found, JSON.stringify(found)).toEqual([]);
  });
});

describe("CAP-077 criterion 8 (b): G6 import.meta", () => {
  const forms: [string, string][] = [
    ["import.meta.dirname", "export const a = import.meta.dirname;"],
    ["import.meta.filename", "export const a = import.meta.filename;"],
    ["import.meta.url", "export const a = import.meta.url;"],
    ["import.meta.resolve", 'export const a = import.meta.resolve("x");'],
  ];
  const refused = forms.flatMap(([form, code]) =>
    ["src/core/book/x.ts", "src/core/model/x.ts"].map(
      (path): [string, string, string] => [form, path, code],
    ),
  );

  it.each(refused)("refuses %s in %s", async (_form, path, code) => {
    const found = await reports(code, path, syntax, R1T);
    expect(found.length, JSON.stringify(found)).toBeGreaterThan(0);
  });

  it.each(forms)("does not refuse %s in src/cli", async (_form, code) => {
    expect(await reports(code, "src/cli/x.ts", syntax, R1T)).toEqual([]);
  });

  it("does not refuse new.target in src/core/model", async () => {
    const code =
      "export function F(this: unknown): boolean { return new.target !== undefined; }";
    expect(await reports(code, "src/core/model/x.ts", syntax)).toEqual([]);
  });
});

describe("CAP-077 criterion 8 (c): contract modules are tier (b)", () => {
  const contract = ["src/core/codes.ts", "src/core/result.ts"];
  const platform = "export const p = process.platform;";
  const fsImport = 'import fs from "node:fs";\nexport const a = fs;';

  it.each(contract)("bans the process global in %s", async (path) => {
    const found = await reports(platform, path, ["no-restricted-globals"]);
    expect(
      found.some((g) => g.message.includes("process")),
      JSON.stringify(found),
    ).toBe(true);
  });

  it.each(contract)("bans node:fs in %s", async (path) => {
    const found = await reports(fsImport, path, ["no-restricted-imports"]);
    expect(found.length, JSON.stringify(found)).toBeGreaterThan(0);
  });

  it("allows a relative import in src/core/result.ts", async () => {
    const code = 'import { CODES } from "./codes.js";\nexport const a = CODES;';
    expect(
      await reports(code, "src/core/result.ts", ["no-restricted-imports"]),
    ).toEqual([]);
  });

  it.each([platform, fsImport])("does not ban %j in src/cli", async (code) => {
    expect(
      await reports(code, "src/cli/x.ts", [
        "no-restricted-globals",
        "no-restricted-imports",
      ]),
    ).toEqual([]);
  });
});
