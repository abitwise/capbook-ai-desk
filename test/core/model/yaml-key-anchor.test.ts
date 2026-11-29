// CAP-075 criterion 8 (gap 5): yaml turns a map key that is a list or map into
// text while building values, and throws on an anchor name inside it that its
// writer rejects. parseBook refuses that file before toJS. E1, E2, E5 and E6
// fail before the fix (parseBook throws); E3 and E4 are guards, green before it.
import { writeFileSync } from "node:fs";
import path from "node:path";
import { parseDocument } from "yaml";
import { describe, expect, it } from "vitest";
import { loadConfig } from "../../../src/core/book/config.js";
import { readHeads } from "../../../src/core/book/versions.js";
import { parseBook } from "../../../src/core/model/yaml.js";
import { makeBook, snapshot } from "../../helpers/book.js";

const REASON =
  "an anchor name in a map key holds whitespace or a control character";
const NBSP = "\u00a0";

describe("an anchor name yaml's writer rejects, inside a collection key", () => {
  it("E1: a no-break space in an anchor inside a flow-sequence key is refused at its line", () => {
    expect(parseBook(`? [&a${NBSP}b x]\n: 1\n`)).toEqual({
      ok: false,
      reason: REASON,
      line: 1,
    });
  });

  it("E2: other rejected characters and key shapes give the same refusal", () => {
    for (const c of ["\u0001", "\u000b", "\u3000", "\u2028", "\ufeff"]) {
      for (const text of [
        `? [&a${c}b x]\n: 1\n`,
        `[&a${c}b x]: 1\n`,
        `{&a${c}b k: v}: 1\n`,
        `? - &a${c}b x\n: 1\n`,
        `{? {? [&a${c}b x] : 1} : 2}\n`,
      ]) {
        expect(parseBook(text), JSON.stringify(text)).toEqual({
          ok: false,
          reason: REASON,
          line: 1,
        });
      }
    }
    const marked = `a: 1\n? [\n  x,\n  &ZZMARK${NBSP}b y\n]\n: 1\n`;
    const result = parseBook(marked);
    expect(result).toEqual({ ok: false, reason: REASON, line: 4 });
    expect(JSON.stringify(result)).not.toContain("ZZMARK");
  });

  it("E3 (guard): files a5ee32c accepted with such an anchor still parse", () => {
    expect(parseBook(`a: &a${NBSP}b x\n`)).toEqual({
      ok: true,
      value: { a: "x" },
    });
    expect(parseBook(`&a${NBSP}b k: 1\n`)).toEqual({
      ok: true,
      value: { k: 1 },
    });
    // An anchor on the key itself is not written into the key text by yaml.
    expect(parseBook(`? &a${NBSP}b [x]\n: 1\n`).ok).toBe(true);
    expect(parseBook("? [&a x]\n: 1\n").ok).toBe(true);
  });

  it("E4 (guard): a tag, a surrogate and an alias are reported first", () => {
    expect(parseBook(`? [&a${NBSP}b !!str x]\n: 1\n`)).toEqual({
      ok: false,
      reason: "explicit YAML tags are not allowed",
      line: 1,
    });
    expect(parseBook(`? [&a${NBSP}b "\\uD800"]\n: 1\n`)).toEqual({
      ok: false,
      reason: "a string holds an unpaired surrogate escape",
      line: 1,
    });
    expect(parseBook(`? [&a${NBSP}b x]\n: *a\n`)).toEqual({
      ok: false,
      reason: "YAML aliases (*name) are not allowed",
      line: 2,
    });
  });

  it("E5: the refusal matches the library's own rule, character by character", () => {
    const cps = [
      ...Array.from({ length: 0x100 }, (_, i) => i),
      0x1680,
      0x2000,
      0x2005,
      0x200a,
      0x2028,
      0x2029,
      0x202f,
      0x205f,
      0x3000,
      0xfeff,
      0x4e00,
      0x1f600,
    ];
    for (const cp of cps) {
      const text = `? [&a${String.fromCodePoint(cp)}b x]\n: 1\n`;
      const result = parseBook(text);
      const doc = parseDocument(text, {
        schema: "core",
        version: "1.2",
        uniqueKeys: true,
        merge: false,
      });
      if (doc.errors.length + doc.warnings.length > 0) {
        expect(result.ok, cp.toString(16)).toBe(false);
        continue;
      }
      let libraryThrows = false;
      try {
        doc.toJS();
      } catch {
        libraryThrows = true;
      }
      expect(!result.ok && result.reason === REASON, cp.toString(16)).toBe(
        libraryThrows,
      );
    }
  });

  it("E6: callers keep their codes and echo no file text", () => {
    const root = makeBook();
    const config = path.join(root, ".capdesk/config.yaml");
    writeFileSync(config, `? [&ZZMARK${NBSP}b x]\n: 1\n`);
    expect(loadConfig(root)).toEqual({
      ok: false,
      errors: [
        {
          code: "CONFIG_INVALID",
          message: `the config file is not valid YAML: ${REASON}`,
          file: ".capdesk/config.yaml",
          line: 1,
        },
      ],
    });
    writeFileSync(
      path.join(root, ".capdesk/state.yaml"),
      `? [&ZZMARK${NBSP}b x]\n: 1\n`,
    );
    const before = snapshot(root);
    const heads = readHeads(root);
    expect(heads.ok).toBe(false);
    if (heads.ok) return;
    expect(heads.errors).toHaveLength(1);
    const [error] = heads.errors;
    expect(error?.code).toBe("FILE_MODIFIED");
    expect(error?.message).toBe("the heads file is not valid YAML");
    expect(Object.hasOwn(error ?? {}, "line")).toBe(false);
    expect(JSON.stringify(heads)).not.toContain("ZZMARK");
    expect(snapshot(root)).toEqual(before);
  });
});
