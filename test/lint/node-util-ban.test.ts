// node:util and bare util are banned in every src/core tier; node:util/types
// stays allowed, and src/cli keeps node:util (ADR-0002 rule 2, gf-arch16;
// CAP-055 criterion 13). Lints source text under virtual paths against the real
// eslint.config.js, with the type-aware layer off (as determinism.test.ts does).
import { fileURLToPath } from "node:url";
import { ESLint } from "eslint";
import tseslint from "typescript-eslint";
import { describe, expect, it } from "vitest";

const root = fileURLToPath(new URL("../../", import.meta.url));
const eslint = new ESLint({
  cwd: root,
  overrideConfig: tseslint.configs.disableTypeChecked,
});

async function importFindings(code: string, virtualPath: string) {
  const [result] = await eslint.lintText(`${code}\nexport {};\n`, {
    filePath: `${root}${virtualPath}`,
  });
  const messages = result?.messages ?? [];
  expect(messages.filter((m) => m.fatal)).toEqual([]);
  return messages.filter((m) => m.ruleId === "no-restricted-imports");
}

describe("the node:util ban (ADR-0002 rule 2, gf-arch16)", () => {
  it.each([
    ['import { debuglog } from "node:util";', "src/core/book/x.ts"],
    ['import { debuglog } from "node:util";', "src/core/model/x.ts"],
    ['import { types } from "util";', "src/core/book/x.ts"],
  ])("flags %s as %s", async (code, file) => {
    const findings = await importFindings(code, file);
    expect(findings).toHaveLength(1);
    expect(findings[0]?.message).toContain("gf-arch16");
  });

  it.each([
    ['import { isMap } from "node:util/types";', "src/core/model/x.ts"],
    ['import { parseArgs } from "node:util";', "src/cli/x.ts"],
  ])("allows %s as %s", async (code, file) => {
    expect(await importFindings(code, file)).toEqual([]);
  });
});
