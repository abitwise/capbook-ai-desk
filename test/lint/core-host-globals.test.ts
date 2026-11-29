// CAP-073 criteria 7 and 9 (ADR-0002 rule 1 and rule 2, gf-arch40): File, Event and URL are
// banned in every src/core tier (they read the clock or make random values), and the
// process ban of tiers (b) and (c) stays. src/cli is untouched. Lints source text under
// virtual paths against the real eslint.config.js, with the type-aware layer off (as
// core-globals.test.ts does). `no-undef` fires on File, Event and URL as well once the
// host-global allow-list is on, so the named-ban cases assert that the no-restricted-globals
// message is present, not an exact error count.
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
const CONTEXT = "src/core/context/x.mts";
const MODEL = "src/core/model/x.ts";
const CLI = "src/cli/x.ts";
const CORE_TIERS = [BOOK, CONTEXT, MODEL];
const GLOBALS_RULE = "no-restricted-globals";
const TAG = "ADR-0002 rule 1, gf-arch40";

async function lint(code: string, virtualPath: string) {
  const [result] = await eslint.lintText(`${code}\nexport {};\n`, {
    filePath: `${root}${virtualPath}`,
  });
  const messages = result?.messages ?? [];
  expect(messages.filter((m) => m.fatal)).toEqual([]);
  return messages;
}

const named = [
  ['new File([], "x").lastModified;', "File"],
  ['new Event("x").timeStamp;', "Event"],
  ['URL.createObjectURL(new Blob(["a"]));', "URL"],
  ['new URL("https://example.invalid");', "URL"],
] as const;

describe("File, Event and URL are banned in src/core (CAP-073 criterion 7, gf-arch40)", () => {
  for (const file of CORE_TIERS) {
    it.each(named)(`bans %s in ${file}`, async (code, name) => {
      const found = (await lint(code, file)).filter(
        (m) => m.ruleId === GLOBALS_RULE && m.message.includes(`'${name}'`),
      );
      expect(found.length).toBeGreaterThan(0);
      expect(found.some((m) => m.message.includes(TAG))).toBe(true);
    });
  }

  it.each(named)("gives no error for %s in src/cli", async (code) => {
    const messages = await lint(code, CLI);
    expect(
      messages.filter(
        (m) => m.ruleId === GLOBALS_RULE || m.ruleId === "no-undef",
      ),
    ).toEqual([]);
  });
});

describe("the process ban stays (CAP-073 criterion 9, gf-arch14)", () => {
  it("keeps the process ban in src/core/model", async () => {
    const found = (await lint("export const p = process.pid;", MODEL)).filter(
      (m) => m.ruleId === GLOBALS_RULE && m.message.includes("'process'"),
    );
    expect(found.length).toBeGreaterThan(0);
    expect(found.some((m) => m.message.includes("gf-arch14"))).toBe(true);
  });
});
