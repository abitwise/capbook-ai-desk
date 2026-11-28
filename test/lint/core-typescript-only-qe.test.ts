// QE/E2E re-check of the CAP-001 R1 fix (ADR-0001 language, ADR-0002 rule 2).
// core-typescript-only.test.ts proves one .js, .mjs and .cjs path. These cases hold
// the block on every path shape a JS file could take under src/core: deep folders,
// dot folders and dot files, folder names the top-level ignores use, spaces, double
// extensions, an empty file and a hashbang file. They also hold that the block stays
// out of src/cli and scripts/*.mjs, and that the real licence checker lints clean.
import { fileURLToPath } from "node:url";
import { ESLint } from "eslint";
import { describe, expect, it } from "vitest";

const root = fileURLToPath(new URL("../../", import.meta.url));
const eslint = new ESLint({ cwd: root });

async function lintAs(text: string, path: string) {
  const [result] = await eslint.lintText(text, { filePath: `${root}${path}` });
  const messages = result?.messages ?? [];
  expect(messages.filter((m) => m.fatal)).toEqual([]);
  // An ignored path comes back as a single "File ignored" warning, not a lint run.
  expect(messages.filter((m) => m.message.includes("File ignored"))).toEqual(
    [],
  );
  return messages.filter((m) => m.message.includes("TypeScript only"));
}

const esm = 'import http from "node:http"; Date.now(); globalThis.fetch("x");';
const cjs = 'const http = require("node:http"); module.exports = http;';

describe("src/core is TypeScript only, on every path shape", () => {
  it.each([
    [esm, "src/core/a/b/c/d/x.js"],
    [esm, "src/core/.hidden/x.js"],
    [esm, "src/core/.x.mjs"],
    [esm, "src/core/dist/x.js"],
    [esm, "src/core/coverage/x.mjs"],
    [esm, "src/core/test/fixtures/x.js"],
    [esm, "src/core/tools/grugops/x.js"],
    [esm, "src/core/sp ace/x.js"],
    [esm, "src/core/model/x.ts.js"],
    [esm, "src/core/model/x.d.mjs"],
    [cjs, "src/core/book/deep/er/x.cjs"],
    ["", "src/core/empty.js"],
    ["#!/usr/bin/env node\nDate.now();", "src/core/artifacts/bin.js"],
  ])("rejects %j at %s", async (text, path) => {
    const found = await lintAs(text, path);
    expect(found).toHaveLength(1);
    expect(found[0]).toMatchObject({
      ruleId: "no-restricted-syntax",
      severity: 2,
      line: 1,
      column: 1,
    });
  });
});

describe("the block leaves JavaScript outside src/core alone", () => {
  it.each([
    [esm, "src/cli/sub/x.mjs"],
    [cjs, "src/cli/x.cjs"],
    [esm, "src/x.js"],
    [esm, "scripts/x.mjs"],
    [esm, "src/corex/x.js"],
  ])("does not flag %j at %s", async (text, path) => {
    expect(await lintAs(text, path)).toEqual([]);
  });

  it("lints scripts/check-licences.mjs with no problems", async () => {
    const [result] = await eslint.lintFiles(["scripts/check-licences.mjs"]);
    expect(result?.messages).toEqual([]);
  });
});
