// CAP-075 criterion 8 (K1), the stored-version caller: a hand-made stored
// position version with a list key is refused on read and on the store path with
// one FILE_MODIFIED, writes nothing, and never echoes the key. The file is named
// from its own SHA-256, so the content-hash check passes and parseBook is what
// refuses it. V1 and V2 are red before K1 only through the process.emitWarning
// spy: the old code gives the same FILE_MODIFIED from the schema after toJS.
import { createHash } from "node:crypto";
import { afterEach, describe, expect, it, vi } from "vitest";
import { readVersion } from "../../../src/core/book/versions.js";
import type { WriteContext } from "../../../src/core/book/writer.js";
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

afterEach(() => {
  vi.restoreAllMocks();
});

/** serializeVersion output plus one top-level pair whose key is a list. */
function keyedVersion() {
  const plain = new TextDecoder().decode(serializeVersion(v1()).bytes);
  const bytes = new TextEncoder().encode(`${plain}? ["x", "ZZMARK"]\n: 1\n`);
  const id = `sha256:${createHash("sha256").update(bytes).digest("hex")}`;
  return { bytes, id, file: `positions/0001-${id.slice(7, 23)}.yaml` };
}

const refusal = (file: string) => ({
  code: "FILE_MODIFIED",
  message: MESSAGE,
  file,
  hint: expect.any(String) as string,
});

describe("a stored version with a list key (criterion 8, K1)", () => {
  it("V1: readVersion finds it intact, then parseVersion gives exactly the one FILE_MODIFIED", () => {
    const spy = vi
      .spyOn(process, "emitWarning")
      .mockImplementation(() => undefined);
    const { bytes, id, file } = keyedVersion();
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
    expect(spy).not.toHaveBeenCalled();
  });

  it("V2: storeScopedVersion on that head returns the same one error and writes nothing", () => {
    const spy = vi
      .spyOn(process, "emitWarning")
      .mockImplementation(() => undefined);
    const { bytes, id, file } = keyedVersion();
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
      errors: [refusal(file)],
      warnings: [],
    });
    if (result.ok) return;
    const [error] = result.errors;
    expect(Object.hasOwn(error ?? {}, "field")).toBe(false);
    expect(Object.hasOwn(error ?? {}, "line")).toBe(false);
    expect(JSON.stringify(result)).not.toContain("ZZMARK");
    expect(snapshot(root)).toEqual(before);
    expect(spy).not.toHaveBeenCalled();
  });
});
