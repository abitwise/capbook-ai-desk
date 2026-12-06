// CAP-075 criteria 2, 3, 5a and 6: a hand-made alias in config.yaml or
// state.yaml is refused with the caller's existing code, writes nothing, and
// never echoes the anchor name. Fixtures are source text; the anchor name is a
// marker.
import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { loadConfig } from "../../../src/core/book/config.js";
import { readHeads } from "../../../src/core/book/versions.js";
import {
  applyChanges,
  type WriteContext,
} from "../../../src/core/book/writer.js";
import { parseBook } from "../../../src/core/model/yaml.js";
import {
  HOST,
  makeBook,
  NOW,
  recordHandEdit,
  snapshot,
  tempDir,
} from "../../helpers/book.js";
import { put } from "../../helpers/versions.js";

const CONFIG = ".capdesk/config.yaml";
const STATE = ".capdesk/state.yaml";
const ctx: WriteContext = {
  command: "test write",
  profile: "interactive",
  run: null,
  now: NOW,
  pid: process.pid,
  host: HOST,
};

/** The four valid config keys, an anchor on `schema`, and the alias on line 6. */
const ALIASED_CONFIG =
  'schema: &ZZMARK 1\n"approval_mode": "chat"\n"dispatch": "auto"\ngit:\n  autocommit: true\nextra: *ZZMARK\n';
const ALIAS_LINE = 6;
const CONFIG_ERROR = {
  code: "CONFIG_INVALID",
  message:
    "the config file is not valid YAML: YAML aliases (*name) are not allowed",
  file: CONFIG,
  line: ALIAS_LINE,
};

describe("config.yaml with an alias (criterion 2)", () => {
  it("loadConfig returns exactly the one CONFIG_INVALID, with the alias's line and no field", () => {
    const root = makeBook();
    writeFileSync(path.join(root, CONFIG), ALIASED_CONFIG);
    const result = loadConfig(root);
    expect(result).toEqual({ ok: false, errors: [CONFIG_ERROR] });
    expect(JSON.stringify(result)).not.toContain("ZZMARK");
  });

  it("the same error stops a write at step 1 and nothing is written", () => {
    const root = makeBook();
    writeFileSync(path.join(root, CONFIG), ALIASED_CONFIG);
    // CAP-009: record the hand edit so step 2a passes and step 1 is what refuses.
    recordHandEdit(root, CONFIG);
    const before = snapshot(root);
    let built = 0;
    const result = applyChanges(root, ctx, () => {
      built++;
      return new Map([["a.yaml", new TextEncoder().encode("1\n")]]);
    });
    expect(built).toBe(0);
    expect(result).toEqual({
      ok: false,
      errors: [CONFIG_ERROR],
      warnings: [],
    });
    expect(JSON.stringify(result)).not.toContain("ZZMARK");
    expect(snapshot(root)).toEqual(before);
  });
});

describe("state.yaml with an alias (criterion 3)", () => {
  it("readHeads returns exactly the one FILE_MODIFIED, no field, no line", () => {
    const root = tempDir();
    // Resolves to two valid nulls, so only the alias refusal can stop it.
    put(root, STATE, "policy: &ZZMARK null\npositions: *ZZMARK\n");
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
  });
});

describe("every YAML file init writes still parses (criterion 5a)", () => {
  it("gives ok for config, state, instruments and unknowns", () => {
    const root = makeBook();
    for (const file of [CONFIG, STATE, "instruments.yaml", "unknowns.yaml"]) {
      const text = readFileSync(path.join(root, file), "utf8");
      expect(parseBook(text).ok, file).toBe(true);
    }
  });
});
