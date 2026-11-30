// CAP-093 criterion 8 (K2), the stored-version caller, and criterion 9 (files
// the core writes): a hand-made stored position version with two keys that read
// as the same JS key is refused on read and on the store path with one
// FILE_MODIFIED, writes nothing and never echoes the key. The file is named from
// its own SHA-256, so the content-hash check passes and parseBook is what
// refuses it. V0 (the fixture guard) is red at the branch base; V1 and V2 are
// guards there, because the strict schema refuses the unknown key "1" after
// toJS with the same FILE_MODIFIED. W1 and W2 are guards.
import { createHash } from "node:crypto";
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { readVersion } from "../../../src/core/book/versions.js";
import type { WriteContext } from "../../../src/core/book/writer.js";
import { parseBook } from "../../../src/core/model/yaml.js";
import { storeScopedVersion } from "../../../src/core/positions/store.js";
import {
  parseVersion,
  serializeVersion,
} from "../../../src/core/positions/version.js";
import {
  HOST,
  makeBook,
  NOW,
  recordHandEdit,
  snapshot,
} from "../../helpers/book.js";
import { importOrigin, put, v1, writeState } from "../../helpers/versions.js";

const ctx: WriteContext = {
  command: "test write",
  profile: "interactive",
  run: null,
  now: NOW,
  pid: process.pid,
  host: HOST,
};
const MESSAGE = "the stored version is not a valid position version";
const CHANGE = {
  account: "C",
  asOf: "2026-11-03",
  positions: [],
  cash: [{ account: "C", currency: "EUR", amount: "1" }],
  origin: importOrigin("C"),
};

/** serializeVersion output plus two top-level keys that read as "1". */
function clashedVersion() {
  const plain = new TextDecoder().decode(serializeVersion(v1()).bytes);
  const text = `${plain}1: x\n"1": ZZMARK\n`;
  const bytes = new TextEncoder().encode(text);
  const id = `sha256:${createHash("sha256").update(bytes).digest("hex")}`;
  return { text, bytes, id, file: `positions/0001-${id.slice(7, 23)}.yaml` };
}

const refusal = (file: string) => ({
  code: "FILE_MODIFIED",
  message: MESSAGE,
  file,
  hint: expect.any(String) as string,
});

/** Every .yaml file under dir, outside .git, as paths relative to dir. */
function yamlFiles(dir: string, rel = ""): string[] {
  return readdirSync(path.join(dir, rel), { withFileTypes: true }).flatMap(
    (entry) => {
      const child = path.join(rel, entry.name);
      if (entry.isDirectory()) {
        return entry.name === ".git" ? [] : yamlFiles(dir, child);
      }
      return entry.name.endsWith(".yaml") ? [child] : [];
    },
  );
}

describe("a stored version with two keys that read as one (criterion 8, K2)", () => {
  it("V0: the fixture itself is refused by K2 at the later key's line", () => {
    const { text } = clashedVersion();
    expect(parseBook(text)).toEqual({
      ok: false,
      reason: "two keys in one map read as the same key",
      line: text.split("\n").length - 1,
    });
  });

  it("V1: readVersion finds it intact, then parseVersion gives exactly the one FILE_MODIFIED", () => {
    const { bytes, id, file } = clashedVersion();
    const root = makeBook();
    put(root, file, bytes);
    writeState(root, { policy: null, positions: id });
    const read = readVersion(root, "positions", id, "positions");
    expect(read.ok).toBe(true);
    if (!read.ok) return;
    expect(read.file).toBe(file);
    const parsed = parseVersion(read.bytes, read.file);
    expect(parsed).toEqual({ ok: false, error: refusal(file) });
    expect(JSON.stringify(parsed)).not.toContain("ZZMARK");
    if (parsed.ok) return;
    expect(Object.hasOwn(parsed.error, "field")).toBe(false);
    expect(Object.hasOwn(parsed.error, "line")).toBe(false);
  });

  it("V2: storeScopedVersion on that head returns the same one error and writes nothing", () => {
    const { bytes, id, file } = clashedVersion();
    const root = makeBook();
    put(root, file, bytes);
    writeState(root, { policy: null, positions: id });
    // CAP-009: record the hand-placed files so step 2a passes and the store's own
    // version check is what refuses.
    recordHandEdit(root, file, ".capdesk/state.yaml");
    const before = snapshot(root);
    const result = storeScopedVersion(root, ctx, CHANGE);
    expect(result).toEqual({
      ok: false,
      errors: [refusal(file)],
      warnings: [],
    });
    if (result.ok) return;
    const [error] = result.errors;
    expect(Object.hasOwn(error ?? {}, "field")).toBe(false);
    expect(Object.hasOwn(error ?? {}, "line")).toBe(false);
    expect(JSON.stringify(result)).not.toContain("ZZMARK");
    expect(snapshot(root)).toEqual(before);
  });
});

describe("files the core writes still parse (criterion 9, guard)", () => {
  it("W1: every YAML file init writes parses ok", () => {
    const root = makeBook();
    const files = yamlFiles(root);
    expect(files.length).toBeGreaterThan(0);
    for (const rel of files) {
      const text = readFileSync(path.join(root, rel), "utf8");
      expect(parseBook(text).ok, rel).toBe(true);
    }
  });

  it("W2: a version stored by storeScopedVersion parses ok from its file", () => {
    const root = makeBook();
    const stored = storeScopedVersion(root, ctx, CHANGE);
    expect(stored.ok).toBe(true);
    if (!stored.ok || stored.file === undefined) throw new Error("no file");
    const text = readFileSync(path.join(root, stored.file), "utf8");
    expect(parseBook(text).ok).toBe(true);
  });
});
