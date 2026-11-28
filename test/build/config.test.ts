// Build guard (Architect ruling 2): the emit config must not compile JavaScript, so
// a JS file in src cannot reach dist. tsconfig.json keeps allowJs/checkJs on to
// type-check scripts/**/*.mjs, so only the build config turns them off.
import { fileURLToPath } from "node:url";
import ts from "typescript";
import { describe, expect, it } from "vitest";

function parse(file: string) {
  const path = fileURLToPath(new URL(`../../${file}`, import.meta.url));
  const parsed = ts.getParsedCommandLineOfConfigFile(
    path,
    {},
    {
      ...ts.sys,
      onUnRecoverableConfigFileDiagnostic: (d) => {
        throw new Error(ts.flattenDiagnosticMessageText(d.messageText, "\n"));
      },
    },
  );
  if (!parsed) throw new Error(`cannot parse ${file}`);
  return parsed;
}

describe("tsconfig JavaScript options", () => {
  it("tsconfig.build.json does not compile or check JavaScript", () => {
    const { options, errors } = parse("tsconfig.build.json");
    expect(errors).toEqual([]);
    expect(options.allowJs).toBe(false);
    expect(options.checkJs).toBe(false);
  });

  it("tsconfig.json still type-checks JavaScript", () => {
    const { options } = parse("tsconfig.json");
    expect(options.allowJs).toBe(true);
    expect(options.checkJs).toBe(true);
  });
});
