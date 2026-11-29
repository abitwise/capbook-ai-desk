// readInstruction refuses --approval text that is not well-formed (CAP-072 M4,
// Security F-1): APPROVAL_REQUIRED, field approval, a fixed message and the
// default hint. Every lone surrogate is built in code.
import { describe, expect, it } from "vitest";
import { readInstruction } from "../../../src/core/book/approval.js";

const lone = String.fromCharCode(0xd800);
const low = String.fromCharCode(0xdc00);
const high = String.fromCharCode(0xd83d);
const pair = String.fromCodePoint(0x1f600);

describe("A1: text holding an unpaired surrogate", () => {
  it.each([
    ["a lone high after text", `ZQXJ${lone}`],
    ["a lone low", low],
    ["a reversed pair", low + high],
    ["whitespace then a lone high", ` \t${lone}`],
  ])("%s: exactly APPROVAL_REQUIRED with field approval", (_, text) => {
    const result = readInstruction({ text });
    expect(result).toEqual({
      ok: false,
      error: {
        code: "APPROVAL_REQUIRED",
        message: "the approval holds an unpaired surrogate",
        field: "approval",
        hint: "pass the owner's instruction with --approval <text> or --approval-file <path>",
      },
    });
    if (result.ok) return;
    expect(result.error.message).not.toContain("ZQXJ");
    expect(result.error.hint).not.toContain("ZQXJ");
  });
});

describe("A2 (trap): a well-formed pair", () => {
  it("is the instruction, exactly as given", () => {
    expect(readInstruction({ text: `yes ${pair}` })).toEqual({
      ok: true,
      instruction: `yes ${pair}`,
    });
  });
});
