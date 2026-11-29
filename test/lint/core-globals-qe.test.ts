// CAP-063 QE (ADR-0002 rule 2, gf-arch26): forms of the WebSocket, navigator and crypto
// globals that criteria 1 to 3 do not name. Destructuring, typeof and an alias each read
// the global, so each gives the tagged no-restricted-globals error in every src/core
// tier and file type, and none in src/cli. A property read through globalThis or global
// is refused by the existing global-object ban (no gf-arch26 tag). A local that shadows
// the name is not the global and gives no error. Lints source text under virtual paths
// against the real eslint.config.js, with the type-aware layer off (as
// core-imports-allow.test.ts does). Imports nothing from another test file.
import { fileURLToPath } from "node:url";
import { ESLint } from "eslint";
import tseslint from "typescript-eslint";
import { describe, expect, it } from "vitest";

const root = fileURLToPath(new URL("../../", import.meta.url));
const eslint = new ESLint({
  cwd: root,
  overrideConfig: tseslint.configs.disableTypeChecked,
});

const CORE = [
  "src/core/book/x.ts",
  "src/core/positions/x.mts",
  "src/core/context/x.ts",
  "src/core/artifacts/x.cts",
  "src/core/model/x.ts",
  "src/core/model/x.mts",
];
const CLI = "src/cli/x.ts";
const RULE = "no-restricted-globals";
const TAG = "ADR-0002 rule 2, gf-arch26";

async function lint(code: string, virtualPath: string) {
  const [result] = await eslint.lintText(`${code}\nexport {};\n`, {
    filePath: `${root}${virtualPath}`,
  });
  const messages = result?.messages ?? [];
  expect(messages.filter((m) => m.fatal)).toEqual([]);
  return messages;
}

const named =
  (name: string) => (m: { ruleId: string | null; message: string }) =>
    m.ruleId === RULE && m.message.includes(`'${name}'`);

const reads: [string, string][] = [
  [
    "WebSocket",
    "const W = WebSocket; export const w = new W('ws://example.invalid');",
  ],
  ["WebSocket", "export const t = typeof WebSocket;"],
  ["navigator", "export const { language } = navigator;"],
  ["navigator", 'export const t = typeof navigator === "undefined";'],
  ["navigator", "const n = navigator; export const l = n.language;"],
  ["crypto", "export const { subtle } = crypto;"],
  ["crypto", "export const t = typeof crypto;"],
  ["crypto", "const c = crypto; export const k = c.subtle;"],
];

describe("CAP-063 QE: other reads of the new globals", () => {
  for (const [name, code] of reads) {
    it.each(CORE)(
      `bans ${JSON.stringify(code)} in %s with the tag`,
      async (file) => {
        const found = (await lint(code, file)).filter(named(name));
        expect(found.length).toBeGreaterThan(0);
        expect(found.every((m) => m.message.includes(TAG))).toBe(true);
      },
    );
    it(`allows ${JSON.stringify(code)} in src/cli`, async () => {
      expect((await lint(code, CLI)).filter(named(name))).toEqual([]);
    });
  }
});

const viaGlobalObject: [string, string][] = [
  [
    "globalThis",
    'globalThis.crypto.subtle.generateKey({ name: "HMAC", hash: "SHA-256" }, true, ["sign"]);',
  ],
  ["globalThis", 'export const l = globalThis["navigator"].language;'],
  [
    "globalThis",
    'export const w = new globalThis.WebSocket("ws://example.invalid");',
  ],
  ["global", "export const l = global.navigator.language;"],
];

describe("CAP-063 QE: the new globals through the global object", () => {
  for (const [object, code] of viaGlobalObject) {
    it.each(CORE)(
      `refuses ${JSON.stringify(code)} in %s by the ${object} ban`,
      async (file) => {
        expect(
          (await lint(code, file)).filter(named(object)).length,
        ).toBeGreaterThan(0);
      },
    );
  }
});

describe("CAP-063 QE: a local that shadows the name is not the global", () => {
  const shadows: [string, string][] = [
    ["crypto", "const crypto = { subtle: 1 }; export const s = crypto.subtle;"],
    [
      "navigator",
      "export function f(navigator: { language: string }) { return navigator.language; }",
    ],
    ["WebSocket", "class WebSocket {} export const w = new WebSocket();"],
  ];
  for (const [name, code] of shadows) {
    it.each(CORE)(
      `gives no ${name} error for ${JSON.stringify(code)} in %s`,
      async (file) => {
        expect((await lint(code, file)).filter(named(name))).toEqual([]);
      },
    );
  }
});
