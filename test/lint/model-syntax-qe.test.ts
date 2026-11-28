// QE/E2E re-review cases for the CAP-005 rebase onto CAP-001 (ADR-0002 rule 2,
// gf-arch7 and gf-arch11). determinism.test.ts proves `**`/`**=` in one src/core/model
// .ts path and not in src/core/book. These cases hold the rebase must-keeps together:
// the model tier's widened {ts,mts,cts} glob carries `syntax: modelSyntax`, the model
// syntax list keeps the src/core Date selectors, and the shared coreGlobals still
// reach the model tier through tier().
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

const pow = "let y = 2 ** 3;\ny **= 2;\nexport const z = y;\n";
const powFindings = (found: Awaited<ReturnType<typeof restricted>>) =>
  found.filter(
    (f) => f.rule === "no-restricted-syntax" && f.message.includes("**"),
  );

describe("model tier bans ** and **= in every file extension and depth", () => {
  for (const path of [
    "src/core/model/fixture.ts",
    "src/core/model/fixture.mts",
    "src/core/model/fixture.cts",
    "src/core/model/deep/er/fixture.mts",
  ]) {
    it(`flags both forms in ${path}`, async () => {
      expect(powFindings(await restricted(pow, path))).toHaveLength(2);
    });
  }

  it("flags ** on BigInt too (no exception, gf-arch7)", async () => {
    const found = await restricted(
      "export const b = 2n ** 3n;\n",
      "src/core/model/fixture.ts",
    );
    expect(powFindings(found)).toHaveLength(1);
  });
});

describe("** stays allowed outside src/core/model", () => {
  for (const path of [
    "src/core/fixture.ts",
    "src/core/fixture.mts",
    "src/core/book/fixture.cts",
    "src/core/context/fixture.ts",
    "src/core/artifacts/fixture.mts",
    "src/cli/fixture.ts",
  ]) {
    it(`does not flag ** in ${path}`, async () => {
      expect(powFindings(await restricted(pow, path))).toEqual([]);
    });
  }
});

describe("modelSyntax keeps the src/core selectors and coreGlobals in .mts/.cts", () => {
  for (const ext of ["mts", "cts"]) {
    const path = `src/core/model/fixture.${ext}`;

    it(`flags bare Date() and new Date() in ${path}`, async () => {
      const found = await restricted(
        "export const a = Date();\nexport const b = new Date();\n",
        path,
      );
      const syntax = found.filter((f) => f.rule === "no-restricted-syntax");
      expect(syntax.map((f) => f.message).join("\n")).toContain("Date()");
      expect(syntax.map((f) => f.message).join("\n")).toContain("new Date()");
    });

    it(`flags Intl and globalThis in ${path}`, async () => {
      const found = await restricted(
        "export const a = Intl;\nexport const b = globalThis;\n",
        path,
      );
      const globals = found
        .filter((f) => f.rule === "no-restricted-globals")
        .map((f) => f.message)
        .join("\n");
      expect(globals).toContain("Intl");
      expect(globals).toContain("global object");
    });
  }
});
