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

// The 3 input-file codes (ADR-0026 gf-arch15, CAP-057), each an exit-2 error.
const INPUT_FILE = [
  "INPUT_FILE_UNREADABLE",
  "INPUT_FILE_NOT_REGULAR",
  "INPUT_FILE_TOO_LARGE",
];

// The 4 stored-version and position-store codes CAP-015 adds (ADR-0004, ADR-0014,
// ADR-0026 gf-arch22 items 3 and 4): three exit-2 errors and one warning.
const CAP015 = [
  "FILE_MODIFIED",
  "FILE_MISSING",
  "NO_CHANGE",
  "AS_OF_BEFORE_HEAD",
];

// The ADR-0026 hints, as docs/commands.md lists them under `### Input files`.
const INPUT_FILE_HINTS: Record<string, string> = {
  INPUT_FILE_UNREADABLE: "check the path and its permissions",
  INPUT_FILE_NOT_REGULAR: "pass a regular file",
  INPUT_FILE_TOO_LARGE:
    "the limit is 1048576 bytes (1 MiB); split the file, for example one import per account",
};

// The 3 approval codes (ADR-0012, CAP-012), each an exit-2 error.
const APPROVAL = [
  "APPROVAL_MODE_UNSUPPORTED",
  "APPROVAL_NOT_APPLICABLE",
  "APPROVAL_REQUIRED",
];

// The 5 doctor codes CAP-008 adds (ADR-0004 gf-arch24 item 7), each an exit-2
// error. FILE_MODIFIED and FILE_MISSING are CAP-015's, reused.
const CAP008 = [
  "CHAIN_BROKEN",
  "FILE_UNTRACKED",
  "INSTALL_DRIFT",
  "OWNER_EDIT",
  "UNCOMMITTED",
];

// The version write cap (ADR-0006 "The write cap", ADR-0026 gf-arch39, CAP-074):
// one exit-2 error.
const WRITE_CAP = ["VERSION_TOO_LARGE"];

// The ambiguous short reference (ADR-0026 gf-arch22 item 3, CAP-062): one exit-2 error.
const CAP062 = ["REF_AMBIGUOUS"];

// Out-of-band edits and ledger adopt (ADR-0011 gf-arch52 Q1 and Q3, CAP-009):
// one warning and one exit-2 error.
const CAP009 = ["OUT_OF_BAND_PENDING", "NOT_ADOPTABLE"];
// The policy check (CAP-010): ADR-0026 gf-arch25, ADR-0018, ADR-0014, ADR-0009,
// ADR-0017. VERSION_TOO_LARGE is CAP-074's (WRITE_CAP), so CAP-010 adds 6.
const CAP010 = [
  "YAML_MALFORMED",
  "VALUE_MISSING",
  "VALUE_INVALID",
  "INSTRUMENT_UNKNOWN",
  "SLEEVE_IN_USE",
  "EXCESS_LABELS_UNAVAILABLE",
];
// The instrument master writer (CAP-011): ADR-0009 and ADR-0026 gf-arch25 (C4:
// SLEEVE_UNKNOWN is the instruments set code). One exit-2 error and one warning;
// VERSION_TOO_LARGE, FILE_* and NO_CHANGE are reused (ADR-0026 gf-arch76).
const CAP011 = ["SLEEVE_UNKNOWN", "SLEEVES_UNCHECKED"];
// prices set (CAP-021): DECIMAL_INVALID (ADR-0026 gf-arch13 and gf-arch81 E3) and
// PRICE_CONFLICT (ADR-0011 gf-arch53). Two exit-2 errors; the rest are reused.
const CAP021 = ["DECIMAL_INVALID", "PRICE_CONFLICT"];
// positions import (CAP-017): the six CSV_* and COLUMN_* codes (ADR-0026 gf-arch13),
// HEAD_MOVED (ADR-0014), ROW_UNMAPPED (ADR-0007) and the warning CASH_NEGATIVE (ADR-0018).
const CAP017 = [
  "CSV_ENCODING_UNSUPPORTED",
  "CSV_SEPARATOR_UNSUPPORTED",
  "CSV_MALFORMED",
  "COLUMN_MISSING",
  "COLUMN_UNKNOWN",
  "COLUMN_DUPLICATE",
  "HEAD_MOVED",
  "ROW_UNMAPPED",
  "CASH_NEGATIVE",
];
// compute (CAP-022): WEIGHTS_UNAVAILABLE (ADR-0017 decision 9). One warning.
const CAP022 = ["WEIGHTS_UNAVAILABLE"];
// run manifests (CAP-024): RUN_NOT_FOUND (ADR-0030 decision 5).
const CAP024 = ["RUN_NOT_FOUND"];
// the open-run check (CAP-145): RUN_NOT_OPEN (ADR-0013, ADR-0030 decision 13).
const CAP145 = ["RUN_NOT_OPEN"];
// context packs (CAP-026): PACK_REQUIRED_OVER_BUDGET (ADR-0008, ADR-0032 decision 3).
const CAP026 = ["PACK_REQUIRED_OVER_BUDGET"];
// run start while a run is open (CAP-025): RUN_OPEN (ADR-0013, ADR-0030 decision 12).
const CAP025 = ["RUN_OPEN"];
// context --run at another as-of than its run's (CAP-166): AS_OF_MISMATCH
// (ADR-0010 "One as-of", ADR-0032 decision 7).
const CAP166 = ["AS_OF_MISMATCH"];
// adapter generate (CAP-041): ADR-0005 rule 2, ADR-0036 decisions 5 and 6. Three
// exit-2 errors, one exit-1 error (KIT_INVALID) and one warning.
const CAP041 = [
  "ADAPTER_TARGET_REFUSED",
  "ADAPTER_FILE_CONFLICT",
  "HARNESS_UNAVAILABLE",
  "KIT_INVALID",
  "ADAPTER_ANCESTOR_FILE",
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
  it("holds exactly the 33 seeded codes, the 6 CAP-007 codes, the 3 input-file codes, the 4 CAP-015 codes, the 3 approval codes, the 5 CAP-008 codes, the write-cap code, the CAP-062 code, the 2 CAP-009 codes, the 6 CAP-010 codes, the 2 CAP-011 codes, the 2 CAP-021 codes, the 9 CAP-017 codes, the WEIGHTS_UNAVAILABLE code, the RUN_NOT_FOUND code, the RUN_NOT_OPEN code, the PACK_REQUIRED_OVER_BUDGET code, the RUN_OPEN code, the AS_OF_MISMATCH code and the 5 CAP-041 codes", () => {
    expect(SEED).toHaveLength(33);
    expect(CAP007).toHaveLength(6);
    expect(INPUT_FILE).toHaveLength(3);
    expect(CAP015).toHaveLength(4);
    expect(APPROVAL).toHaveLength(3);
    expect(CAP008).toHaveLength(5);
    expect(WRITE_CAP).toHaveLength(1);
    expect(CAP062).toHaveLength(1);
    expect(CAP009).toHaveLength(2);
    expect(keys).toHaveLength(88);
    expect([...keys].sort()).toEqual(
      [
        ...SEED,
        ...CAP007,
        ...INPUT_FILE,
        ...CAP015,
        ...APPROVAL,
        ...CAP008,
        ...WRITE_CAP,
        ...CAP062,
        ...CAP009,
        ...CAP010,
        ...CAP011,
        ...CAP021,
        ...CAP017,
        ...CAP022,
        ...CAP024,
        ...CAP145,
        ...CAP026,
        ...CAP025,
        ...CAP166,
        ...CAP041,
      ].sort(),
    );
  });

  it("criterion 27: has the 7 doctor codes as exit-2 errors, each documented once, and GIT_FAILED keeps exit 1", () => {
    for (const code of [...CAP008, "FILE_MODIFIED", "FILE_MISSING"]) {
      expect(CODES[code as keyof typeof CODES]).toEqual({
        kind: "error",
        exit: 2,
      });
      expect(docRows().filter((row) => row.code === code)).toEqual([
        { code, kind: "error", exit: "2" },
      ]);
    }
    expect(CODES.GIT_FAILED).toEqual({ kind: "error", exit: 1 });
  });

  it("has the 6 CAP-010 codes with their ADR kinds and exits, each documented once", () => {
    expect(CAP010).toHaveLength(6);
    for (const code of CAP010) {
      const warning = code === "EXCESS_LABELS_UNAVAILABLE";
      expect(CODES[code as keyof typeof CODES]).toEqual(
        warning ? { kind: "warning", exit: null } : { kind: "error", exit: 2 },
      );
      expect(docRows().filter((row) => row.code === code)).toEqual([
        {
          code,
          kind: warning ? "warning" : "error",
          exit: warning ? "none" : "2",
        },
      ]);
    }
  });

  it("has the 2 CAP-011 codes with their ADR-0009 kinds and exits, each documented once for instruments set", () => {
    expect(CAP011).toHaveLength(2);
    for (const code of CAP011) {
      const warning = code === "SLEEVES_UNCHECKED";
      expect(CODES[code as keyof typeof CODES]).toEqual(
        warning ? { kind: "warning", exit: null } : { kind: "error", exit: 2 },
      );
      expect(docRows().filter((row) => row.code === code)).toEqual([
        {
          code,
          kind: warning ? "warning" : "error",
          exit: warning ? "none" : "2",
        },
      ]);
    }
  });

  it("CAP-011: the VERSION_TOO_LARGE, FILE_MODIFIED and FILE_MISSING rows name instruments set and unknowns.yaml", () => {
    const doc = readFileSync(
      new URL("../../docs/commands.md", import.meta.url),
      "utf8",
    );
    const cell = (code: string) =>
      (doc.split("\n").find((l) => l.startsWith(`| \`${code}\` `)) ?? "").split(
        "|",
      )[4] ?? "";
    expect(cell("VERSION_TOO_LARGE")).toContain("`instruments set`");
    expect(cell("FILE_MODIFIED")).toContain("`unknowns.yaml`");
    expect(cell("FILE_MISSING")).toContain("`unknowns.yaml`");
    expect(cell("SLEEVE_UNKNOWN")).toContain("`instruments set`");
    expect(cell("SLEEVES_UNCHECKED")).toContain("`instruments set`");
  });

  it("CAP-021 T1: DECIMAL_INVALID and PRICE_CONFLICT are exit-2 errors documented once for prices set, and the reused codes' rows name prices set", () => {
    const doc = readFileSync(
      new URL("../../docs/commands.md", import.meta.url),
      "utf8",
    );
    const cell = (code: string) =>
      (doc.split("\n").find((l) => l.startsWith(`| \`${code}\` `)) ?? "").split(
        "|",
      )[4] ?? "";
    for (const code of ["DECIMAL_INVALID", "PRICE_CONFLICT"]) {
      expect(CODES[code as keyof typeof CODES]).toEqual({
        kind: "error",
        exit: 2,
      });
      expect(docRows().filter((row) => row.code === code)).toEqual([
        { code, kind: "error", exit: "2" },
      ]);
      expect(cell(code)).toContain("`prices set`");
    }
    for (const code of [
      "CURRENCY_MISMATCH",
      "INSTRUMENT_UNKNOWN",
      "VALUE_INVALID",
      "NO_CHANGE",
      "FILE_MODIFIED",
      "VERSION_TOO_LARGE",
    ]) {
      expect({ code, cell: cell(code) }).toEqual({
        code,
        cell: expect.stringContaining("`prices set`") as unknown,
      });
    }
  });

  it("has the CAP-015 codes with their ADR kinds and exits, documented", () => {
    const expected: Record<string, { kind: string; exit: 2 | null }> = {
      FILE_MODIFIED: { kind: "error", exit: 2 },
      FILE_MISSING: { kind: "error", exit: 2 },
      NO_CHANGE: { kind: "warning", exit: null },
      AS_OF_BEFORE_HEAD: { kind: "error", exit: 2 },
    };
    for (const code of CAP015) {
      const want = expected[code];
      expect(CODES[code as keyof typeof CODES]).toEqual(want);
      expect(docRows()).toContainEqual({
        code,
        kind: want?.kind,
        exit: want?.exit === null ? "none" : "2",
      });
    }
  });

  it("has the 3 approval codes as exit-2 errors, each documented once", () => {
    for (const code of APPROVAL) {
      expect(CODES[code as keyof typeof CODES]).toEqual({
        kind: "error",
        exit: 2,
      });
      expect(docRows().filter((row) => row.code === code)).toEqual([
        { code, kind: "error", exit: "2" },
      ]);
    }
  });

  it("has VERSION_TOO_LARGE as an exit-2 error, documented once with its ADR-0026 hint", () => {
    const doc = readFileSync(
      new URL("../../docs/commands.md", import.meta.url),
      "utf8",
    );
    expect(CODES.VERSION_TOO_LARGE).toEqual({ kind: "error", exit: 2 });
    expect(docRows().filter((r) => r.code === "VERSION_TOO_LARGE")).toEqual([
      { code: "VERSION_TOO_LARGE", kind: "error", exit: "2" },
    ]);
    expect(doc).toContain(
      "\n- `VERSION_TOO_LARGE`: a version holds every account's rows, or the whole policy; the limit is 16777216 bytes (16 MiB)\n",
    );
    const line = doc
      .split("\n")
      .find((l) => l.startsWith("| `VERSION_TOO_LARGE` "));
    const commands = (line ?? "").split("|")[4]?.trim();
    expect(commands).toMatch(/^every command that writes a stored version/);
    expect(line).toContain("ADR-0026 (gf-arch39)");
  });

  it("has REF_AMBIGUOUS as an exit-2 error, documented exactly once for positions diff", () => {
    expect(CODES.REF_AMBIGUOUS).toEqual({ kind: "error", exit: 2 });
    expect(docRows().filter((r) => r.code === "REF_AMBIGUOUS")).toEqual([
      { code: "REF_AMBIGUOUS", kind: "error", exit: "2" },
    ]);
  });

  it("has the 3 input-file codes as exit-2 errors with their ADR-0026 hints documented", () => {
    const doc = readFileSync(
      new URL("../../docs/commands.md", import.meta.url),
      "utf8",
    );
    for (const code of INPUT_FILE) {
      expect(CODES[code as keyof typeof CODES]).toEqual({
        kind: "error",
        exit: 2,
      });
      expect(docRows()).toContainEqual({ code, kind: "error", exit: "2" });
      expect(doc).toContain(`\n- \`${code}\`: ${INPUT_FILE_HINTS[code]}\n`);
    }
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
    expect(warnings).toEqual([
      "DISPATCH_FORCED",
      "LOCK_BROKEN",
      "NO_CHANGE",
      "OUT_OF_BAND_PENDING",
      "EXCESS_LABELS_UNAVAILABLE",
      "SLEEVES_UNCHECKED",
      "CASH_NEGATIVE",
      "WEIGHTS_UNAVAILABLE",
      "ADAPTER_ANCESTOR_FILE",
    ]);
    const exit1 = keys.filter((k) => CODES[k as keyof typeof CODES].exit === 1);
    expect(exit1).toEqual([
      "INTERNAL_ERROR",
      "BOOK_LOCKED",
      "GIT_FAILED",
      "KIT_INVALID",
    ]);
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

  it("CAP-022 criterion 21: WEIGHTS_UNAVAILABLE is a warning with no exit, documented once for compute", () => {
    expect(CODES.WEIGHTS_UNAVAILABLE).toEqual({ kind: "warning", exit: null });
    expect(
      docRows().filter((row) => row.code === "WEIGHTS_UNAVAILABLE"),
    ).toEqual([{ code: "WEIGHTS_UNAVAILABLE", kind: "warning", exit: "none" }]);
    const doc = readFileSync(
      new URL("../../docs/commands.md", import.meta.url),
      "utf8",
    );
    const cell = (code: string) =>
      (doc.split("\n").find((l) => l.startsWith(`| \`${code}\` `)) ?? "").split(
        "|",
      )[4] ?? "";
    expect(cell("WEIGHTS_UNAVAILABLE").trim()).toBe(
      "`compute`; `render` (`weights`, `drift`, `cash-buckets`, `caps`, `concentration`)",
    );
    expect(cell("EXCESS_LABELS_UNAVAILABLE")).toContain("`compute`");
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
