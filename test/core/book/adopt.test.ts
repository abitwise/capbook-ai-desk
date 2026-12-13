// CAP-009 C3-T7: `ledger adopt`'s path check (ADR-0011 gf-arch52 Q3), on
// synthetic findings. Each class row's exact message and hint (criterion 18's
// stored-version, import, policy.yaml, instruments.yaml and core-file rows),
// the first rule that applies, the order, one error per path, and the items.
import { describe, expect, it } from "vitest";
import { ADOPT_ROWS, checkAdoptPaths } from "../../../src/core/book/adopt.js";
import { bareSha256 } from "../../../src/core/book/ledger.js";
import type { Finding } from "../../../src/core/book/scan.js";
import { tempDir } from "../../helpers/book.js";

const finding = (code: Finding["code"], file: string): Finding => ({
  code,
  message: "m",
  file,
  hint: "h",
  blocking: true,
});

const config = new TextEncoder().encode("schema: 1\n");

function refusal(file: string, f: Finding[]) {
  const r = checkAdoptPaths(tempDir(), [file], f, config);
  expect(r.ok).toBe(false);
  return r.ok ? [] : r.errors;
}

describe("the class rows, exact text (criterion 18)", () => {
  it.each([
    [
      "positions/0001-0123456789abcdef.yaml",
      "a stored version cannot be adopted",
      "restore it from git, or remove it if it is new; a new version comes only from its capdesk command",
    ],
    [
      "policy/0001-0123456789abcdef.yaml",
      "a stored version cannot be adopted",
      "restore it from git, or remove it if it is new; a new version comes only from its capdesk command",
    ],
    [
      "imports/broker-a/2026-11-01.csv",
      "an imported file cannot be adopted",
      "restore it from git, or remove it if it is new; imports come only from capdesk positions import",
    ],
    [
      "policy.yaml",
      "policy.yaml cannot be adopted",
      "restore it from git, or move it out of the book if it is new; change the policy with capdesk policy set",
    ],
    [
      "instruments.yaml",
      "instruments.yaml cannot be adopted",
      "restore it from git; change the master with capdesk instruments set",
    ],
    [
      "unknowns.yaml",
      "this file is maintained by the core and cannot be adopted",
      "restore it from git, or remove it if it is new and no capdesk process is running",
    ],
    [
      ".capdesk/state.yaml",
      "this file is maintained by the core and cannot be adopted",
      "restore it from git, or remove it if it is new and no capdesk process is running",
    ],
    [
      "runs/r1/run.yaml",
      "a report or run record cannot be adopted",
      "restore it from git, or remove it if it is new; reports and run records come only from capdesk commands",
    ],
    [
      ".gitignore",
      "this path cannot be adopted",
      "restore it from git, or move it out of the book",
    ],
    [
      "prices/2026-1-01.yaml",
      "this path cannot be adopted",
      "restore it from git, or move it out of the book",
    ],
    [
      "imports/mappings/a/b.yaml",
      "an imported file cannot be adopted",
      "restore it from git, or remove it if it is new; imports come only from capdesk positions import",
    ],
  ])("%s: NOT_ADOPTABLE with its row", (file, message, hint) => {
    expect(refusal(file, [finding("FILE_MODIFIED", file)])).toEqual([
      { code: "NOT_ADOPTABLE", message, file, hint },
    ]);
  });

  it("the remaining rows hold the ADR text", () => {
    expect(ADOPT_ROWS.deletion).toEqual({
      message: "a deletion cannot be adopted",
      hint: "restore the file from git, then run the command again",
    });
    // CAP-086 declared integrity edit E-1: the interim covers mappings only.
    expect(ADOPT_ROWS.interim).toEqual({
      message: "adopting mapping files is not supported in this version",
      hint: "restore it from git, or move it out of the book, then run the command again",
    });
    expect(ADOPT_ROWS.notRegular).toEqual({
      message: "strategy.md is not a regular file that can be read",
      hint: "restore it from git, or move it out of the book if it is new, then run the command again",
    });
    expect(ADOPT_ROWS.tooLarge).toEqual({
      message: "strategy.md is larger than 1048576 bytes",
      hint: "the limit is 1048576 bytes (1 MiB); shorten it, or restore it from git",
    });
    expect(ADOPT_ROWS.encoding).toEqual({
      message: "strategy.md is not valid UTF-8",
      hint: "save it as UTF-8, or restore it from git, then run the command again",
    });
    expect(Object.keys(ADOPT_ROWS)).toHaveLength(12);
  });
});

describe("the first rule that applies", () => {
  it("rule 2 before rule 3: a deleted policy.yaml is the deletion row", () => {
    expect(
      refusal("policy.yaml", [finding("FILE_MISSING", "policy.yaml")]),
    ).toEqual([
      {
        code: "NOT_ADOPTABLE",
        file: "policy.yaml",
        ...ADOPT_ROWS.deletion,
      },
    ]);
  });

  // CAP-086 declared integrity edit E-2: only the mappings shape keeps the
  // interim row; a prices path runs the class stages (stage 1 the date, stage
  // 2 the read of a file this fixture never writes).
  it("rule 4: the mappings shape gets the interim row; the prices shape runs its stages", () => {
    const mapping = "imports/mappings/broker-a.yaml";
    expect(refusal(mapping, [finding("FILE_UNTRACKED", mapping)])).toEqual([
      { code: "NOT_ADOPTABLE", file: mapping, ...ADOPT_ROWS.interim },
    ]);
    const badDate = "prices/9999-99-99.yaml";
    expect(refusal(badDate, [finding("FILE_UNTRACKED", badDate)])).toEqual([
      { code: "NOT_ADOPTABLE", file: badDate, ...ADOPT_ROWS.other },
    ]);
    const unwritten = "prices/2026-11-27.yaml";
    expect(
      refusal(unwritten, [finding("FILE_UNTRACKED", unwritten)]),
    ).toEqual([
      {
        code: "NOT_ADOPTABLE",
        file: unwritten,
        message: "this file is not a regular file that can be read",
        hint: "restore it from git, or move it out of the book, then run the command again",
      },
    ]);
  });

  it("rule 5: strategy.md FILE_MODIFIED is not-regular, and FILE_UNTRACKED goes on to rule 6 (absent here, so not-regular); the config untracked is core-file", () => {
    for (const code of ["FILE_UNTRACKED", "FILE_MODIFIED"] as const) {
      expect(refusal("strategy.md", [finding(code, "strategy.md")])).toEqual([
        {
          code: "NOT_ADOPTABLE",
          file: "strategy.md",
          ...ADOPT_ROWS.notRegular,
        },
      ]);
    }
    expect(
      refusal(".capdesk/config.yaml", [
        finding("FILE_UNTRACKED", ".capdesk/config.yaml"),
      ]),
    ).toEqual([
      {
        code: "NOT_ADOPTABLE",
        file: ".capdesk/config.yaml",
        ...ADOPT_ROWS.coreFile,
      },
    ]);
  });

  it("rule 6: strategy.md with OWNER_EDIT that is gone gives the not-regular row", () => {
    expect(
      refusal("strategy.md", [finding("OWNER_EDIT", "strategy.md")]),
    ).toEqual([
      { code: "NOT_ADOPTABLE", file: "strategy.md", ...ADOPT_ROWS.notRegular },
    ]);
  });

  it("INSTALL_DRIFT is not a pending finding: NOTHING_TO_ADOPT", () => {
    expect(
      refusal("AGENTS.md", [finding("INSTALL_DRIFT", "AGENTS.md")]),
    ).toEqual([
      {
        code: "NOTHING_TO_ADOPT",
        message: "there is no pending change at this path to adopt",
        file: "AGENTS.md",
        hint: "run capdesk doctor to list the pending changes",
      },
    ]);
  });

  it("paths are compared code unit for code unit: ./strategy.md is not strategy.md", () => {
    expect(
      refusal("./strategy.md", [finding("OWNER_EDIT", "strategy.md")])[0]?.code,
    ).toBe("NOTHING_TO_ADOPT");
  });
});

describe("one check", () => {
  it("every refused path listed once, in byCodeUnit order", () => {
    const r = checkAdoptPaths(
      tempDir(),
      ["b.txt", "B.txt", "a.txt", "b.txt"],
      [finding("FILE_UNTRACKED", "b.txt"), finding("FILE_UNTRACKED", "B.txt")],
      config,
    );
    expect(r.ok ? [] : r.errors.map((e) => [e.code, e.file])).toEqual([
      ["NOT_ADOPTABLE", "B.txt"],
      ["NOTHING_TO_ADOPT", "a.txt"],
      ["NOT_ADOPTABLE", "b.txt"],
    ]);
  });

  it("an accepted config records the bytes the config check read, with its item", () => {
    const r = checkAdoptPaths(
      tempDir(),
      [".capdesk/config.yaml"],
      [finding("FILE_MODIFIED", ".capdesk/config.yaml")],
      config,
    );
    expect(r).toEqual({
      ok: true,
      changes: new Map([[".capdesk/config.yaml", config]]),
      items: [
        {
          kind: "adopt",
          id: `.capdesk/config.yaml@sha256:${bareSha256(config)}`,
        },
      ],
    });
    if (r.ok) expect(r.changes.get(".capdesk/config.yaml")).toBe(config);
  });
});
