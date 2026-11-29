// CAP-062 T2: caller references on the stored-version read (ADR-0026 gf-arch22
// items 2 and 3, gf-arch25 R3; ADR-0006 gf-arch22 item 3 and gf-arch41). checkRef
// is the reference check (form, then a listed name); resolveRef is the read check
// through readVersion's shared loop. No REF_* problem holds the argument, a file
// or a line, and every refusal leaves the book byte-identical.
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { checkRef, resolveRef } from "../../../src/core/book/versions.js";
import { put, snapshot, storeVersion, v1 } from "../../helpers/versions.js";

let root = "";
beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), "capdesk-resolve-ref-"));
});
afterEach(() => {
  rmSync(root, { recursive: true, force: true });
});

const HINT_MODIFIED =
  "restore the file from git; positions/*, policy/* and state.yaml cannot be adopted";
const MALFORMED = {
  code: "REF_MALFORMED",
  message:
    "the reference is not a full version id or its first 16 hex digits in lower case",
  field: "a",
  hint: "pass sha256:<64 hex> or its first 16 hex, in lower case",
};
const NOT_FOUND = (field: string) => ({
  code: "REF_NOT_FOUND",
  message: "no stored positions version matches the reference",
  field,
  hint: "pass the id of a stored version in positions/",
});

describe("checkRef: the reference check, before any file is opened", () => {
  it("refuses each malformed form with REF_MALFORMED, field a, no file, line or argument", () => {
    const s1 = storeVersion(root, v1(), "0001");
    const id16 = s1.id.slice(7, 23);
    const before = snapshot(root);
    for (const arg of [
      "HEAD",
      id16.toUpperCase(),
      s1.id.slice(7),
      "",
      "0001",
      "none",
      `${s1.id} `,
      `sha256:${id16}`,
      `../${id16}`,
    ]) {
      const r = checkRef(root, "positions", arg, "a");
      expect(r).toEqual({ ok: false, error: MALFORMED });
      if (arg !== "") expect(JSON.stringify(r)).not.toContain(arg);
    }
    expect(snapshot(root)).toEqual(before);
  });

  it("an upper-case id16 differs from V1's (the test is not vacuous)", () => {
    const s1 = storeVersion(root, v1(), "0001");
    expect(s1.id.slice(7, 23).toUpperCase()).not.toBe(s1.id.slice(7, 23));
  });

  it("a policy version's id16 and an unmatched id16 are REF_NOT_FOUND", () => {
    storeVersion(root, v1(), "0001");
    const policyId16 = "fedcba9876543210";
    put(root, `policy/0001-${policyId16}.yaml`, "schema: 1\n");
    expect(checkRef(root, "positions", policyId16, "a")).toEqual({
      ok: false,
      error: NOT_FOUND("a"),
    });
    expect(
      checkRef(root, "positions", `sha256:${"0".repeat(64)}`, "b"),
    ).toEqual({ ok: false, error: NOT_FOUND("b") });
  });

  it("a listed name with the id16 passes, intact or not (the read check decides)", () => {
    const s1 = storeVersion(root, v1(), "0001");
    expect(checkRef(root, "positions", s1.id, "a")).toEqual({ ok: true });
    expect(checkRef(root, "positions", s1.id.slice(7, 23), "b")).toEqual({
      ok: true,
    });
    writeFileSync(join(root, s1.file), "changed\n");
    expect(checkRef(root, "positions", s1.id, "a")).toEqual({ ok: true });
  });

  it("a positions/ that is missing holds no candidate", () => {
    expect(checkRef(root, "positions", "0123456789abcdef", "a")).toEqual({
      ok: false,
      error: NOT_FOUND("a"),
    });
  });
});

describe("resolveRef: the read check through the shared loop", () => {
  it("V1's full id and its id16 give the same id, file and bytes", () => {
    const s1 = storeVersion(root, v1(), "0001");
    const want = { ok: true, id: s1.id, file: s1.file, bytes: s1.bytes };
    expect(resolveRef(root, "positions", s1.id, "a")).toEqual(want);
    expect(resolveRef(root, "positions", s1.id.slice(7, 23), "b")).toEqual(
      want,
    );
  });

  it("two intact files with one id16 and different bytes are REF_AMBIGUOUS with both full ids sorted", () => {
    const id16 = "0123456789abcdef";
    const fullA = `sha256:${id16}${"a".repeat(48)}`;
    const fullB = `sha256:${id16}${"b".repeat(48)}`;
    // Listing order 0001 then 0002 holds B first, so the sort is observable.
    put(root, `positions/0001-${id16}.yaml`, "second\n");
    put(root, `positions/0002-${id16}.yaml`, "first\n");
    const fake = (b: Uint8Array) =>
      new TextDecoder().decode(b) === "first\n" ? fullA : fullB;
    const before = snapshot(root);
    expect(resolveRef(root, "positions", id16, "a", { sha256: fake })).toEqual({
      ok: false,
      errors: [
        {
          code: "REF_AMBIGUOUS",
          message: "the short id matches more than one stored version",
          field: "a",
          hint: "give the full id",
        },
      ],
      candidates: [fullA, fullB],
    });
    // The full id still picks one.
    expect(
      resolveRef(root, "positions", fullA, "a", { sha256: fake }),
    ).toMatchObject({
      ok: true,
      id: fullA,
      file: `positions/0002-${id16}.yaml`,
    });
    expect(snapshot(root)).toEqual(before);
  });

  it("a byte-identical copy under a second <NNNN> is one version, the first listed", () => {
    const s1 = storeVersion(root, v1(), "0001");
    const copy = `positions/0007-${s1.id.slice(7, 23)}.yaml`;
    put(root, copy, s1.bytes);
    expect(resolveRef(root, "positions", s1.id.slice(7, 23), "a")).toEqual({
      ok: true,
      id: s1.id,
      file: s1.file,
      bytes: s1.bytes,
    });
  });

  it("one changed byte in V1 gives only FILE_MODIFIED naming V1's path, no REF_*", () => {
    const s1 = storeVersion(root, v1(), "0001");
    const bytes = Uint8Array.from(s1.bytes);
    bytes[bytes.length - 2] = 0x39;
    put(root, s1.file, bytes);
    for (const arg of [s1.id, s1.id.slice(7, 23)]) {
      expect(resolveRef(root, "positions", arg, "a")).toEqual({
        ok: false,
        errors: [
          {
            code: "FILE_MODIFIED",
            message: "the stored version does not match the id in its name",
            file: s1.file,
            hint: HINT_MODIFIED,
          },
        ],
      });
    }
  });

  it("a full id whose id16 candidate is intact under a different full id is REF_NOT_FOUND", () => {
    const id16 = "0123456789abcdef";
    put(root, `positions/0001-${id16}.yaml`, "only\n");
    const fake = () => `sha256:${id16}${"a".repeat(48)}`;
    expect(
      resolveRef(root, "positions", `sha256:${id16}${"c".repeat(48)}`, "b", {
        sha256: fake,
      }),
    ).toEqual({ ok: false, errors: [NOT_FOUND("b")] });
  });

  it("a candidate gone since the listing leaves no candidate: REF_NOT_FOUND", () => {
    // checkRef passed on a name; here no name is left, so the read finds nothing.
    expect(resolveRef(root, "positions", "0123456789abcdef", "a")).toEqual({
      ok: false,
      errors: [NOT_FOUND("a")],
    });
  });

  it("201 broken candidates with one id16 give 200 problems and the gf-arch41 count problem", () => {
    const id16 = "0123456789abcdef";
    for (let i = 1; i <= 201; i++) {
      put(
        root,
        `positions/${String(i).padStart(4, "0")}-${id16}.yaml`,
        "broken\n",
      );
    }
    const r = resolveRef(root, "positions", id16, "a");
    expect(r.ok).toBe(false);
    const errors = r.ok ? [] : r.errors;
    expect(errors).toHaveLength(201);
    expect(errors[0]).toEqual({
      code: "FILE_MODIFIED",
      message: "the stored version does not match the id in its name",
      file: `positions/0001-${id16}.yaml`,
      hint: HINT_MODIFIED,
    });
    expect(errors[199]?.file).toBe(`positions/0200-${id16}.yaml`);
    expect(errors[200]).toEqual({
      code: "FILE_MODIFIED",
      message:
        "the directory holds 201 stored versions named with this id; reading stopped after the first 200 faults",
      file: "positions",
      hint: HINT_MODIFIED,
    });
  });
});
