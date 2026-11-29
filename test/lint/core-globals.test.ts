// CAP-063 criteria 1 to 3 (ADR-0002 rule 2, gf-arch26): WebSocket, navigator and the
// Web Crypto global crypto are banned in every src/core tier, and not in src/cli.
// Lints source text under virtual paths against the real eslint.config.js, with the
// type-aware layer off (as core-imports-allow.test.ts does). Each positive case asserts
// the rule id, the banned name and the gf-arch26 tag in the message; each core-only ban
// has its src/cli "no error" case.
import { fileURLToPath } from "node:url";
import { ESLint } from "eslint";
import tseslint from "typescript-eslint";
import { describe, expect, it } from "vitest";

const root = fileURLToPath(new URL("../../", import.meta.url));
const eslint = new ESLint({
  cwd: root,
  overrideConfig: tseslint.configs.disableTypeChecked,
});

const BOOK = "src/core/book/x.ts";
const CONTEXT = "src/core/context/x.ts";
const MODEL = "src/core/model/x.ts";
const CLI = "src/cli/x.ts";
const CORE_TIERS = [BOOK, CONTEXT, MODEL];
const GLOBALS_RULE = "no-restricted-globals";
const TAG = "ADR-0002 rule 2, gf-arch26";

async function lint(code: string, virtualPath: string) {
  const [result] = await eslint.lintText(`${code}\nexport {};\n`, {
    filePath: `${root}${virtualPath}`,
  });
  const messages = result?.messages ?? [];
  expect(messages.filter((m) => m.fatal)).toEqual([]);
  return messages;
}

async function expectBanned(code: string, file: string, name: string) {
  const found = (await lint(code, file)).filter(
    (m) => m.ruleId === GLOBALS_RULE && m.message.includes(`'${name}'`),
  );
  expect(found.length).toBeGreaterThan(0);
  expect(found.some((m) => m.message.includes(TAG))).toBe(true);
}

async function expectNotBanned(code: string, file: string, name: string) {
  const messages = await lint(code, file);
  expect(
    messages.filter(
      (m) => m.ruleId === GLOBALS_RULE && m.message.includes(`'${name}'`),
    ),
  ).toEqual([]);
}

describe("WebSocket global (CAP-063 criterion 1, gap 4)", () => {
  const code = 'new WebSocket("ws://example.invalid");';
  it.each(CORE_TIERS)("bans WebSocket in %s", async (file) => {
    await expectBanned(code, file, "WebSocket");
  });
  it("allows WebSocket in src/cli", async () => {
    await expectNotBanned(code, CLI, "WebSocket");
  });
});

describe("navigator global (CAP-063 criterion 2)", () => {
  const snippets = ["navigator.language;", "navigator.hardwareConcurrency;"];
  describe.each(snippets)("%s", (code) => {
    it.each(CORE_TIERS)("bans navigator in %s", async (file) => {
      await expectBanned(code, file, "navigator");
    });
    it("allows navigator in src/cli", async () => {
      await expectNotBanned(code, CLI, "navigator");
    });
  });
});

describe("crypto global (CAP-063 criterion 3)", () => {
  const code =
    'crypto.subtle.generateKey({ name: "HMAC", hash: "SHA-256" }, true, ["sign"]);';
  it.each(CORE_TIERS)("bans the crypto global in %s", async (file) => {
    await expectBanned(code, file, "crypto");
  });
  it("allows the crypto global in src/cli", async () => {
    await expectNotBanned(code, CLI, "crypto");
  });
  it.each([BOOK, MODEL])(
    "keeps createHash from node:crypto clean in %s",
    async (file) => {
      const messages = await lint(
        'import { createHash } from "node:crypto"; export const h = createHash("sha256");',
        file,
      );
      expect(
        messages.filter(
          (m) =>
            m.ruleId === GLOBALS_RULE || m.ruleId === "no-restricted-imports",
        ),
      ).toEqual([]);
    },
  );
});
