// CAP-073 QE (ADR-0002 rule 2, gf-arch40): edge cases of the src/core host-global allow-list
// (no-undef on, four readonly names) that criteria 8 and 9 do not name. Every case here
// depends on the allow-list block, so this file goes with it on an owner veto. Lints source
// text under virtual paths against the real eslint.config.js with the type-aware layer off,
// as core-host-globals.test.ts does. Each case asserts that the named rule reports, not an
// exact error count.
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

async function reports(
  code: string,
  virtualPath: string,
  ruleId: string,
  name: string,
): Promise<boolean> {
  const [result] = await eslint.lintText(`${code}\nexport {};\n`, {
    filePath: `${root}${virtualPath}`,
  });
  const messages = result?.messages ?? [];
  expect(messages.filter((m) => m.fatal)).toEqual([]);
  return messages.some(
    (m) => m.ruleId === ruleId && m.message.includes(`'${name}'`),
  );
}

describe("CAP-073 QE: window, self and a typeof guard do not reach a host global", () => {
  for (const file of CORE_TIERS) {
    it.each([
      ["window.setTimeout(() => {}, 0);", "window"],
      ["window?.console;", "window"],
      ["self.setTimeout(() => {}, 0);", "self"],
      [
        'export const x = typeof structuredClone === "function" ? structuredClone(1) : 1;',
        "structuredClone",
      ],
    ])(`refuses %s in ${file}`, async (code, name) => {
      expect(await reports(code, file, "no-undef", name)).toBe(true);
    });
  }
});

describe("CAP-073 QE: type references to host globals are refused", () => {
  it.each([
    ["export type T = typeof setTimeout;", "setTimeout"],
    ["export type T = ReturnType<typeof console.log>;", "console"],
    ["export let e: BufferEncoding | undefined;", "BufferEncoding"],
    ["export let e: NodeJS.ProcessEnv | undefined;", "NodeJS"],
  ])("refuses %s in src/core/book", async (code, name) => {
    expect(await reports(code, BOOK, "no-undef", name)).toBe(true);
  });
});

describe("CAP-073 QE: a file cannot widen the allow-list", () => {
  it("ignores a /* global */ comment in src/core (noInlineConfig)", async () => {
    expect(
      await reports(
        "/* global setTimeout */\nsetTimeout(() => {}, 0);",
        BOOK,
        "no-undef",
        "setTimeout",
      ),
    ).toBe(true);
  });

  it("does not let declare global add a name", async () => {
    expect(
      await reports(
        "declare global { var setInterval: (f: () => void, n: number) => number; }\nsetInterval(() => {}, 1);",
        BOOK,
        "no-undef",
        "setInterval",
      ),
    ).toBe(true);
  });
});

describe("CAP-073 QE: the four names are readonly", () => {
  it.each([
    ["process = {} as never;", "process"],
    ["Buffer = {} as never;", "Buffer"],
    ["TextEncoder = {} as never;", "TextEncoder"],
    ["TextDecoder = {} as never;", "TextDecoder"],
  ])("refuses %s in src/core/book", async (code, name) => {
    expect(await reports(code, BOOK, "no-global-assign", name)).toBe(true);
  });
});

describe("CAP-073 QE: other host globals are refused", () => {
  it.each([
    ["queueMicrotask(() => {});", "queueMicrotask"],
    ["setImmediate(() => {});", "setImmediate"],
    ["setInterval(() => {}, 1);", "setInterval"],
    ["new AbortController();", "AbortController"],
    ["AbortSignal.timeout(1);", "AbortSignal"],
    ['new Blob(["a"]);', "Blob"],
    ['new CustomEvent("x");', "CustomEvent"],
    ["new EventTarget();", "EventTarget"],
    ["new MessageChannel();", "MessageChannel"],
    ['new BroadcastChannel("x");', "BroadcastChannel"],
    ["new URLSearchParams();", "URLSearchParams"],
    ["WebAssembly.validate(new Uint8Array());", "WebAssembly"],
    ['atob("a");', "atob"],
    ["export const d = __dirname;", "__dirname"],
  ])("refuses %s in src/core/book", async (code, name) => {
    expect(await reports(code, BOOK, "no-undef", name)).toBe(true);
  });

  it.each([
    "src/core/x.cts",
    "src/core/x.d.ts",
    "src/core/positions/deep/x.ts",
  ])("refuses structuredClone in %s", async (file) => {
    expect(
      await reports(
        "structuredClone({});",
        file,
        "no-undef",
        "structuredClone",
      ),
    ).toBe(true);
  });
});
