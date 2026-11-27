// QE/E2E re-review cases for the CAP-001 re-plan T5 (ADR-0002 rule 2, NFR-08).
// determinism.test.ts proves globalThis.fetch in src/core/model, `global` in src/core
// and Date.now in one .mts and one .cts path. These cases hold the same closes in
// every src/core tier, for every way of reaching the global object, and for the
// import and model bans (not only Date.now) in .mts and .cts files.
// Same mechanics as determinism-breadth.test.ts: the real eslint.config.js, a
// virtual path under src/, and only the type-aware layer switched off.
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

const tiers = [
  "src/core",
  "src/core/book",
  "src/core/context",
  "src/core/artifacts",
  "src/core/model",
];

// [label, code, global name the message must name]
const globalForms: [string, string, string][] = [
  ["globalThis.fetch", 'export const a = globalThis.fetch("x");', "globalThis"],
  [
    "globalThis.Date.now",
    "export const a = globalThis.Date.now();",
    "globalThis",
  ],
  ["globalThis bracket", 'export const a = globalThis["fetch"];', "globalThis"],
  [
    "globalThis cast",
    "export const a = (globalThis as { fetch: unknown }).fetch;",
    "globalThis",
  ],
  [
    "globalThis alias",
    "const g = globalThis;\nexport const a = g;",
    "globalThis",
  ],
  ["global.process", "export const a = global.process;", "global"],
  ["global alias", "const g = global;\nexport const a = g;", "global"],
];

describe("T5: the global object is banned in every src/core tier", () => {
  for (const tier of tiers) {
    for (const [label, code, name] of globalForms) {
      it(`${label} in ${tier}`, async () => {
        const found = await restricted(code, `${tier}/fixture.ts`);
        expect(found.map((f) => f.rule)).toContain("no-restricted-globals");
        expect(
          found.some((f) => f.message.includes(`'${name}'`)),
          JSON.stringify(found),
        ).toBe(true);
      });
    }
  }

  it("does not ban the global object in src/cli", async () => {
    for (const [, code] of globalForms) {
      expect(await restricted(code, "src/cli/fixture.ts")).toEqual([]);
    }
  });

  it("does not fire on a local binding that shadows the name", async () => {
    expect(
      await restricted(
        "export const f = (globalThis: { a: number }) => globalThis.a;",
        "src/core/model/fixture.ts",
      ),
    ).toEqual([]);
  });
});

describe("T5: .mts and .cts files get every tier's rules", () => {
  for (const ext of ["mts", "cts"]) {
    it(`bans node:http in src/core/fixture.${ext}`, async () => {
      const found = await restricted(
        'import http from "node:http";\nexport const a = http;',
        `src/core/fixture.${ext}`,
      );
      expect(found.map((f) => f.rule)).toContain("no-restricted-imports");
    });

    it(`bans globalThis in src/core/fixture.${ext}`, async () => {
      const found = await restricted(
        'export const a = globalThis.fetch("x");',
        `src/core/fixture.${ext}`,
      );
      expect(found.map((f) => f.rule)).toContain("no-restricted-globals");
    });

    for (const tier of ["context", "artifacts", "model"]) {
      it(`bans node:fs in src/core/${tier}/fixture.${ext}`, async () => {
        const found = await restricted(
          'import { readFileSync } from "node:fs";\nexport const a = readFileSync;',
          `src/core/${tier}/fixture.${ext}`,
        );
        expect(found.map((f) => f.rule)).toContain("no-restricted-imports");
      });
    }

    it(`bans Math.sqrt in src/core/model/fixture.${ext}`, async () => {
      const found = await restricted(
        "export const a = Math.sqrt(2);",
        `src/core/model/fixture.${ext}`,
      );
      expect(found.map((f) => f.message).join("\n")).toContain("Math.sqrt");
    });

    it(`allows node:fs in src/core/book/fixture.${ext}`, async () => {
      expect(
        await restricted(
          'import { readFileSync } from "node:fs";\nexport const a = readFileSync;',
          `src/core/book/fixture.${ext}`,
        ),
      ).toEqual([]);
    });
  }
});
