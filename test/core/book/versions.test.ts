// CAP-015 T2: the stored-version read for book references (ADR-0006 gf-arch22 item 4,
// gf-arch24 and gf-arch25 bullets; ADR-0026 gf-arch22 items 1 to 3, gf-arch25 R1, R2).
// Criteria 3 and 12 in library form. Every refusal leaves the book byte-identical.
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import {
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  symlinkSync,
  unlinkSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  candidates,
  nextNumber,
  readHeads,
  readVersion,
  stateYaml,
  type VersionResult,
} from "../../../src/core/book/versions.js";
import { buildScoped } from "../../../src/core/positions/version.js";
import {
  ID_A,
  importOrigin,
  parseYaml,
  put,
  snapshot,
  storeVersion,
  v1,
  writeState,
} from "../../helpers/versions.js";

let root = "";
let outside = "";
beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), "capdesk-versions-"));
  outside = mkdtempSync(join(tmpdir(), "capdesk-versions-out-"));
});
afterEach(() => {
  rmSync(root, { recursive: true, force: true });
  rmSync(outside, { recursive: true, force: true });
});

/** V1 (parent null) and V2 (built from V1 by a change scoped to A), V2 the head. */
function bookV1V2() {
  const s1 = storeVersion(root, v1(), "0001");
  const built = buildScoped(v1(), s1.id, {
    account: "A",
    asOf: "2026-11-03",
    positions: [
      {
        account: "A",
        instrument: "ETF-WORLD",
        quantity: "13",
        cost_basis: "1300.00",
        currency: "EUR",
      },
    ],
    cash: [],
    origin: importOrigin("A"),
  });
  if (built.kind !== "version") throw new Error("setup");
  const s2 = storeVersion(root, built.version, "0002");
  writeState(root, { policy: null, positions: s2.id });
  return { s1, s2 };
}

/** Flips one byte of the file in place. */
function flipByte(rel: string) {
  const file = join(root, rel);
  const bytes = readFileSync(file);
  bytes[bytes.length - 2] = bytes[bytes.length - 2] === 0x30 ? 0x31 : 0x30;
  writeFileSync(file, bytes);
}

/** Reads the head, then the head version, then its parent: the c12 library sequence. */
function readChain(): VersionResult | { ok: false; errors: unknown[] } {
  const heads = readHeads(root, parseYaml);
  if (!heads.ok) return heads;
  if (heads.positions === null) throw new Error("no head");
  const head = readVersion(root, "positions", heads.positions, "positions");
  if (!head.ok) return head;
  const parent = readYamlParent(head.bytes);
  if (parent === null) return head;
  return readVersion(root, "positions", parent, "parent");
}

function readYamlParent(bytes: Uint8Array): string | null {
  const r = parseYaml(new TextDecoder().decode(bytes));
  if (!r.ok) throw new Error("setup");
  return (r.value as { parent: string | null }).parent;
}

function expectOneError(
  r: { ok: boolean; errors?: unknown[] },
  error: Record<string, unknown>,
) {
  expect(r.ok).toBe(false);
  expect(r.errors).toHaveLength(1);
  const [e] = r.errors as Record<string, unknown>[];
  expect(e).toMatchObject(error);
  for (const key of ["file", "field", "line"]) {
    if (!(key in error)) expect(Object.hasOwn(e ?? {}, key)).toBe(false);
  }
  expect(e?.message).toMatch(/^[\x20-\x7e]+$/);
  expect(e?.hint).toMatch(/^[\x20-\x7e]+$/);
}

describe("readHeads", () => {
  it("reads both heads", () => {
    writeState(root, { policy: ID_A, positions: null });
    expect(readHeads(root, parseYaml)).toEqual({
      ok: true,
      policy: ID_A,
      positions: null,
    });
  });

  it("gives FILE_MISSING with file .capdesk/state.yaml when it is missing (c12)", () => {
    mkdirSync(join(root, ".capdesk"));
    const before = snapshot(root);
    expectOneError(readHeads(root, parseYaml), {
      code: "FILE_MISSING",
      file: ".capdesk/state.yaml",
    });
    expect(snapshot(root)).toEqual(before);
  });

  it('gives FILE_MODIFIED with field positions for positions: "abc" (c12)', () => {
    put(root, ".capdesk/state.yaml", 'policy: null\npositions: "abc"\n');
    const before = snapshot(root);
    expectOneError(readHeads(root, parseYaml), {
      code: "FILE_MODIFIED",
      file: ".capdesk/state.yaml",
      field: "positions",
    });
    expect(snapshot(root)).toEqual(before);
  });

  it("gives one FILE_MODIFIED per bad key: policy, positions, then extras in input order", () => {
    put(
      root,
      ".capdesk/state.yaml",
      `zeta: 1\npositions: "sha256:${"A".repeat(64)}"\nalpha: null\n`,
    );
    const r = readHeads(root, parseYaml);
    expect(r.ok).toBe(false);
    if (r.ok) return;
    expect(r.errors.map((e) => [e.code, e.field])).toEqual([
      ["FILE_MODIFIED", "policy"],
      ["FILE_MODIFIED", "positions"],
      ["FILE_MODIFIED", "zeta"],
      ["FILE_MODIFIED", "alpha"],
    ]);
    for (const e of r.errors) expect(e.file).toBe(".capdesk/state.yaml");
  });

  it("refuses a value that is a number, a list or a bare 64-hex string", () => {
    for (const value of ["1", "[]", `"${"a".repeat(64)}"`, `""`]) {
      put(root, ".capdesk/state.yaml", `policy: null\npositions: ${value}\n`);
      expectOneError(readHeads(root, parseYaml), {
        code: "FILE_MODIFIED",
        file: ".capdesk/state.yaml",
        field: "positions",
      });
    }
  });

  it("cuts an extra key at 64 code points in field and says so", () => {
    const long = "k".repeat(70);
    put(
      root,
      ".capdesk/state.yaml",
      `policy: null\npositions: null\n${long}: 1\n`,
    );
    const r = readHeads(root, parseYaml);
    expect(r.ok).toBe(false);
    if (r.ok) return;
    expect(r.errors).toHaveLength(1);
    expect(r.errors[0]?.field).toBe(`${"k".repeat(64)}...`);
    expect(r.errors[0]?.message).toContain("cut");
  });

  it.each([
    ["a list", "- policy\n- positions\n"],
    ["a scalar", "hello\n"],
    ["empty", ""],
    ["not YAML", "policy: [\n"],
    ["a duplicate key", "policy: null\npolicy: null\npositions: null\n"],
  ])("gives one FILE_MODIFIED with no field for %s", (_, text) => {
    put(root, ".capdesk/state.yaml", text);
    expectOneError(readHeads(root, parseYaml), {
      code: "FILE_MODIFIED",
      file: ".capdesk/state.yaml",
    });
  });

  it("gives one FILE_MODIFIED for bytes that are not UTF-8", () => {
    put(
      root,
      ".capdesk/state.yaml",
      Buffer.from([0x70, 0x3a, 0x20, 0xff, 0x0a]),
    );
    expectOneError(readHeads(root, parseYaml), {
      code: "FILE_MODIFIED",
      file: ".capdesk/state.yaml",
    });
  });

  it("gives FILE_MODIFIED for a symlinked state.yaml and does not follow it", () => {
    writeFileSync(
      join(outside, "state.yaml"),
      '"policy": null\n"positions": null\n',
    );
    mkdirSync(join(root, ".capdesk"));
    symlinkSync(
      join(outside, "state.yaml"),
      join(root, ".capdesk", "state.yaml"),
    );
    const before = snapshot(root);
    expectOneError(readHeads(root, parseYaml), {
      code: "FILE_MODIFIED",
      file: ".capdesk/state.yaml",
    });
    expect(snapshot(root)).toEqual(before);
  });

  it("gives FILE_MODIFIED for a FIFO state.yaml without hanging", () => {
    mkdirSync(join(root, ".capdesk"));
    execFileSync("mkfifo", [join(root, ".capdesk", "state.yaml")]);
    expectOneError(readHeads(root, parseYaml), {
      code: "FILE_MODIFIED",
      file: ".capdesk/state.yaml",
    });
  });

  it("gives FILE_MISSING for state.yaml below a symlinked .capdesk", () => {
    mkdirSync(join(outside, ".capdesk"));
    writeFileSync(
      join(outside, ".capdesk", "state.yaml"),
      "policy: null\npositions: null\n",
    );
    symlinkSync(join(outside, ".capdesk"), join(root, ".capdesk"));
    expectOneError(readHeads(root, parseYaml), {
      code: "FILE_MISSING",
      file: ".capdesk/state.yaml",
    });
  });
});

describe("readVersion and the c3/c12 read chain", () => {
  it("reads the head and its parent from an intact book", () => {
    const { s1, s2 } = bookV1V2();
    const head = readVersion(root, "positions", s2.id, "positions");
    expect(head).toEqual({
      ok: true,
      id: s2.id,
      file: s2.file,
      bytes: s2.bytes,
    });
    expect(readChain()).toEqual({
      ok: true,
      id: s1.id,
      file: s1.file,
      bytes: s1.bytes,
    });
  });

  it("c3: one changed byte in the head file gives exactly 1 FILE_MODIFIED naming it, no bytes", () => {
    const { s2 } = bookV1V2();
    flipByte(s2.file);
    const before = snapshot(root);
    const r = readChain();
    expectOneError(r, { code: "FILE_MODIFIED", file: s2.file });
    expect(Object.hasOwn(r, "bytes")).toBe(false);
    expect(Object.hasOwn(r, "data")).toBe(false);
    expect(snapshot(root)).toEqual(before);
  });

  it("c3/c12: one changed byte in the parent (V1) gives exactly 1 FILE_MODIFIED naming V1", () => {
    const { s1 } = bookV1V2();
    flipByte(s1.file);
    const before = snapshot(root);
    const r = readChain();
    expectOneError(r, { code: "FILE_MODIFIED", file: s1.file });
    expect(Object.hasOwn(r, "bytes")).toBe(false);
    expect(snapshot(root)).toEqual(before);
  });

  it("c12: V1 deleted gives exactly 1 FILE_MISSING, field parent, V1's id in data, no file", () => {
    const { s1 } = bookV1V2();
    unlinkSync(join(root, s1.file));
    const before = snapshot(root);
    const r = readChain();
    expectOneError(r, { code: "FILE_MISSING", field: "parent" });
    expect((r as { data?: unknown }).data).toEqual({
      missing: { parent: s1.id },
    });
    expect(snapshot(root)).toEqual(before);
  });

  it("c12: V2 deleted gives exactly 1 FILE_MISSING, field positions, V2's id in data", () => {
    const { s2 } = bookV1V2();
    unlinkSync(join(root, s2.file));
    const before = snapshot(root);
    const r = readChain();
    expectOneError(r, { code: "FILE_MISSING", field: "positions" });
    expect((r as { data?: unknown }).data).toEqual({
      missing: { positions: s2.id },
    });
    expect(snapshot(root)).toEqual(before);
  });

  it("c12: positions/ missing entirely gives FILE_MISSING for the head", () => {
    expectOneError(readVersion(root, "positions", ID_A, "positions"), {
      code: "FILE_MISSING",
      field: "positions",
    });
  });

  it.each(["symlink", "fifo", "dir"])(
    "a %s as a candidate is FILE_MODIFIED and never opened",
    (kind) => {
      const id16 = ID_A.slice(7, 23);
      const rel = `positions/0001-${id16}.yaml`;
      mkdirSync(join(root, "positions"));
      if (kind === "symlink") {
        writeFileSync(join(outside, "real"), "x");
        symlinkSync(join(outside, "real"), join(root, rel));
      } else if (kind === "fifo") {
        execFileSync("mkfifo", [join(root, rel)]);
      } else mkdirSync(join(root, rel));
      const before = snapshot(root);
      expectOneError(readVersion(root, "positions", ID_A, "positions"), {
        code: "FILE_MODIFIED",
        file: rel,
      });
      expect(snapshot(root)).toEqual(before);
    },
  );

  it("positions/ as a symlink to a real copy gives FILE_MISSING (not followed)", () => {
    const { s2 } = bookV1V2();
    execFileSync("cp", [
      "-R",
      join(root, "positions"),
      join(outside, "positions"),
    ]);
    rmSync(join(root, "positions"), { recursive: true });
    symlinkSync(join(outside, "positions"), join(root, "positions"));
    expectOneError(readVersion(root, "positions", s2.id, "positions"), {
      code: "FILE_MISSING",
      field: "positions",
    });
  });

  it("the same bytes under two names are one version", () => {
    const { s1 } = bookV1V2();
    const id16 = s1.id.slice(7, 23);
    put(root, `positions/0009-${id16}.yaml`, s1.bytes);
    expect(readVersion(root, "positions", s1.id, "parent")).toEqual({
      ok: true,
      id: s1.id,
      file: s1.file,
      bytes: s1.bytes,
    });
  });

  it("a non-intact candidate beside an intact match still refuses with FILE_MODIFIED only", () => {
    const { s1 } = bookV1V2();
    const other = `positions/0009-${s1.id.slice(7, 23)}.yaml`;
    put(root, other, "tampered\n");
    expectOneError(readVersion(root, "positions", s1.id, "parent"), {
      code: "FILE_MODIFIED",
      file: other,
    });
  });

  it("with an injected hash colliding on the id16, the full id picks the right file", () => {
    const id16 = "0123456789abcdef";
    const fullA = `sha256:${id16}${"a".repeat(48)}`;
    const fullB = `sha256:${id16}${"b".repeat(48)}`;
    put(root, `positions/0001-${id16}.yaml`, "first\n");
    put(root, `positions/0002-${id16}.yaml`, "second\n");
    const fake = (b: Uint8Array) =>
      new TextDecoder().decode(b) === "first\n" ? fullA : fullB;
    expect(
      readVersion(root, "positions", fullB, "positions", { sha256: fake }),
    ).toEqual({
      ok: true,
      id: fullB,
      file: `positions/0002-${id16}.yaml`,
      bytes: new TextEncoder().encode("second\n"),
    });
    const fullC = `sha256:${id16}${"c".repeat(48)}`;
    const r = readVersion(root, "positions", fullC, "parent", { sha256: fake });
    expectOneError(r, { code: "FILE_MISSING", field: "parent" });
  });

  it("names that are not <NNNN>-<id16>.yaml are no candidates", () => {
    const id16 = ID_A.slice(7, 23);
    for (const name of [
      `0001-${id16}.yml`,
      `1-${id16}.yaml`,
      `001-${id16}.yaml`,
      `0001-${id16.toUpperCase()}.yaml`,
      `0001-${id16}.yaml.bak`,
    ])
      put(root, `positions/${name}`, "x");
    expect(candidates(root, "positions")).toEqual([]);
    expectOneError(readVersion(root, "positions", ID_A, "positions"), {
      code: "FILE_MISSING",
      field: "positions",
    });
  });

  it("throws on an id that is not a full id (a programming error)", () => {
    expect(() => readVersion(root, "positions", "abc", "positions")).toThrow(
      TypeError,
    );
  });
});

describe("candidates and nextNumber", () => {
  it("lists matching names in name order with their kind", () => {
    const id16 = ID_A.slice(7, 23);
    put(root, `positions/0002-${id16}.yaml`, "x");
    put(root, `positions/0001-${id16}.yaml`, "x");
    put(root, "positions/notes.txt", "x");
    expect(candidates(root, "positions")).toEqual([
      { name: `0001-${id16}.yaml`, kind: "file" },
      { name: `0002-${id16}.yaml`, kind: "file" },
    ]);
  });

  it("starts at 0001, follows the highest number and widens past 9999", () => {
    expect(nextNumber(root, "positions")).toBe("0001");
    put(root, `positions/0007-${"0".repeat(16)}.yaml`, "x");
    put(root, `positions/0003-${"1".repeat(16)}.yaml`, "x");
    expect(nextNumber(root, "positions")).toBe("0008");
    put(root, `positions/9999-${"2".repeat(16)}.yaml`, "x");
    expect(nextNumber(root, "positions")).toBe("10000");
    put(root, `positions/99999999999999999999-${"3".repeat(16)}.yaml`, "x");
    expect(nextNumber(root, "policy")).toBe("0001");
    expect(nextNumber(root, "positions")).toBe("100000000000000000000");
  });
});

describe("stateYaml", () => {
  it("writes both heads in key order, null or a quoted full id", () => {
    expect(stateYaml({ policy: null, positions: null })).toBe(
      '"policy": null\n"positions": null\n',
    );
    expect(stateYaml({ policy: null, positions: ID_A })).toBe(
      `"policy": null\n"positions": "${ID_A}"\n`,
    );
    // Round trip through the reader.
    put(
      root,
      ".capdesk/state.yaml",
      stateYaml({ policy: ID_A, positions: null }),
    );
    expect(readHeads(root, parseYaml)).toEqual({
      ok: true,
      policy: ID_A,
      positions: null,
    });
  });
});

it("hash helper sanity: storeVersion's id is the SHA-256 of the stored bytes", () => {
  const { s1 } = bookV1V2();
  const bytes = readFileSync(join(root, s1.file));
  expect(`sha256:${createHash("sha256").update(bytes).digest("hex")}`).toBe(
    s1.id,
  );
});
