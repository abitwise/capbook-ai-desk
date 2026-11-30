// CAP-075 criterion 8 (K1), the callers: a hand-made config.yaml or state.yaml
// with a list or map key is refused with the caller's existing code, the book is
// unchanged, key text is never echoed, and no key is turned into text (0
// process.emitWarning calls). B1 to B3 fail before K1: yaml's warning fires, and
// config.yaml gets a different error.
import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import { loadConfig } from "../../../src/core/book/config.js";
import { readHeads } from "../../../src/core/book/versions.js";
import {
  applyChanges,
  type WriteContext,
} from "../../../src/core/book/writer.js";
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
const KEY = "? [ZZMARK]\n: 1\n";
const ctx: WriteContext = {
  command: "test write",
  profile: "interactive",
  run: null,
  now: NOW,
  pid: process.pid,
  host: HOST,
};

afterEach(() => {
  vi.restoreAllMocks();
});

/** A book whose config.yaml is its own text plus a list key; the key's line. */
function keyedConfigBook() {
  const root = makeBook();
  const file = path.join(root, CONFIG);
  const plain = readFileSync(file, "utf8");
  writeFileSync(file, plain + KEY);
  // CAP-009: record the hand edit so the out-of-band scan (step 2a) passes and
  // the config check under test is what refuses.
  recordHandEdit(root, CONFIG);
  return { root, line: plain.split("\n").length };
}

const configError = (line: number) => ({
  code: "CONFIG_INVALID",
  message: "the config file is not valid YAML: a map key is a list or map",
  file: CONFIG,
  line,
});

describe("a list or map key in the book's YAML files (criterion 8, K1)", () => {
  it("B1: loadConfig returns exactly the one CONFIG_INVALID at the key's line, no field", () => {
    const spy = vi
      .spyOn(process, "emitWarning")
      .mockImplementation(() => undefined);
    const { root, line } = keyedConfigBook();
    const result = loadConfig(root);
    expect(result).toEqual({ ok: false, errors: [configError(line)] });
    expect(JSON.stringify(result)).not.toContain("ZZMARK");
    expect(spy).not.toHaveBeenCalled();
  });

  it("B2: the same error stops a write at step 1 and nothing is written", () => {
    const spy = vi
      .spyOn(process, "emitWarning")
      .mockImplementation(() => undefined);
    const { root, line } = keyedConfigBook();
    const before = snapshot(root);
    let built = 0;
    const result = applyChanges(root, ctx, () => {
      built++;
      return new Map([["a.yaml", new TextEncoder().encode("1\n")]]);
    });
    expect(built).toBe(0);
    expect(result).toEqual({
      ok: false,
      errors: [configError(line)],
      warnings: [],
    });
    expect(JSON.stringify(result)).not.toContain("ZZMARK");
    expect(snapshot(root)).toEqual(before);
    expect(spy).not.toHaveBeenCalled();
  });

  it("B3: readHeads on state.yaml returns exactly the one FILE_MODIFIED, no field, no line", () => {
    const spy = vi
      .spyOn(process, "emitWarning")
      .mockImplementation(() => undefined);
    const root = tempDir();
    put(root, STATE, `policy: null\npositions: null\n${KEY}`);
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
    expect(spy).not.toHaveBeenCalled();
  });
});
