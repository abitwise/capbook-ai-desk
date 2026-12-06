// CAP-067 T4: the heads cap and bound and the stored-version bound (ADR-0006
// gf-arch22 item 4, "(gf-arch32) Output and read bounds"; ADR-0026 gf-arch25 R2).
// Criteria 1 to 3 and part of 5, in library form. Every fixture is written into a
// temp book at test time (the 16 MiB ones too) and is well-formed text: no
// unpaired surrogate (CAP-072).
import { createHash } from "node:crypto";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  readHeads,
  readVersion,
  STATE_YAML,
} from "../../../src/core/book/versions.js";
import { buildScoped } from "../../../src/core/positions/version.js";
import { makeBook } from "../../helpers/book.js";
import {
  importOrigin,
  put,
  snapshot,
  storeVersion,
  v1,
  writeState,
} from "../../helpers/versions.js";

let root = "";
beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), "capdesk-versions-bounds-"));
});
afterEach(() => {
  rmSync(root, { recursive: true, force: true });
});

const HINT =
  "restore the file from git; positions/*, policy/* and state.yaml cannot be adopted";
const EXTRA = "the heads file holds a key other than policy and positions";
const NULL_HEADS = "policy: null\npositions: null\n";
const SLOW = 30_000;
const BIG = 60_000;

const keyName = (i: number) => `k${String(i).padStart(4, "0")}`;
/** The criterion 1 block form: null heads, then `n` lines `kNNNN: 1`, each LF. */
const stateWithKeys = (n: number, heads = NULL_HEADS) =>
  heads + Array.from({ length: n }, (_, i) => `${keyName(i)}: 1\n`).join("");

const extraProblem = (key: string) => ({
  code: "FILE_MODIFIED",
  message: EXTRA,
  file: STATE_YAML,
  field: key,
  hint: HINT,
});
const countProblem = (total: number) => ({
  code: "FILE_MODIFIED",
  message: `the heads file has ${total} faults; only the first 200 are listed`,
  file: STATE_YAML,
  hint: HINT,
});

const sha = (b: Uint8Array) => createHash("sha256").update(b).digest("hex");

function errorsOf(r: ReturnType<typeof readHeads>) {
  if (r.ok) throw new Error("expected a refusal");
  return r.errors;
}

describe("criterion 1: the heads check keeps at most 200 problems", () => {
  it(
    "5000 extra keys (45029 bytes) give 200 problems plus the count",
    () => {
      const text = stateWithKeys(5000);
      expect(Buffer.byteLength(text)).toBe(45029);
      put(root, STATE_YAML, text);
      const errors = errorsOf(readHeads(root));
      expect(errors).toHaveLength(201);
      for (const e of errors) {
        expect(e.code).toBe("FILE_MODIFIED");
        expect(e.file).toBe(STATE_YAML);
      }
      expect(errors.slice(0, 200)).toEqual(
        Array.from({ length: 200 }, (_, i) => extraProblem(keyName(i))),
      );
      expect(errors[200]).toEqual(countProblem(5000));
      expect(Object.hasOwn(errors[200] ?? {}, "field")).toBe(false);
    },
    SLOW,
  );

  it("exactly 200 extra keys give 200 problems and no count problem", () => {
    put(root, STATE_YAML, stateWithKeys(200));
    expect(errorsOf(readHeads(root))).toEqual(
      Array.from({ length: 200 }, (_, i) => extraProblem(keyName(i))),
    );
  });

  it("201 extra keys give 201 problems, the last the count", () => {
    put(root, STATE_YAML, stateWithKeys(201));
    const errors = errorsOf(readHeads(root));
    expect(errors).toHaveLength(201);
    expect(errors.slice(0, 200)).toEqual(
      Array.from({ length: 200 }, (_, i) => extraProblem(keyName(i))),
    );
    expect(errors[200]).toEqual(countProblem(201));
  });

  it("1 extra key gives the 58227f0 result", () => {
    put(root, STATE_YAML, stateWithKeys(1));
    expect(readHeads(root)).toEqual({
      ok: false,
      errors: [
        {
          code: "FILE_MODIFIED",
          message: EXTRA,
          file: ".capdesk/state.yaml",
          field: "k0000",
          hint: HINT,
        },
      ],
    });
  });

  it("a 100-code-point key is cut to 64 code points then ...", () => {
    // 36 ASCII then 64 astral characters (surrogate pairs, well formed).
    const key = "x".repeat(36) + "\u{1D538}".repeat(64);
    expect([...key]).toHaveLength(100);
    put(root, STATE_YAML, `${NULL_HEADS}${key}: 1\n`);
    expect(errorsOf(readHeads(root))).toEqual([
      {
        code: "FILE_MODIFIED",
        message: `${EXTRA} (key cut to 64 code points)`,
        file: STATE_YAML,
        field: `${"x".repeat(36)}${"\u{1D538}".repeat(28)}...`,
        hint: HINT,
      },
    ]);
  });

  it("keeps the build order: head problems first, then extra keys", () => {
    put(root, STATE_YAML, stateWithKeys(300, "policy: null\npositions: 5\n"));
    const errors = errorsOf(readHeads(root));
    expect(errors).toHaveLength(201);
    expect(errors[0]).toEqual({
      code: "FILE_MODIFIED",
      message: "a head is neither null nor a full version id",
      file: STATE_YAML,
      field: "positions",
      hint: HINT,
    });
    expect(errors.slice(1, 200)).toEqual(
      Array.from({ length: 199 }, (_, i) => extraProblem(keyName(i))),
    );
    expect(errors[200]).toEqual(countProblem(301));
  });
});

describe("criterion 2: the heads file is read with the 65536-byte bound", () => {
  const MARKER = "c67-marker-never-in-a-problem";
  /** Null heads padded with a YAML comment to exactly `n` bytes. */
  const padded = (n: number) => {
    const head = `${NULL_HEADS}# ${MARKER} `;
    return `${head}${"x".repeat(n - head.length - 1)}\n`;
  };

  it("65537 bytes give one FILE_MODIFIED and no byte of the file", () => {
    const text = padded(65537);
    expect(Buffer.byteLength(text)).toBe(65537);
    put(root, STATE_YAML, text);
    const before = snapshot(root);
    const r = readHeads(root);
    expect(r).toEqual({
      ok: false,
      errors: [
        {
          code: "FILE_MODIFIED",
          message: "the heads file is larger than 65536 bytes",
          file: STATE_YAML,
          hint: HINT,
        },
      ],
    });
    expect(JSON.stringify(r)).not.toContain(MARKER);
    expect(JSON.stringify(r)).not.toContain("xxxx");
    expect(snapshot(root)).toEqual(before);
  });

  it("exactly 65536 bytes read as null heads", () => {
    const text = padded(65536);
    expect(Buffer.byteLength(text)).toBe(65536);
    put(root, STATE_YAML, text);
    expect(readHeads(root)).toEqual({
      ok: true,
      policy: null,
      positions: null,
    });
  });
});

describe("criterion 3: a stored version is read with the 16777216-byte bound", () => {
  const OVER = "the stored version is larger than 16777216 bytes";

  it(
    "a 16777217-byte candidate is one FILE_MODIFIED, never hashed",
    () => {
      const id16 = "0123456789abcdef";
      const id = `sha256:${id16}${"0".repeat(48)}`;
      const file = `positions/0001-${id16}.yaml`;
      put(root, file, Buffer.alloc(16777217, 0x61));
      writeState(root, { policy: null, positions: id });
      const before = snapshot(root);
      const r = readVersion(root, "positions", id, "positions");
      expect(r).toEqual({
        ok: false,
        errors: [{ code: "FILE_MODIFIED", message: OVER, file, hint: HINT }],
      });
      if (r.ok) throw new Error("unreachable");
      expect(r.errors[0].message).not.toBe(
        "the stored version does not match the id in its name",
      );
      expect(snapshot(root)).toEqual(before);
    },
    BIG,
  );

  it(
    "a 16777216-byte candidate named from its own SHA-256 reads ok",
    () => {
      const bytes = Buffer.alloc(16777216, 0x62);
      const id = `sha256:${sha(bytes)}`;
      const file = `positions/0001-${id.slice(7, 23)}.yaml`;
      put(root, file, bytes);
      writeState(root, { policy: null, positions: id });
      const r = readVersion(root, "positions", id, "positions");
      expect(r.ok).toBe(true);
      if (!r.ok) throw new Error("unreachable");
      expect(r.id).toBe(id);
      expect(r.file).toBe(file);
      expect(r.bytes.length).toBe(16777216);
      expect(Buffer.from(r.bytes).equals(bytes)).toBe(true);
    },
    BIG,
  );

  it(
    "an intact candidate beside the oversized one still gives its FILE_MODIFIED (R2)",
    () => {
      const intact = storeVersion(root, v1(), "0002");
      const id16 = intact.id.slice(7, 23);
      const big = `positions/0001-${id16}.yaml`;
      put(root, big, Buffer.alloc(16777217, 0x61));
      writeState(root, { policy: null, positions: intact.id });
      expect(readVersion(root, "positions", intact.id, "positions")).toEqual({
        ok: false,
        errors: [
          { code: "FILE_MODIFIED", message: OVER, file: big, hint: HINT },
        ],
      });
    },
    BIG,
  );
});

describe("criterion 5: books read as before", () => {
  it("a book made by init has null heads", () => {
    expect(readHeads(makeBook())).toEqual({
      ok: true,
      policy: null,
      positions: null,
    });
  });

  it("V1 and V2 read with the same ids and bytes", () => {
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
    expect(readHeads(root)).toEqual({
      ok: true,
      policy: null,
      positions: s2.id,
    });
    expect(readVersion(root, "positions", s2.id, "positions")).toEqual({
      ok: true,
      id: s2.id,
      file: s2.file,
      bytes: s2.bytes,
    });
    expect(readVersion(root, "positions", s1.id, "parent")).toEqual({
      ok: true,
      id: s1.id,
      file: s1.file,
      bytes: s1.bytes,
    });
  });
});
