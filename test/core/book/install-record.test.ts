// CAP-041 T2: the install record's one reader, bookKitVersion and the record's
// bytes (ADR-0005 gf-arch26, ADR-0036 decision 7). Synthetic data only.
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  bookKitVersion,
  INSTALL_FILE,
  installRecordBytes,
  readInstallRecord,
} from "../../../src/core/book/install.js";
import { tempDir } from "../../helpers/book.js";
import { padInstall, sha256Hex } from "../../helpers/doctor.js";

const A = { path: "a.md", sha256: "a".repeat(64) };
const B = { path: "b.md", sha256: "b".repeat(64) };

/** A directory holding `.capdesk/install.json` with `text`; the reader needs no book. */
function withRecord(text: string | Uint8Array): string {
  const root = tempDir();
  mkdirSync(path.join(root, ".capdesk"));
  writeFileSync(path.join(root, INSTALL_FILE), text);
  return root;
}
const json = (value: unknown) => withRecord(JSON.stringify(value));

describe("readInstallRecord", () => {
  it("an absent record, with and without .capdesk, is missing", () => {
    const root = tempDir();
    expect(readInstallRecord(root)).toEqual({ ok: false, reason: "missing" });
    mkdirSync(path.join(root, ".capdesk"));
    expect(readInstallRecord(root)).toEqual({ ok: false, reason: "missing" });
  });

  it("65536 bytes is read and 65537 is too large", () => {
    const text = JSON.stringify({ files: [A] });
    expect(readInstallRecord(withRecord(padInstall(text, 65536))).ok).toBe(
      true,
    );
    expect(readInstallRecord(withRecord(padInstall(text, 65537)))).toEqual({
      ok: false,
      reason: "too-large",
    });
  });

  it("a directory is not regular", () => {
    const root = withRecord("{}");
    rmSync(path.join(root, INSTALL_FILE));
    mkdirSync(path.join(root, INSTALL_FILE));
    expect(readInstallRecord(root)).toEqual({
      ok: false,
      reason: "not-regular",
    });
  });

  it.each([
    ["not JSON", "{"],
    ["not UTF-8", Uint8Array.of(0x22, 0xff, 0x22)],
    ["an array", "[]"],
    ["null", "null"],
    ["no files", "{}"],
    ["files not a list", JSON.stringify({ files: {} })],
    ["an item with a third key", JSON.stringify({ files: [{ ...A, x: 1 }] })],
    [
      "a prefixed hash",
      JSON.stringify({
        files: [{ path: "a", sha256: `sha256:${A.sha256}` }],
      }),
    ],
    ["files not sorted", JSON.stringify({ files: [B, A] })],
    ["a path twice", JSON.stringify({ files: [A, A] })],
    ["kit_version 5", JSON.stringify({ files: [], kit_version: 5 })],
    ["kit_version null", JSON.stringify({ files: [], kit_version: null })],
    ["kit_version an object", JSON.stringify({ files: [], kit_version: {} })],
    ["harness 1", JSON.stringify({ files: [], harness: 1 })],
    ["core_version a list", JSON.stringify({ files: [], core_version: [] })],
    ["an unpaired surrogate", '{"files":[],"harness":"\\ud800"}'],
  ])("%s is invalid", (_, text) => {
    const root = withRecord(text);
    expect(readInstallRecord(root)).toEqual({ ok: false, reason: "invalid" });
    expect(bookKitVersion(root)).toBeNull();
  });

  it("accepts a record of files only, and one with an extra key", () => {
    const text = JSON.stringify({ files: [A, B] });
    expect(readInstallRecord(withRecord(text))).toEqual({
      ok: true,
      sha256: sha256Hex(text),
      files: [A, B],
    });
    expect(
      readInstallRecord(json({ files: [A], kit_version: "1", later: 1 })),
    ).toMatchObject({ ok: true, files: [A], kit_version: "1" });
  });
});

describe("bookKitVersion", () => {
  it("is null with no record, and with a record that names no version", () => {
    expect(bookKitVersion(tempDir())).toBeNull();
    expect(bookKitVersion(json({ files: [] }))).toBeNull();
  });

  it.each(["0.0.0", "x", "~".repeat(64)])("takes %j", (v) => {
    expect(bookKitVersion(json({ files: [], kit_version: v }))).toBe(v);
  });

  it.each(["", "x".repeat(65), "1\n", "1\u007f", "1.0é"])(
    "gives null for %j",
    (v) => {
      expect(bookKitVersion(json({ files: [], kit_version: v }))).toBeNull();
    },
  );
});

describe("installRecordBytes", () => {
  const record = {
    kit_version: "1.2.3",
    harness: "claude-code",
    files: [B, A],
    core_version: "1.2.3",
  };

  it("gives exact bytes: keys in code-unit order, files sorted, 2 spaces, LF", () => {
    const built = installRecordBytes(record);
    if (!built.ok) throw new Error("refused");
    expect(new TextDecoder().decode(built.bytes)).toBe(`{
  "core_version": "1.2.3",
  "files": [
    {
      "path": "a.md",
      "sha256": "${A.sha256}"
    },
    {
      "path": "b.md",
      "sha256": "${B.sha256}"
    }
  ],
  "harness": "claude-code",
  "kit_version": "1.2.3"
}
`);
    const root = withRecord(built.bytes);
    expect(readInstallRecord(root)).toMatchObject({ ok: true, files: [A, B] });
    expect(bookKitVersion(root)).toBe("1.2.3");
  });

  it.each([
    ["a path twice", { ...record, files: [A, A] }],
    ["a version outside the form", { ...record, kit_version: "" }],
    [
      "more than 65536 bytes",
      {
        ...record,
        files: Array.from({ length: 600 }, (_, i) => ({
          path: `f${String(i).padStart(4, "0")}`,
          sha256: A.sha256,
        })),
      },
    ],
  ])("%s is one INTERNAL_ERROR, returned", (_, bad) => {
    const built = installRecordBytes(bad);
    if (built.ok) throw new Error("accepted");
    expect(built.errors.map((e) => e.code)).toEqual(["INTERNAL_ERROR"]);
  });
});
