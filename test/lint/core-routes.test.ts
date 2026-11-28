// CAP-052: routes to a network or code-loading module, the process global, more clock
// reads and code built at run time (ADR-0002 rule 2, gf-arch13 and gf-arch14; L1 to L4).
// Lints source text under virtual paths against the real eslint.config.js, with the
// type-aware layer off (as node-util-ban.test.ts does). Each positive case asserts the
// rule id and the ADR tag in the message, which separates the new bans from old entries.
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
const ARTIFACTS = "src/core/artifacts/x.ts";
const MODEL = "src/core/model/x.ts";
const CLI = "src/cli/x.ts";

async function lint(code: string, virtualPath: string) {
  const [result] = await eslint.lintText(`${code}\nexport {};\n`, {
    filePath: `${root}${virtualPath}`,
  });
  const messages = result?.messages ?? [];
  expect(messages.filter((m) => m.fatal)).toEqual([]);
  return messages;
}

async function expectRule(
  code: string,
  file: string,
  ruleId: string,
  tag?: string,
) {
  const found = (await lint(code, file)).filter((m) => m.ruleId === ruleId);
  expect(found.length).toBeGreaterThan(0);
  if (tag !== undefined) {
    expect(found.some((m) => m.message.includes(tag))).toBe(true);
  }
}

async function expectNone(code: string, file: string, ruleId: string) {
  const messages = await lint(code, file);
  expect(messages.filter((m) => m.ruleId === ruleId)).toEqual([]);
}

const restricted = [
  "no-restricted-globals",
  "no-restricted-properties",
  "no-restricted-syntax",
  "no-restricted-imports",
];

async function expectNoRestricted(code: string, file: string) {
  const messages = await lint(code, file);
  expect(
    messages.filter((m) => m.ruleId !== null && restricted.includes(m.ruleId)),
  ).toEqual([]);
}

const createRequire = 'import { createRequire } from "node:module";';
const createRequireBare = 'import { createRequire } from "module";';
const dynamicImport = 'const m = await import("node:net");';
const requireCall = 'const http = require("node:http");';
const getBuiltin = 'process.getBuiltinModule("node:net");';
const exitCode = "process.exitCode = 1;";
const clockReads = [
  "performance.timeOrigin;",
  "performance.now();",
  "process.hrtime();",
  "process.hrtime.bigint();",
  "process.uptime();",
];
const evalCall = 'eval("1");';
const newFunction = 'new Function("return 1");';
const temporal = [
  "Temporal.Now.instant();",
  'Temporal.PlainDate.from("2026-01-01");',
];
const gf14Modules = [
  "node:http2",
  "http2",
  "node:inspector",
  "inspector",
  "node:vm",
  "vm",
  "node:worker_threads",
  "worker_threads",
];
const moduleImports = gf14Modules.map((s) => `import * as m from "${s}";`);
const moduleRequire = 'module.require("node:net");';
const bindings = [
  'process.binding("tcp_wrap");',
  'process.dlopen(m, "x.node");',
];
const randomValues = "crypto.getRandomValues(new Uint8Array(4));";

const inTiers = (codes: string[], files: string[]) =>
  codes.flatMap((code) => files.map((file) => [code, file] as const));

describe("criterion 1: node:module and module imports (L1)", () => {
  it.each(inTiers([createRequire, createRequireBare], [MODEL, BOOK]))(
    "flags %s as %s",
    async (code, file) => {
      await expectRule(code, file, "no-restricted-imports", "gf-arch14");
    },
  );
});

describe("criterion 2: dynamic import() (L1)", () => {
  it.each([BOOK, CONTEXT, MODEL])("flags import() as %s", async (file) => {
    await expectRule(dynamicImport, file, "no-restricted-syntax", "gf-arch14");
  });
});

describe("criterion 3: the require global (L1)", () => {
  it("flags require as book", async () => {
    await expectRule(requireCall, BOOK, "no-restricted-globals", "gf-arch14");
  });
});

describe("criterion 4: process.getBuiltinModule (L1)", () => {
  it("flags it as book", async () => {
    await expectRule(getBuiltin, BOOK, "no-restricted-properties", "gf-arch14");
  });
});

describe("criterion 5: the process global in tiers (b) and (c) (L2)", () => {
  it.each([MODEL, ARTIFACTS, CONTEXT])("flags process as %s", async (file) => {
    await expectRule(exitCode, file, "no-restricted-globals", "gf-arch14");
  });

  it("reports no process global error as book", async () => {
    await expectNone(exitCode, BOOK, "no-restricted-globals");
  });
});

describe("criterion 6: clock reads under rule 1 (L3)", () => {
  it.each(clockReads)("flags %s as book", async (code) => {
    const found = (await lint(code, BOOK)).filter(
      (m) =>
        (m.ruleId === "no-restricted-globals" ||
          m.ruleId === "no-restricted-properties") &&
        m.message.includes("gf-arch14"),
    );
    expect(found.length).toBeGreaterThan(0);
  });
});

describe("criterion 7: eval and new Function (L4)", () => {
  it.each([MODEL, CLI])("flags eval as %s", async (file) => {
    await expectRule(evalCall, file, "no-eval");
  });

  it.each([MODEL, CLI])("flags new Function as %s", async (file) => {
    await expectRule(newFunction, file, "no-new-func");
  });
});

describe("criterion 8: the core bans stay scoped to src/core", () => {
  it.each([
    createRequire,
    createRequireBare,
    dynamicImport,
    requireCall,
    getBuiltin,
    exitCode,
    ...clockReads,
    ...temporal,
    ...moduleImports,
    moduleRequire,
    ...bindings,
    randomValues,
  ])("reports no restricted finding for %s as cli", async (code) => {
    await expectNoRestricted(code, CLI);
  });
});

describe("criterion 11: the Temporal global (gf-arch13)", () => {
  it.each(inTiers(temporal, [BOOK, MODEL]))(
    "flags %s as %s",
    async (code, file) => {
      await expectRule(code, file, "no-restricted-globals", "gf-arch13");
    },
  );

  it.each(temporal)("reports no Temporal error for %s as cli", async (code) => {
    await expectNone(code, CLI, "no-restricted-globals");
  });
});

describe("criterion 12: node:http2, node:inspector, node:vm, node:worker_threads (gf-arch14)", () => {
  it.each(inTiers(moduleImports, [BOOK, MODEL]))(
    "flags %s as %s",
    async (code, file) => {
      await expectRule(code, file, "no-restricted-imports", "gf-arch14");
    },
  );

  it.each(moduleImports)("allows %s as cli", async (code) => {
    await expectNone(code, CLI, "no-restricted-imports");
  });
});

describe("criterion 13: the module global (gf-arch14)", () => {
  it("flags module.require as book", async () => {
    await expectRule(moduleRequire, BOOK, "no-restricted-globals", "gf-arch14");
  });

  it("reports no module global error as cli", async () => {
    await expectNone(moduleRequire, CLI, "no-restricted-globals");
  });
});

describe("criterion 14: process.binding and process.dlopen (gf-arch14)", () => {
  it.each(bindings)("flags %s as book", async (code) => {
    await expectRule(code, BOOK, "no-restricted-properties", "gf-arch14");
  });

  it.each(bindings)("reports no property error for %s as cli", async (code) => {
    await expectNone(code, CLI, "no-restricted-properties");
  });
});

describe("criterion 15: crypto.getRandomValues (gf-arch14)", () => {
  it("flags it as book", async () => {
    await expectRule(
      randomValues,
      BOOK,
      "no-restricted-properties",
      "gf-arch14",
    );
  });

  it("reports no property error as cli", async () => {
    await expectNone(randomValues, CLI, "no-restricted-properties");
  });
});
