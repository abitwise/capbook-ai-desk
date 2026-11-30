// CAP-062 T4: diffPositions, the core of `positions diff` (ADR-0007 gf-arch22,
// ADR-0026 gf-arch22 items 1 to 3 and gf-arch25). Library form: the cases that
// need an injected hash (criterion 6, first case) or a direct look at the order.
import { createHash } from "node:crypto";
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { diffPositions } from "../../../src/core/positions/commands.js";
import { snapshot } from "../../helpers/book.js";
import { put } from "../../helpers/versions.js";
import { bookV1V2 } from "../../helpers/positions-book.js";

const AS_OF = "2026-11-28";
const HINT_MODIFIED =
  "restore the file from git; positions/*, policy/* and state.yaml cannot be adopted";

/** Flips one byte of a stored file in place, so its hash no longer fits its name. */
function flipByte(root: string, rel: string, bytes: Uint8Array) {
  const copy = Uint8Array.from(bytes);
  copy[copy.length - 2] = copy[copy.length - 2] === 0x30 ? 0x31 : 0x30;
  writeFileSync(join(root, rel), copy);
}

describe("diffPositions (CAP-062 T4)", () => {
  it("criterion 6, first case: two intact files with one id16 give exactly 1 REF_AMBIGUOUS", () => {
    const { root, s2 } = bookV1V2();
    const id16 = "0123456789abcdef";
    const fullA = `sha256:${id16}${"a".repeat(48)}`;
    const fullB = `sha256:${id16}${"b".repeat(48)}`;
    put(root, `positions/0010-${id16}.yaml`, "second\n");
    put(root, `positions/0011-${id16}.yaml`, "first\n");
    const fake = (b: Uint8Array) => {
      const t = new TextDecoder().decode(b);
      if (t === "first\n") return fullA;
      if (t === "second\n") return fullB;
      return real(b);
    };
    const before = snapshot(root);
    const r = diffPositions(root, AS_OF, [id16, s2.id.slice(7, 23)], {
      sha256: fake,
    });
    expect(r).toEqual({
      ok: false,
      command: "positions diff",
      as_of: AS_OF,
      data: {
        refs: { a: id16, b: s2.id.slice(7, 23) },
        candidates: { a: [fullA, fullB] },
      },
      errors: [
        {
          code: "REF_AMBIGUOUS",
          message: "the short id matches more than one stored version",
          field: "a",
          hint: "give the full id",
        },
      ],
      warnings: [],
    });
    expect(snapshot(root)).toEqual(before);
  });

  it("a changed V1 named twice (<V1 id16> <V1 full id>) gives exactly 1 FILE_MODIFIED and no REF_*", () => {
    const { root, s1 } = bookV1V2();
    flipByte(root, s1.file, s1.bytes);
    const r = diffPositions(root, AS_OF, [s1.id.slice(7, 23), s1.id]);
    expect(r.ok).toBe(false);
    expect(r.errors).toEqual([
      {
        code: "FILE_MODIFIED",
        message: "the stored version does not match the id in its name",
        file: s1.file,
        hint: HINT_MODIFIED,
      },
    ]);
    expect(r.data).toEqual({ refs: { a: s1.id.slice(7, 23), b: s1.id } });
  });

  it("an intact V1 that fails schema 1 gives 1 FILE_MODIFIED naming V1's path and no diff", () => {
    const { root, s1, s2 } = bookV1V2();
    // Intact by an injected hash: the bytes are not a position version.
    writeFileSync(join(root, s1.file), "schema: 2\n");
    const fake = (b: Uint8Array) =>
      new TextDecoder().decode(b) === "schema: 2\n" ? s1.id : real(b);
    const r = diffPositions(root, AS_OF, [], { sha256: fake });
    expect(r.ok).toBe(false);
    expect(r.errors).toEqual([
      {
        code: "FILE_MODIFIED",
        message: "the stored version is not a valid position version",
        file: s1.file,
        hint: HINT_MODIFIED,
      },
    ]);
    expect(r.data).toEqual({});
    expect(s2.id).not.toBe(s1.id);
  });

  it("both references failing give 2 errors, a first", () => {
    const { root } = bookV1V2();
    const r = diffPositions(root, AS_OF, ["HEAD", "0123456789abcdef"]);
    expect(r.errors.map((e) => [e.code, e.field])).toEqual([
      ["REF_MALFORMED", "a"],
      ["REF_NOT_FOUND", "b"],
    ]);
    expect(r.data).toEqual({ refs: { a: "HEAD", b: "0123456789abcdef" } });
  });

  it("no read check runs while a reference check fails", () => {
    const { root, s1 } = bookV1V2();
    flipByte(root, s1.file, s1.bytes);
    const r = diffPositions(root, AS_OF, [s1.id, "none"]);
    expect(r.errors.map((e) => e.code)).toEqual(["REF_MALFORMED"]);
  });

  it("a and b on the same file parse once and give an empty diff", () => {
    const { root, s2 } = bookV1V2();
    const r = diffPositions(root, AS_OF, [s2.id, s2.id.slice(7, 23)]);
    expect(r.ok).toBe(true);
    expect(r.data.from).toEqual(r.data.to);
  });

  it("two references to an intact file that fails schema 1 give 1 FILE_MODIFIED (parsed once), refs in data", () => {
    const { root, s1, s2 } = bookV1V2();
    writeFileSync(join(root, s1.file), "schema: 2\n");
    const fake = (b: Uint8Array) =>
      new TextDecoder().decode(b) === "schema: 2\n" ? s1.id : real(b);
    const bad = {
      code: "FILE_MODIFIED",
      message: "the stored version is not a valid position version",
      file: s1.file,
      hint: HINT_MODIFIED,
    };
    const same = diffPositions(root, AS_OF, [s1.id, s1.id.slice(7, 23)], {
      sha256: fake,
    });
    expect(same.errors).toEqual([bad]);
    expect(same.data).toEqual({ refs: { a: s1.id, b: s1.id.slice(7, 23) } });
    // b failing alone: the error is b's file.
    const onB = diffPositions(root, AS_OF, [s2.id, s1.id], { sha256: fake });
    expect(onB.errors).toEqual([bad]);
  });

  it("any other count is a programming error (the CLI checks the count first)", () => {
    const { root } = bookV1V2();
    expect(() => diffPositions(root, AS_OF, ["x"])).toThrow(TypeError);
  });
});

function real(b: Uint8Array): string {
  return `sha256:${createHash("sha256").update(b).digest("hex")}`;
}
