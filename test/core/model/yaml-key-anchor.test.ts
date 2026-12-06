// CAP-075 criterion 8 (K1, re-pointed from the gf-arch47 key-anchor pass, owner
// sign-off 2026-11-30): a map key that is a list or map is refused before toJS,
// whatever anchors sit inside it, so no key is turned into text. The file keeps
// its name so the diff stays reviewable. E1, E2 and E6 changed their reason, E3
// two cases flipped to refused, and E5 (the library-rule oracle) was removed.
import { writeFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { loadConfig } from "../../../src/core/book/config.js";
import { readHeads } from "../../../src/core/book/versions.js";
import { parseBook } from "../../../src/core/model/yaml.js";
import { makeBook, snapshot } from "../../helpers/book.js";

const REASON = "a map key is a list or map";
const NBSP = "\u00a0";

describe("a collection key with an anchor name yaml's writer rejects (K1)", () => {
  it("E1: a no-break space in an anchor inside a flow-sequence key is refused at the key's line", () => {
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
    expect(result).toEqual({ ok: false, reason: REASON, line: 2 });
    expect(JSON.stringify(result)).not.toContain("ZZMARK");
  });

  it("E3: an anchor outside a collection key still parses; one on or inside a collection key is K1", () => {
    expect(parseBook(`a: &a${NBSP}b x\n`)).toEqual({
      ok: true,
      value: { a: "x" },
    });
    expect(parseBook(`&a${NBSP}b k: 1\n`)).toEqual({
      ok: true,
      value: { k: 1 },
    });
    // The key is a list, so K1 refuses it, anchor or no anchor.
    expect(parseBook(`? &a${NBSP}b [x]\n: 1\n`)).toEqual({
      ok: false,
      reason: REASON,
      line: 1,
    });
    expect(parseBook("? [&a x]\n: 1\n")).toEqual({
      ok: false,
      reason: REASON,
      line: 1,
    });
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
