// The approval module (CAP-012 T3, ADR-0012 gf-arch20): internal edges of the
// instruction check and the record. The observable outcomes run through run() in
// test/cli/approval.test.ts (D-09).
import { writeFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  APPROVAL_ITEM_KINDS,
  buildApproval,
  readInstruction,
} from "../../../src/core/book/approval.js";
import { tempDir } from "../../helpers/book.js";

// Built at runtime: no raw invisible character in test/ (CAP-058).
const BOM = String.fromCodePoint(0xfeff);
const NBSP = String.fromCodePoint(0xa0);
const IDEOGRAPHIC_SPACE = String.fromCodePoint(0x3000);

function fileInput(bytes: Uint8Array | string) {
  const dir = tempDir();
  const file = path.join(dir, "approval.txt");
  writeFileSync(file, bytes);
  return { file: "approval.txt", path: file };
}

describe("readInstruction (T3)", () => {
  it("accepts text made only of U+00A0, or only of U+3000 (not in the blank set)", () => {
    expect(readInstruction({ text: NBSP })).toEqual({
      ok: true,
      instruction: NBSP,
    });
    expect(readInstruction({ text: IDEOGRAPHIC_SPACE })).toEqual({
      ok: true,
      instruction: IDEOGRAPHIC_SPACE,
    });
  });

  it("refuses U+FEFF plus spaces as blank, with field approval", () => {
    const result = readInstruction({ text: `${BOM}  ` });
    expect(result).toMatchObject({
      ok: false,
      error: { code: "APPROVAL_REQUIRED", field: "approval" },
    });
    if (result.ok) return;
    expect(result.error).not.toHaveProperty("file");
    expect(result.error).not.toHaveProperty("line");
  });

  it("refuses each member of the 7-code-point blank set, alone and together", () => {
    const set = [0x09, 0x0a, 0x0b, 0x0c, 0x0d, 0x20, 0xfeff];
    for (const cp of set) {
      expect(readInstruction({ text: String.fromCodePoint(cp) }).ok).toBe(
        false,
      );
    }
    expect(readInstruction({ text: String.fromCodePoint(...set) }).ok).toBe(
      false,
    );
  });

  it("keeps a leading BOM from a file verbatim: BOM + yes", () => {
    const bytes = new Uint8Array([0xef, 0xbb, 0xbf, 0x79, 0x65, 0x73]);
    expect(readInstruction(fileInput(bytes))).toEqual({
      ok: true,
      instruction: `${BOM}yes`,
    });
  });

  it("gives APPROVAL_REQUIRED with no file, line or field when no input is given", () => {
    const result = readInstruction(undefined);
    expect(result).toMatchObject({
      ok: false,
      error: { code: "APPROVAL_REQUIRED" },
    });
    if (result.ok) return;
    expect(Object.keys(result.error).sort()).toEqual([
      "code",
      "hint",
      "message",
    ]);
  });

  it("names the fault: empty, only whitespace, not valid UTF-8 (with the save-as-UTF-8 hint)", () => {
    const empty = readInstruction(fileInput(new Uint8Array(0)));
    const blank = readInstruction(fileInput(" \t\r\n"));
    const bad = readInstruction(
      fileInput(new Uint8Array([0x5a, 0x51, 0x58, 0x4a, 0xff])),
    );
    if (empty.ok || blank.ok || bad.ok) throw new Error("expected refusals");
    expect(empty.error.message).toContain("empty");
    expect(blank.error.message).toContain("only whitespace");
    expect(bad.error.message).toContain("not valid UTF-8");
    expect(bad.error.hint).toContain("UTF-8");
    for (const r of [empty, blank, bad]) {
      expect(r.error).toMatchObject({
        code: "APPROVAL_REQUIRED",
        file: "approval.txt",
      });
      expect(r.error).not.toHaveProperty("field");
      expect(r.error).not.toHaveProperty("line");
    }
  });

  it("returns an INPUT_FILE_* problem from the reader unchanged", () => {
    const dir = tempDir();
    const result = readInstruction({
      file: "missing.txt",
      path: path.join(dir, "missing.txt"),
    });
    expect(result).toEqual({
      ok: false,
      error: {
        code: "INPUT_FILE_UNREADABLE",
        message: "input file cannot be read (ENOENT)",
        file: "missing.txt",
        hint: "check the path and its permissions",
      },
    });
  });

  it("never puts input bytes into a refusal message or hint", () => {
    const results = [
      readInstruction({ text: " \t" }),
      readInstruction(
        fileInput(new Uint8Array([0x5a, 0x51, 0x58, 0x4a, 0xff])),
      ),
      readInstruction(
        fileInput(new Uint8Array([0x5a, 0x51, 0x58, 0x4a, 0xed, 0xa0, 0x80])),
      ),
    ];
    for (const r of results) {
      if (r.ok) throw new Error("expected a refusal");
      expect(r.error.message).not.toContain("ZQXJ");
      expect(r.error.hint ?? "").not.toContain("ZQXJ");
    }
  });
});

describe("buildApproval (T3)", () => {
  it("sorts items by kind, then id, and stores the instruction exactly", () => {
    const instruction = "  yes, set that policy\r\n";
    expect(
      buildApproval(
        instruction,
        [
          { kind: "positions", id: "b" },
          { kind: "policy", id: "z" },
          { kind: "positions", id: "a" },
        ],
        "chat",
      ),
    ).toEqual({
      instruction,
      items: [
        { kind: "policy", id: "z" },
        { kind: "positions", id: "a" },
        { kind: "positions", id: "b" },
      ],
      mode: "chat",
    });
  });

  it("does not reorder the caller's item array", () => {
    const items = [
      { kind: "positions" as const, id: "b" },
      { kind: "policy" as const, id: "z" },
    ];
    buildApproval("ok", items, "chat");
    expect(items.map((i) => i.kind)).toEqual(["positions", "policy"]);
  });
});

describe("APPROVAL_ITEM_KINDS (T3)", () => {
  it("is exactly the six ADR-0012 / ADR-0025 kinds", () => {
    expect([...APPROVAL_ITEM_KINDS]).toEqual([
      "adopt",
      "artifact",
      "instruments",
      "mapping",
      "policy",
      "positions",
    ]);
  });
});
