// QE/E2E breadth cases for the ADR-0002 section 2 lint rules (CAP-001 criterion 2).
// determinism.test.ts proves Date.now, node:http, node:fs and Math.sqrt. This file
// covers the rest of the rule-2 ban list in every src/core tier, so a later block
// that replaces a rule's options (the flat-config trap) cannot drop a ban unseen.
// Same mechanics as determinism.test.ts: the real eslint.config.js, a virtual path
// under src/, and only the type-aware layer switched off.
import { fileURLToPath } from "node:url";
import { ESLint } from "eslint";
import tseslint from "typescript-eslint";
import { describe, expect, it } from "vitest";

const root = fileURLToPath(new URL("../../", import.meta.url));
const eslint = new ESLint({
  cwd: root,
  overrideConfig: tseslint.configs.disableTypeChecked,
});

async function restricted(code: string, virtualPath: string) {
  const [result] = await eslint.lintText(code, {
    filePath: `${root}${virtualPath}`,
  });
  const messages = result?.messages ?? [];
  expect(messages.filter((m) => m.fatal)).toEqual([]);
  return messages
    .filter((m) => m.ruleId?.startsWith("no-restricted-"))
    .map((m) => ({ rule: m.ruleId, message: m.message }));
}

// [label, code, rule, text the message must contain]
const banned: [string, string, string, string][] = [
  [
    "Math.random",
    "export const a = Math.random();",
    "no-restricted-properties",
    "Math.random",
  ],
  [
    "process.env",
    "export const a = process.env.TZ;",
    "no-restricted-properties",
    "process.env",
  ],
  [
    "process.argv",
    "export const a = process.argv;",
    "no-restricted-properties",
    "process.argv",
  ],
  [
    "process.cwd",
    "export const a = process.cwd();",
    "no-restricted-properties",
    "process.cwd",
  ],
  [
    "performance.now",
    "export const a = performance.now();",
    "no-restricted-properties",
    "performance.now",
  ],
  [
    "crypto.randomUUID",
    "export const a = crypto.randomUUID();",
    "no-restricted-properties",
    "crypto.randomUUID",
  ],
  [
    "localeCompare",
    'export const a = "a".localeCompare("b");',
    "no-restricted-properties",
    "localeCompare",
  ],
  [
    "toLocaleString",
    "export const a = (1).toLocaleString();",
    "no-restricted-properties",
    "toLocaleString",
  ],
  [
    "toLocaleDateString",
    "export const a = new Date(0).toLocaleDateString();",
    "no-restricted-properties",
    "toLocaleDateString",
  ],
  [
    "new Date()",
    "export const a = new Date();",
    "no-restricted-syntax",
    "new Date()",
  ],
  ["bare Date()", "export const a = Date();", "no-restricted-syntax", "Date()"],
  [
    "Intl",
    "export const a = Intl.DateTimeFormat;",
    "no-restricted-globals",
    "Intl",
  ],
  ["fetch", "export const a = fetch;", "no-restricted-globals", "fetch"],
  [
    "named randomUUID from node:crypto",
    'import { randomUUID } from "node:crypto";\nexport const a = randomUUID;',
    "no-restricted-imports",
    "randomUUID",
  ],
  [
    "named env from node:process",
    'import { env } from "node:process";\nexport const a = env;',
    "no-restricted-imports",
    // src/core names `env`; the data-only tiers ban the whole module. Both name it.
    "node:process",
  ],
  [
    "bare-name http",
    'import * as http from "http";\nexport const a = http;',
    "no-restricted-imports",
    "http",
  ],
  [
    "node:os",
    'import os from "node:os";\nexport const a = os;',
    "no-restricted-imports",
    "node:os",
  ],
];

const coreTiers = [
  "src/core/fixture.ts",
  "src/core/context/fixture.ts",
  "src/core/artifacts/fixture.ts",
  "src/core/model/fixture.ts",
];

describe("ADR-0002 rule-2 bans hold in every src/core tier", () => {
  for (const path of coreTiers) {
    it.each(banned)(`${path}: flags %s`, async (_label, code, rule, text) => {
      const found = await restricted(code, path);
      expect(
        found.some((f) => f.rule === rule && f.message.includes(text)),
        `expected ${rule} naming ${text}, got ${JSON.stringify(found)}`,
      ).toBe(true);
    });
  }

  it.each(banned)("src/cli: does not flag %s", async (_label, code) => {
    expect(await restricted(code, "src/cli/fixture.ts")).toEqual([]);
  });

  it("allows new Date(<as-of>) in src/core, since the date is passed in", async () => {
    expect(
      await restricted(
        'export const a = new Date("2026-11-27");',
        "src/core/model/fixture.ts",
      ),
    ).toEqual([]);
  });
});

describe("ADR-0002 data-only tiers ban disk, git and process", () => {
  const dataOnly: [string, string][] = [
    [
      "node:child_process",
      'import { execFile } from "node:child_process";\nexport const a = execFile;',
    ],
    [
      "node:fs/promises",
      'import { readFile } from "node:fs/promises";\nexport const a = readFile;',
    ],
    [
      "node:process",
      'import process from "node:process";\nexport const a = process.exitCode;',
    ],
  ];

  it.each(dataOnly)("src/core/artifacts: flags %s", async (module, code) => {
    const found = await restricted(code, "src/core/artifacts/fixture.ts");
    expect(
      found.some(
        (f) => f.rule === "no-restricted-imports" && f.message.includes(module),
      ),
      JSON.stringify(found),
    ).toBe(true);
  });

  it.each(dataOnly)("src/core/book: allows %s", async (_module, code) => {
    expect(await restricted(code, "src/core/book/fixture.ts")).toEqual([]);
  });
});
