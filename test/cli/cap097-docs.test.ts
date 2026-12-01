// CAP-097 criterion 9: docs/commands.md carries the remedy hints as the code
// gives them (ADR-0011 gf-arch58): every fixed hint constant of scan.ts (read
// from source) and T6 verbatim, the ruled texts at their places, the ledger
// adopt text and table for an untracked strategy.md, and none of the replaced
// texts left in docs/ or src/.
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { OUT_OF_BAND_PENDING } from "../../src/core/book/writer.js";
import {
  OLD_MISSING_HINT,
  OLD_POLICY_HINT,
  OLD_UNTRACKED_CORE_HINT,
  OLD_WARNING_HINT,
  R_NOTREGULAR,
  R_POLICY,
  T1,
  T2,
  T3,
  T4,
  T5,
  T6,
} from "../helpers/cap097.js";

const repo = path.resolve(import.meta.dirname, "../..");
const docs = readFileSync(path.join(repo, "docs/commands.md"), "utf8");
const lines = docs.split("\n");

/** The docs section that starts at `heading`, up to the next `###`. */
function section(heading: string): string {
  const start = docs.indexOf(heading);
  expect(start, heading).toBeGreaterThan(-1);
  const end = docs.indexOf("\n### ", start + 1);
  return docs.slice(start, end === -1 ? undefined : end);
}

/** The one docs line holding `text`. */
function lineWith(text: string): string {
  const found = lines.filter((l) => l.includes(text));
  expect(found, text).toHaveLength(1);
  return found[0] ?? "";
}

/** Every file below `dir` (relative to the repo), recursively. */
function filesBelow(dir: string): string[] {
  return readdirSync(path.join(repo, dir), {
    recursive: true,
    withFileTypes: true,
  })
    .filter((e) => e.isFile())
    .map((e) => path.join(e.parentPath, e.name));
}

describe("criterion 9: the docs carry the hints", () => {
  it("every *_HINT constant of scan.ts, and T6, appears verbatim in docs/commands.md", () => {
    const scan = readFileSync(path.join(repo, "src/core/book/scan.ts"), "utf8");
    const hints = [
      ...scan.matchAll(/const \w+_HINT =\s*"((?:[^"\\\n]|\\.)*)"/g),
    ].map((m) => m[1] ?? "");
    expect(hints.length).toBeGreaterThanOrEqual(9);
    for (const hint of [...hints, OUT_OF_BAND_PENDING.hint]) {
      expect(docs, hint).toContain(`\`${hint}\``);
    }
    expect(OUT_OF_BAND_PENDING.hint).toBe(T6);
  });

  it("the doctor hint list: T1, T2 named for strategy.md, T3 named for the config, T4 and T5", () => {
    expect(lineWith(`\`${T1}\``)).toContain("core-managed");
    expect(lineWith(`\`${T2}\``)).toContain("`strategy.md`");
    const modified = lineWith(`\`${T3}\``);
    expect(modified).toContain("`.capdesk/config.yaml`");
    expect(modified).toContain(`\`${T4}\``);
    expect(modified.startsWith("- `FILE_MODIFIED`")).toBe(true);
    expect(lineWith(`\`${T5}\``).startsWith("- `FILE_MISSING`")).toBe(true);
  });

  it("the step 2a write paragraph holds T6", () => {
    expect(lineWith(`\`${T6}\``).startsWith("**A write**")).toBe(true);
  });

  it("the ledger adopt section: strategy.md adopted when modified or new; R-policy; the three strategy.md rows name an untracked one; no new-strategy row", () => {
    const adopt = section("### `ledger adopt <path>...`");
    expect(adopt).toContain(
      "Accepted: `strategy.md` with `OWNER_EDIT` or `FILE_UNTRACKED` (modified or new), after the same rule 6 checks",
    );
    const rows = adopt.split("\n").filter((l) => l.startsWith("| "));
    expect(
      rows.find((l) => l.includes("| `policy.yaml cannot be adopted`")),
    ).toContain(`| \`${R_POLICY}\``);
    expect(
      rows.find((l) =>
        l.includes("| `strategy.md is not a regular file that can be read`"),
      ),
    ).toContain(`| \`${R_NOTREGULAR}\``);
    for (const message of [
      "strategy.md is not a regular file that can be read",
      "strategy.md is larger than 1048576 bytes",
      "strategy.md is not valid UTF-8",
    ]) {
      const row = rows.find((l) => l.includes(`| \`${message}\``)) ?? "";
      expect(row.split("|")[1], message).toContain("new");
    }
    expect(adopt).not.toContain("strategy.md is not in the ledger");
  });
});

describe("criterion 9: the replaced texts are gone", () => {
  it.each([
    ["the old UNTRACKED_CORE_HINT", OLD_UNTRACKED_CORE_HINT],
    ["the old MISSING_HINT", OLD_MISSING_HINT],
    ["the old warning hint", OLD_WARNING_HINT],
    ["the old policy hint", OLD_POLICY_HINT],
  ])("%s: 0 hits in docs/ and src/", (_, text) => {
    const hits = [...filesBelow("docs"), ...filesBelow("src")].filter((f) =>
      readFileSync(f, "utf8").includes(text),
    );
    expect(hits).toEqual([]);
  });
});
