// CAP-075 criteria 4, 5b and 6: a stored position version holding an alias is
// refused on read and on the store path with one FILE_MODIFIED, writes nothing,
// and never echoes the anchor name. The file is named from its own SHA-256, so
// the content-hash check passes and the alias refusal is what stops it.
import { createHash } from "node:crypto";
import { describe, expect, it } from "vitest";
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
const USD = '"currency": "USD"';
const MESSAGE = "the stored version is not a valid position version";

/** A version whose two cash rows share currency "USD", the second rewritten as an alias of the first. */
function aliasedVersion() {
  const v = v1();
  v.cash = [
    { account: "A", currency: "USD", amount: "500.00" },
    { account: "B", currency: "USD", amount: "10" },
  ];
  const plain = new TextDecoder().decode(serializeVersion(v).bytes);
  const [head, mid, tail, ...extra] = plain.split(USD);
  expect(extra).toHaveLength(0);
  expect(tail).toBeDefined();
  const text = `${head ?? ""}"currency": &ZZMARK "USD"${mid ?? ""}"currency": *ZZMARK${tail ?? ""}`;
  const bytes = new TextEncoder().encode(text);
  const id = `sha256:${createHash("sha256").update(bytes).digest("hex")}`;
  return { text, bytes, id, file: `positions/0001-${id.slice(7, 23)}.yaml` };
}

describe("a stored version holding an alias (criterion 4)", () => {
  it("fixture guard: the unaliased text parses, the aliased text has one anchor and one alias", () => {
    const { text, file } = aliasedVersion();
    expect(text.match(/&ZZMARK/g)).toHaveLength(1);
    expect(text.match(/\*ZZMARK/g)).toHaveLength(1);
    const plain = text
      .replace('"currency": &ZZMARK "USD"', USD)
      .replace('"currency": *ZZMARK', USD);
    expect(parseVersion(new TextEncoder().encode(plain), file).ok).toBe(true);
  });

  it("readVersion finds it intact, then parseVersion gives exactly the one FILE_MODIFIED", () => {
    const { bytes, id, file } = aliasedVersion();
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
    const { bytes, id, file } = aliasedVersion();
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

describe("a version the core wrote still reads (criterion 5b)", () => {
  it("storeScopedVersion's file reads back through readVersion and parseVersion", () => {
    const root = makeBook();
    const stored = storeScopedVersion(root, ctx, {
      account: "A",
      asOf: "2026-11-01",
      positions: [
        {
          account: "A",
          instrument: "ETF-WORLD",
          quantity: "1",
          cost_basis: "10.00",
          currency: "USD",
        },
      ],
      cash: [{ account: "A", currency: "USD", amount: "5" }],
      origin: importOrigin("A"),
    });
    expect(stored.ok).toBe(true);
    if (!stored.ok || stored.id === undefined) return;
    const read = readVersion(root, "positions", stored.id, "positions");
    expect(read.ok).toBe(true);
    if (!read.ok) return;
    expect(read.file).toBe(stored.file);
    expect(parseVersion(read.bytes, read.file).ok).toBe(true);
  });
});
