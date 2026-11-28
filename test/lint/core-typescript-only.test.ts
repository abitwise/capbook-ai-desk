// R1 (ADR-0001 language, ADR-0002 rule 2): src/core is TypeScript only. The tier
// blocks match TS extensions, so a JS file there would otherwise skip every ban.
import { fileURLToPath } from "node:url";
import { ESLint } from "eslint";
import tseslint from "typescript-eslint";
import { describe, expect, it } from "vitest";

const root = fileURLToPath(new URL("../../", import.meta.url));

async function lintAs(
  text: string,
  path: string,
  eslint = new ESLint({ cwd: root }),
) {
  const [result] = await eslint.lintText(text, { filePath: `${root}${path}` });
  const messages = result?.messages ?? [];
  expect(messages.filter((m) => m.fatal)).toEqual([]);
  return messages.filter((m) => m.message.includes("TypeScript only"));
}

const esm = 'import http from "node:http"; Date.now();';
const cjs = 'const http = require("node:http");';

describe("src/core is TypeScript only", () => {
  it.each([
    [esm, "src/core/model/x.js"],
    [esm, "src/core/x.mjs"],
    [cjs, "src/core/context/x.cjs"],
  ])("rejects %s at %s", async (text, path) => {
    const found = await lintAs(text, path);
    expect(found).toHaveLength(1);
    expect(found[0]).toMatchObject({
      ruleId: "no-restricted-syntax",
      line: 1,
      column: 1,
    });
  });

  it("leaves JavaScript outside src/core alone", async () => {
    expect(await lintAs(esm, "src/cli/x.js")).toEqual([]);
  });

  it("leaves TypeScript in src/core alone", async () => {
    const eslint = new ESLint({
      cwd: root,
      overrideConfig: tseslint.configs.disableTypeChecked,
    });
    expect(
      await lintAs("export const x = 1;", "src/core/model/x.ts", eslint),
    ).toEqual([]);
  });
});
