// ADR-0002 rule 2 (gf-arch15): no inline lint config in src/core. A directive there
// must not silence a ban, and must itself warn that it has no effect. src/cli keeps
// inline config.
import { fileURLToPath } from "node:url";
import { ESLint } from "eslint";
import tseslint from "typescript-eslint";
import { describe, expect, it } from "vitest";

const root = fileURLToPath(new URL("../../", import.meta.url));
const eslint = new ESLint({
  cwd: root,
  overrideConfig: tseslint.configs.disableTypeChecked,
});

async function lintAs(text: string, path: string) {
  const [result] = await eslint.lintText(text, { filePath: `${root}${path}` });
  const messages = result?.messages ?? [];
  expect(messages.filter((m) => m.fatal)).toEqual([]);
  return messages;
}

const noEffect = (m: { message: string }) =>
  m.message.includes("has no effect");

describe("no inline lint config in src/core", () => {
  it("keeps the TypeScript-only error under eslint-disable in a JS file", async () => {
    const messages = await lintAs(
      "/* eslint-disable no-restricted-syntax */\nexport const x = 1;\n",
      "src/core/model/dis.js",
    );
    const errors = messages.filter((m) => m.ruleId === "no-restricted-syntax");
    expect(errors).toHaveLength(1);
    expect(errors[0]).toMatchObject({ severity: 2 });
    expect(errors[0]?.message).toContain("TypeScript only");
    const warnings = messages.filter(noEffect);
    expect(warnings).toHaveLength(1);
    expect(warnings[0]).toMatchObject({ ruleId: null, severity: 1 });
  });

  it("keeps the fetch error under eslint-disable-next-line", async () => {
    const messages = await lintAs(
      "// eslint-disable-next-line no-restricted-globals\nexport const f = fetch;\n",
      "src/core/model/x.ts",
    );
    const errors = messages.filter((m) => m.ruleId === "no-restricted-globals");
    expect(errors).toHaveLength(1);
    expect(errors[0]).toMatchObject({ severity: 2, line: 2 });
    expect(messages.filter(noEffect)).toHaveLength(1);
  });

  it("keeps the Date.now error under a bare eslint-disable", async () => {
    const messages = await lintAs(
      "/* eslint-disable */\nexport const n = Date.now();\n",
      "src/core/book/x.ts",
    );
    const errors = messages.filter(
      (m) => m.ruleId === "no-restricted-properties",
    );
    expect(errors).toHaveLength(1);
    expect(errors[0]).toMatchObject({ severity: 2, line: 2 });
    expect(errors[0]?.message).toContain("Date");
    expect(messages.filter(noEffect)).toHaveLength(1);
  });

  it("still lets eslint-disable-next-line work in src/cli", async () => {
    const plain = "export function f() {\n  debugger;\n}\n";
    const withDirective =
      "export function f() {\n  // eslint-disable-next-line no-debugger\n  debugger;\n}\n";
    expect(await lintAs(withDirective, "src/cli/x.ts")).toEqual([]);
    const control = await lintAs(plain, "src/cli/x.ts");
    expect(control).toHaveLength(1);
    expect(control[0]).toMatchObject({ ruleId: "no-debugger", severity: 2 });
  });
});
