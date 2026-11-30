// CAP-075 criterion 8, the stored-version caller (QE cap-075-qe3), re-pointed to
// K1 (owner sign-off 2026-11-30): a hand-made stored position version whose map
// key is a list, with an anchor inside it, is refused on read and on the store
// path with one FILE_MODIFIED, writes nothing, and never echoes the anchor name.
// The file is named from its own SHA-256, so the content-hash check passes and
// parseBook's K1 pass is what refuses it. Before 54d18ea parseBook threw here.
import { createHash } from "node:crypto";
import { parseDocument } from "yaml";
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
const REASON = "a map key is a list or map";
const NBSP = " ";

/** serializeVersion output plus one top-level pair whose list key holds `&ZZMARK<NBSP>b`. */
function keyAnchorVersion(name = `ZZMARK${NBSP}b`) {
  const plain = new TextDecoder().decode(serializeVersion(v1()).bytes);
  const text = `${plain}? ["x", &${name} "y"]\n: 1\n`;
  const bytes = new TextEncoder().encode(text);
  const id = `sha256:${createHash("sha256").update(bytes).digest("hex")}`;
  const line = plain.split("\n").length;
  return {
    text,
    bytes,
    id,
    line,
    file: `positions/0001-${id.slice(7, 23)}.yaml`,
  };
}

describe("a stored version with a rejected anchor name in a list key (criterion 8)", () => {
  it("fixture guard: parseBook refuses it at the key's line; raw yaml toJS throws; a valid name is refused the same way", () => {
    const { text, line } = keyAnchorVersion();
    expect(text.match(/&ZZMARK/g)).toHaveLength(1);
    expect(text).not.toContain("*");
    expect(parseBook(text)).toEqual({ ok: false, reason: REASON, line });
    const raw = parseDocument(text, {
      schema: "core",
      version: "1.2",
      uniqueKeys: true,
      merge: false,
    });
    expect(raw.errors).toHaveLength(0);
    expect(raw.warnings).toHaveLength(0);
    expect(() => {
      raw.toJS();
    }).toThrow();
    expect(parseBook(keyAnchorVersion("ZZMARKb").text)).toEqual({
      ok: false,
      reason: REASON,
      line,
    });
  });

  it("readVersion finds it intact, then parseVersion gives exactly the one FILE_MODIFIED", () => {
    const { bytes, id, file } = keyAnchorVersion();
    const root = makeBook();
    put(root, file, bytes);
    writeState(root, { policy: null, positions: id });
    const read = readVersion(root, "positions", id, "positions");
    expect(read.ok).toBe(true);
    if (!read.ok) return;
    expect(read.file).toBe(file);
    const parsed = parseVersion(read.bytes, read.file);
    expect(parsed).toEqual({
      ok: false,
      error: {
        code: "FILE_MODIFIED",
        message: MESSAGE,
        file,
        hint: expect.any(String) as string,
      },
    });
    expect(JSON.stringify(parsed)).not.toContain("ZZMARK");
    if (parsed.ok) return;
    expect(Object.hasOwn(parsed.error, "field")).toBe(false);
    expect(Object.hasOwn(parsed.error, "line")).toBe(false);
  });

  it("storeScopedVersion on that head returns the same one error and writes nothing", () => {
    const { bytes, id, file } = keyAnchorVersion();
    const root = makeBook();
    put(root, file, bytes);
    writeState(root, { policy: null, positions: id });
    // CAP-009: record the hand-placed files so step 2a passes and the store's own
    // version check is what refuses.
    recordHandEdit(root, file, ".capdesk/state.yaml");
    const before = snapshot(root);
    const result = storeScopedVersion(root, ctx, {
      account: "C",
      asOf: "2026-11-03",
      positions: [],
      cash: [{ account: "C", currency: "EUR", amount: "1" }],
      origin: importOrigin("C"),
    });
    expect(result).toEqual({
      ok: false,
      errors: [
        {
          code: "FILE_MODIFIED",
          message: MESSAGE,
          file,
          hint: expect.any(String) as string,
        },
      ],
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
