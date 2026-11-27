// Lint scope (ADR-0002 rule 2, gf-arch6): only the grugops kit under tools/grugops/
// is ignored; any capdesk script placed elsewhere under tools/ is linted.
import { fileURLToPath } from "node:url";
import { ESLint } from "eslint";
import { describe, expect, it } from "vitest";

const root = fileURLToPath(new URL("../../", import.meta.url));
const eslint = new ESLint({ cwd: root });

describe("lint scope", () => {
  it("ignores the grugops kit tooling", async () => {
    expect(await eslint.isPathIgnored(`${root}tools/grugops/note.js`)).toBe(
      true,
    );
  });

  it("lints other files under tools/", async () => {
    expect(await eslint.isPathIgnored(`${root}tools/capdesk-probe/x.js`)).toBe(
      false,
    );
  });
});
