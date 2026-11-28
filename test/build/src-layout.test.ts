// ADR-0002 rule 2 (gf-arch15, CAP-056): the lint tiers are drawn by folder and file
// extension, so the tracked files under src/ must keep that layout, use a TypeScript
// extension, and src/core must import only src/core, node:*, yaml and zod.
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, mkdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import path from "node:path/posix";
import { fileURLToPath } from "node:url";
import ts from "typescript";
import { describe, expect, it } from "vitest";

const root = fileURLToPath(new URL("../../", import.meta.url));

function checkSrc(
  files: readonly string[],
  read: (file: string) => string,
): string[] {
  const failures: string[] = [];
  for (const file of files) {
    if (
      file !== "src/index.ts" &&
      !file.startsWith("src/cli/") &&
      !file.startsWith("src/core/")
    ) {
      failures.push(`${file}: layout rule`);
    }
    if (!/\.(?:ts|mts|cts)$/.test(file)) {
      failures.push(`${file}: file-type rule`);
    }
    if (!file.startsWith("src/core/")) continue;
    for (const { fileName } of ts.preProcessFile(read(file), true, true)
      .importedFiles) {
      const ok = fileName.startsWith(".")
        ? /^src\/core(?:\/|$)/.test(
            path.normalize(path.join(path.dirname(file), fileName)),
          )
        : /^(?:node:.+|(?:yaml|zod)(?:\/.*)?)$/.test(fileName);
      if (!ok) failures.push(`${file}: import-boundary rule: ${fileName}`);
    }
  }
  return failures;
}

// GIT_* is stripped so a hook-set GIT_DIR or GIT_INDEX_FILE can neither redirect the
// read nor let the temp-repo case touch the real repository's index.
function gitEnv(): NodeJS.ProcessEnv {
  return Object.fromEntries(
    Object.entries(process.env).filter(([key]) => !key.startsWith("GIT_")),
  );
}

function trackedSrc(cwd: string): string[] {
  const out = execFileSync("git", ["ls-files", "-z", "--", "src"], {
    cwd,
    env: gitEnv(),
    encoding: "utf8",
  });
  return out.split("\0").filter((name) => name !== "");
}

const none = () => "";
const reading = (text: string) => () => text;

describe("src layout, file types and src/core import boundary", () => {
  it.each([
    "src/core/model/x",
    "src/core/model/x.JS",
    "src/core/model/x.jsx",
    "src/core/model/x.es6",
    "src/cli/x.js",
  ])("rejects %s by file type", (file) => {
    const found = checkSrc([file], none);
    expect(found.some((m) => m.includes(file) && m.includes("file-type"))).toBe(
      true,
    );
    expect(found.filter((m) => m.includes("layout"))).toEqual([]);
  });

  it.each(["src/Core/x.ts", "src/util/x.ts", "src/x.ts"])(
    "rejects %s by layout",
    (file) => {
      const found = checkSrc([file], none);
      expect(found).toHaveLength(1);
      expect(found[0]).toContain(file);
      expect(found[0]).toContain("layout");
    },
  );

  it.each([
    'import a from "../../cli/main.js";',
    'import "../../index.js";',
    'import { readFile } from "fs";',
    'import t from "util/types";',
    'export * from "../../cli/x.js";',
    'import type { Profile } from "../../cli/commands.js";',
  ])("rejects %s in src/core", (text) => {
    const found = checkSrc(["src/core/model/x.ts"], reading(text));
    expect(found).toHaveLength(1);
    expect(found[0]).toContain("src/core/model/x.ts");
    expect(found[0]).toContain("import-boundary");
  });

  it("accepts the allowed imports and TypeScript file types", () => {
    const text = [
      'import { readFile } from "node:fs/promises";',
      'import { parse } from "yaml";',
      'import { z } from "zod";',
      'import { z as v4 } from "zod/v4";',
      'import { order } from "../model/order.js";',
    ].join("\n");
    const files = [
      "src/core/book/x.ts",
      "src/core/model/x.d.ts",
      "src/core/model/x.mts",
      "src/core/model/x.cts",
    ];
    const read = (file: string) =>
      file === "src/core/book/x.ts" ? text : "export {};";
    expect(checkSrc(files, read)).toEqual([]);
  });

  it("does not apply the import boundary outside src/core", () => {
    const text = 'import { r } from "../core/result.js";\nimport fs from "fs";';
    expect(checkSrc(["src/cli/x.ts"], reading(text))).toEqual([]);
  });

  it("passes on the tracked files of this repository", () => {
    const files = trackedSrc(root);
    expect(files).toContain("src/index.ts");
    expect(checkSrc(files, (f) => readFileSync(join(root, f), "utf8"))).toEqual(
      [],
    );
  });

  it("ignores untracked files such as .DS_Store", () => {
    const dir = mkdtempSync(join(tmpdir(), "src-layout-"));
    try {
      const env = gitEnv();
      execFileSync("git", ["init", "-q"], { cwd: dir, env });
      mkdirSync(join(dir, "src/core"), { recursive: true });
      writeFileSync(join(dir, "src/core/a.ts"), "export {};");
      writeFileSync(join(dir, "src/core/.DS_Store"), "");
      execFileSync("git", ["add", "src/core/a.ts"], { cwd: dir, env });
      expect(trackedSrc(dir)).toEqual(["src/core/a.ts"]);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});
