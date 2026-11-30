// CAP-093 criterion 8 (K2), the callers: a hand-made config.yaml or state.yaml
// with two keys that read as the same JS key is refused with the caller's
// existing code, the book is unchanged and key text is never echoed. B1 and B2
// are red at the branch base: toJS keeps one key and the schema reports an
// unknown key "1" instead.
import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { loadConfig } from "../../../src/core/book/config.js";
import { readHeads } from "../../../src/core/book/versions.js";
import {
  ledger,
  makeBook,
  recordHandEdit,
  snapshot,
  tempDir,
} from "../../helpers/book.js";
import { put } from "../../helpers/versions.js";

const CONFIG = ".capdesk/config.yaml";
const STATE = ".capdesk/state.yaml";
const CLASH = '1: x\n"1": ZZMARK\n';

describe("two keys that read as the same key in the book's YAML files (criterion 8, K2)", () => {
  it("B1: loadConfig returns exactly the one CONFIG_INVALID at the later key's line, no field", () => {
    const root = makeBook();
    const file = path.join(root, CONFIG);
    const plain = readFileSync(file, "utf8");
    writeFileSync(file, plain + CLASH);
    // CAP-009: record the hand edit so step 2a passes and the config check refuses.
    recordHandEdit(root, CONFIG);
    const before = snapshot(root);
    const entries = ledger(root).length;
    const result = loadConfig(root);
    expect(result).toEqual({
      ok: false,
      errors: [
        {
          code: "CONFIG_INVALID",
          message:
            "the config file is not valid YAML: two keys in one map read as the same key",
          file: CONFIG,
          line: plain.split("\n").length + 1,
        },
      ],
    });
    expect(JSON.stringify(result)).not.toContain("ZZMARK");
    expect(snapshot(root)).toEqual(before);
    expect(ledger(root)).toHaveLength(entries);
  });

  it("B2: readHeads on state.yaml returns exactly the one FILE_MODIFIED, no field, no line", () => {
    const root = tempDir();
    put(root, STATE, `policy: null\npositions: null\n${CLASH}`);
    const before = snapshot(root);
    const result = readHeads(root);
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.errors).toHaveLength(1);
    const [error] = result.errors;
    expect(error?.code).toBe("FILE_MODIFIED");
    expect(error?.file).toBe(STATE);
    expect(error?.message).toBe("the heads file is not valid YAML");
    expect(Object.hasOwn(error ?? {}, "field")).toBe(false);
    expect(Object.hasOwn(error ?? {}, "line")).toBe(false);
    expect(JSON.stringify(result)).not.toContain("ZZMARK");
    expect(snapshot(root)).toEqual(before);
  });
});
