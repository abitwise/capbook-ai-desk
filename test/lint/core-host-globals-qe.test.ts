// CAP-073 QE (ADR-0002 rule 1 and rule 2, gf-arch40): edge cases of the File, Event and URL
// bans and the process rules that criteria 7 and 9 do not name. None of these cases depends
// on the host-global allow-list, so they stay if the owner vetoes it; the allow-list's own
// QE cases are in core-host-globals-allowlist-qe.test.ts. Lints source text under virtual
// paths against the real eslint.config.js with the type-aware layer off, as
// core-host-globals.test.ts does. Each case asserts that the named rule reports, not an
// exact error count, because one name can trip more than one rule.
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
const CORE_TIERS = [BOOK, CONTEXT, MODEL];

async function lint(code: string, virtualPath: string) {
  const [result] = await eslint.lintText(`${code}\nexport {};\n`, {
    filePath: `${root}${virtualPath}`,
  });
  const messages = result?.messages ?? [];
  expect(messages.filter((m) => m.fatal)).toEqual([]);
  return messages;
}

async function reports(
  code: string,
  virtualPath: string,
  ruleId: string,
  name?: string,
): Promise<boolean> {
  return (await lint(code, virtualPath)).some(
    (m) =>
      m.ruleId === ruleId &&
      (name === undefined || m.message.includes(`'${name}'`)),
  );
}

describe("CAP-073 QE: a refused global does not slip through the global object", () => {
  for (const file of CORE_TIERS) {
    it.each([
      ["globalThis.setTimeout(() => {}, 0);", "globalThis"],
      ["globalThis.File;", "globalThis"],
      ["globalThis?.URL;", "globalThis"],
      ['globalThis["console"];', "globalThis"],
      [
        "const { File: F, structuredClone: sc } = globalThis; sc(F);",
        "globalThis",
      ],
      ["global.setTimeout(() => {}, 0);", "global"],
      ["export const t = typeof File;", "File"],
      ["export const E = Event;", "Event"],
      ["const { createObjectURL } = URL; export { createObjectURL };", "URL"],
    ])(`refuses %s in ${file} by no-restricted-globals`, async (code, name) => {
      expect(await reports(code, file, "no-restricted-globals", name)).toBe(
        true,
      );
    });
  }
});

describe("CAP-073 QE: shadowing a name is not a global read", () => {
  it.each([
    "const Buffer = 1; export const b = Buffer;",
    "const URL = 1; export const u = URL;",
    "export function f(Event: number) { return Event; }",
    'export function g(console: { log(s: string): void }) { console.log("x"); }',
  ])("accepts %s in src/core/model", async (code) => {
    const messages = await lint(code, MODEL);
    expect(
      messages.filter(
        (m) => m.ruleId === "no-undef" || m.ruleId === "no-restricted-globals",
      ),
    ).toEqual([]);
  });
});

describe("CAP-073 QE: process stays read-only where it is allowed", () => {
  it.each([
    "export const e = process.env;",
    'export const e = process["env"];',
    "export const e = process?.env;",
    "const { env } = process; export { env };",
    "const { env: { HOME } } = process; export { HOME };",
    'process.env.X = "y";',
  ])("keeps process.env out of src/core/book: %s", async (code) => {
    expect(
      await reports(code, BOOK, "no-restricted-properties", "process.env"),
    ).toBe(true);
  });

  it.each([CONTEXT, "src/core/artifacts/x.ts", MODEL])(
    "keeps the process ban in %s",
    async (file) => {
      expect(
        await reports(
          "export const p = process.pid;",
          file,
          "no-restricted-globals",
          "process",
        ),
      ).toBe(true);
    },
  );

  it.each([MODEL, CONTEXT])(
    "allows Buffer and TextEncoder in %s",
    async (file) => {
      const messages = await lint(
        'export const b = Buffer.from("a"); export const t = new TextEncoder();',
        file,
      );
      expect(
        messages.filter(
          (m) =>
            m.ruleId === "no-undef" || m.ruleId === "no-restricted-globals",
        ),
      ).toEqual([]);
    },
  );
});

describe("CAP-073 QE: the File, Event and URL bans stop at src/core", () => {
  it.each(["src/index.ts", "src/cli/sub/x.ts"])(
    "leaves no-undef and the bans off in %s",
    async (file) => {
      const messages = await lint(
        'structuredClone({}); console.log("x"); new URL("https://example.invalid"); new Event("x");',
        file,
      );
      expect(
        messages.filter(
          (m) =>
            m.ruleId === "no-undef" || m.ruleId === "no-restricted-globals",
        ),
      ).toEqual([]);
    },
  );
});

describe("CAP-073 QE: a template import the checker cannot read is a lint error", () => {
  it("refuses import() with a template specifier in src/core/model", async () => {
    expect(
      await reports(
        "export const f = (n: string) => import(`../book/${n}.js`);",
        MODEL,
        "no-restricted-syntax",
      ),
    ).toBe(true);
  });
});
