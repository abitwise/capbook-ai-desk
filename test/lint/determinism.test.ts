// Lints committed fixtures against the real eslint.config.js. Each fixture's text is
// passed with a virtual path under src/ so the per-directory rules apply; the files
// themselves live in test/fixtures/, which the normal lint run ignores.
// The project service rejects files that are not on disk, so only the type-aware
// layer is switched off here (disableTypeChecked); the ADR-0002 rules need no types.
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { ESLint } from "eslint";
import tseslint from "typescript-eslint";
import { describe, expect, it } from "vitest";

const root = fileURLToPath(new URL("../../", import.meta.url));
const eslint = new ESLint({
  cwd: root,
  overrideConfig: tseslint.configs.disableTypeChecked,
});

async function lintAs(fixture: string, virtualPath: string) {
  const code = readFileSync(
    new URL(`../fixtures/lint/${fixture}`, import.meta.url),
    "utf8",
  );
  const [result] = await eslint.lintText(code, {
    filePath: `${root}${virtualPath}`,
  });
  const messages = result?.messages ?? [];
  // A parse error would hide every rule; fail loudly instead.
  expect(messages.filter((m) => m.fatal)).toEqual([]);
  return messages.map((m) => ({ rule: m.ruleId, message: m.message }));
}

type Finding = Awaited<ReturnType<typeof lintAs>>[number];

function expectError(findings: Finding[], rule: string, text: string) {
  const found = findings.some(
    (f) => f.rule === rule && f.message.includes(text),
  );
  expect(
    found,
    `expected ${rule} naming ${text}, got ${JSON.stringify(findings)}`,
  ).toBe(true);
}

describe("ADR-0002 determinism lint rules", () => {
  it("flags Date.now in src/core", async () => {
    const messages = await lintAs("date-now.ts", "src/core/fixture.ts");
    expectError(messages, "no-restricted-properties", "Date.now");
  });

  it("flags node:http in src/core", async () => {
    const messages = await lintAs("node-http.ts", "src/core/fixture.ts");
    expectError(messages, "no-restricted-imports", "node:http");
  });

  it("still flags node:http and Date.now in src/core/model (later tiers keep tier-a bans)", async () => {
    expectError(
      await lintAs("node-http.ts", "src/core/model/fixture.ts"),
      "no-restricted-imports",
      "node:http",
    );
    expectError(
      await lintAs("date-now.ts", "src/core/model/fixture.ts"),
      "no-restricted-properties",
      "Date.now",
    );
  });

  it("flags node:fs in src/core/context but not in src/core/book", async () => {
    expectError(
      await lintAs("node-fs.ts", "src/core/context/fixture.ts"),
      "no-restricted-imports",
      "node:fs",
    );
    expectError(
      await lintAs("node-fs.ts", "src/core/model/fixture.ts"),
      "no-restricted-imports",
      "node:fs",
    );
    expect(await lintAs("node-fs.ts", "src/core/book/fixture.ts")).toEqual([]);
  });

  it("does not apply determinism rules in src/cli", async () => {
    expect(await lintAs("date-now.ts", "src/cli/fixture.ts")).toEqual([]);
  });

  it("flags Math.sqrt but allows Math.floor in src/core/model", async () => {
    expectError(
      await lintAs("math-sqrt.ts", "src/core/model/fixture.ts"),
      "no-restricted-properties",
      "Math.sqrt",
    );
    expect(await lintAs("math-floor.ts", "src/core/model/fixture.ts")).toEqual(
      [],
    );
  });

  it("flags globalThis.fetch in src/core/model but not in src/cli", async () => {
    expectError(
      await lintAs("global-this-fetch.ts", "src/core/model/fixture.ts"),
      "no-restricted-globals",
      "globalThis",
    );
    expect(await lintAs("global-this-fetch.ts", "src/cli/fixture.ts")).toEqual(
      [],
    );
  });

  it("flags ** and **= in src/core/model but not elsewhere in src/core (ADR-0002 gf-arch7)", async () => {
    const findings = await lintAs(
      "pow-operator.ts",
      "src/core/model/fixture.ts",
    );
    const pow = findings.filter(
      (f) => f.rule === "no-restricted-syntax" && f.message.includes("**"),
    );
    expect(pow).toHaveLength(2);
    expect(await lintAs("pow-operator.ts", "src/core/book/fixture.ts")).toEqual(
      [],
    );
  });

  it("flags the global object alias in src/core", async () => {
    const [result] = await eslint.lintText("export const g = global;\n", {
      filePath: `${root}src/core/fixture.ts`,
    });
    expect(result?.messages.map((m) => m.ruleId)).toContain(
      "no-restricted-globals",
    );
  });

  it("lints .mts files under src/core (flags Date.now)", async () => {
    expectError(
      await lintAs("date-now.mts", "src/core/fixture.mts"),
      "no-restricted-properties",
      "Date.now",
    );
  });

  it("lints .cts files under src/core/model (flags Date.now)", async () => {
    expectError(
      await lintAs("date-now.mts", "src/core/model/fixture.cts"),
      "no-restricted-properties",
      "Date.now",
    );
  });

  it("still flags bare Date() in src/core/model (the model syntax list keeps the src/core selectors)", async () => {
    expectError(
      await lintAs("date-bare.ts", "src/core/model/fixture.ts"),
      "no-restricted-syntax",
      "Date()",
    );
  });
});
