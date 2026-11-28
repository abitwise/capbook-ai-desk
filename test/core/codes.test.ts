import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { CODES } from "../../src/core/codes.js";
import { byCodeUnit } from "../../src/core/model/order.js";

// The 33 seeded codes (CAP-006): 9 usage and internal, 11 from gf-arch4, 13 from ADR-0026.
const SEED = [
  "COMMAND_UNKNOWN",
  "FLAG_UNKNOWN",
  "FLAG_VALUE_INVALID",
  "FLAG_MISSING",
  "ARGUMENT_UNEXPECTED",
  "ARGUMENT_MISSING",
  "AS_OF_INVALID",
  "PROFILE_INVALID",
  "INTERNAL_ERROR",
  "CONFIG_INVALID",
  "DISPATCH_SETTING_INVALID",
  "DISPATCH_REQUIRED",
  "VERDICT_REQUIRED",
  "RUN_FLAG_REQUIRED",
  "VERDICT_SUBJECT_INVALID",
  "FLAG_NOT_APPLICABLE",
  "REF_NOT_FOUND",
  "REF_KIND_UNKNOWN",
  "REF_MALFORMED",
  "DISPATCH_FORCED",
  "ROW_DUPLICATE",
  "ROW_ACCOUNT_MISMATCH",
  "CURRENCY_MISMATCH",
  "BOOK_EXISTS",
  "INIT_TARGET_NOT_EMPTY",
  "NOT_A_BOOK",
  "POSITIONS_HEAD_NONE",
  "POLICY_HEAD_NONE",
  "ARTIFACT_DUPLICATE",
  "SUPERSEDES_REQUIRED",
  "NOTHING_TO_ADOPT",
  "PACK_UNDEFINED",
  "PROPOSAL_NOT_IN_RUN",
];

// The 6 guarded-writer codes CAP-007 adds (ADR-0004; plan Q3 names the last four).
const CAP007 = [
  "PROFILE_DENIED",
  "BOOK_LOCKED",
  "PATH_REFUSED",
  "FILE_IMMUTABLE",
  "GIT_FAILED",
  "LOCK_BROKEN",
];

interface Row {
  code: string;
  kind: string;
  exit: string;
}

/** The rows of the `## Codes` table in docs/commands.md (prettier pads the cells). */
function docRows(): Row[] {
  const doc = readFileSync(
    new URL("../../docs/commands.md", import.meta.url),
    "utf8",
  );
  const start = doc.indexOf("\n## Codes\n");
  expect(start).toBeGreaterThan(-1);
  const rest = doc.slice(start + "\n## Codes\n".length);
  const end = rest.search(/^## /m);
  const section = end === -1 ? rest : rest.slice(0, end);
  return section
    .split("\n")
    .filter((line) => /^\| `([A-Z][A-Z0-9_]*)` +\|/.test(line))
    .map((line) => {
      const [code = "", kind = "", exit = ""] = line
        .split("|")
        .slice(1)
        .map((cell) => cell.trim());
      return { code: code.replaceAll("`", ""), kind, exit };
    });
}

const keys = Object.keys(CODES);

describe("code registry (criterion 5)", () => {
  it("holds exactly the 33 seeded codes and the 6 CAP-007 codes", () => {
    expect(SEED).toHaveLength(33);
    expect(CAP007).toHaveLength(6);
    expect(keys).toHaveLength(39);
    expect([...keys].sort()).toEqual([...SEED, ...CAP007].sort());
  });

  it("has FLAG_MISSING as an exit-2 error", () => {
    expect(CODES.FLAG_MISSING).toEqual({ kind: "error", exit: 2 });
    expect(docRows()).toContainEqual({
      code: "FLAG_MISSING",
      kind: "error",
      exit: "2",
    });
  });

  it("uses upper snake case, exit 1 or 2 for errors, never 10", () => {
    for (const [code, entry] of Object.entries(CODES)) {
      expect(code).toMatch(/^[A-Z][A-Z0-9]*(_[A-Z0-9]+)*$/);
      if (entry.kind === "error") expect([1, 2]).toContain(entry.exit);
      else expect(entry.exit).toBeNull();
    }
    const warnings = keys.filter(
      (k) => CODES[k as keyof typeof CODES].kind === "warning",
    );
    expect(warnings).toEqual(["DISPATCH_FORCED", "LOCK_BROKEN"]);
    const exit1 = keys.filter((k) => CODES[k as keyof typeof CODES].exit === 1);
    expect(exit1).toEqual(["INTERNAL_ERROR", "BOOK_LOCKED", "GIT_FAILED"]);
  });

  it("equals the docs/commands.md codes table, 0 differences either way", () => {
    const documented = docRows().map((row) => row.code);
    const missing = keys.filter((k) => !documented.includes(k));
    const extra = documented.filter((c) => !keys.includes(c));
    expect({ missing, extra }).toEqual({ missing: [], extra: [] });
  });

  it("lists no code twice in the docs table", () => {
    const documented = docRows().map((row) => row.code);
    const twice = documented.filter((c, i) => documented.indexOf(c) !== i);
    expect(twice).toEqual([]);
  });

  it("lists the docs table in code-unit order", () => {
    const documented = docRows().map((row) => row.code);
    expect(documented).toEqual([...documented].sort(byCodeUnit));
  });

  it("documents the registry's kind and exit for every code", () => {
    for (const row of docRows()) {
      const entry = CODES[row.code as keyof typeof CODES];
      expect({ code: row.code, kind: row.kind, exit: row.exit }).toEqual({
        code: row.code,
        kind: entry.kind,
        exit: entry.exit === null ? "none" : String(entry.exit),
      });
    }
  });
});
