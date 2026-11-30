// CAP-082 (S80-1): a store folder that cannot be listed refuses the read and the
// next number; no second 0001. node:fs is wrapped: readdirSync of one chosen exact
// path throws an error shaped like a real Node error (code, syscall scandir, path)
// whose message holds a marker and the path, so a leak of err.message or the path
// into a result is seen. EACCES stands for mode 0300 (Security's probe fails at
// readdir of the folder with EACCES), plus EIO and ESTALE, and malformed codes that
// must become UNKNOWN. A seam, not a permission fixture: no chmod, no skip.
// A guarded write runs CAP-009's step 2a scan before the store's own logic, and
// that scan lists the folder too (its walk, and the locate of each ledgered file
// it hashes). Criterion 1 is about the store's own listings, so its arm lets the
// scan's listings pass first (armAfterScan); the scan's own refusal on a folder
// that stays unlistable is pinned in cap009-cap082.test.ts.
// Callers: storeScopedVersion, nextNumber, readVersion, checkRef, resolveRef and
// `positions diff` (no argument and two arguments), in-process through `run`.
import { describe, expect, it, vi, beforeEach } from "vitest";
import path from "node:path";
import { readdirSync, rmSync, symlinkSync } from "node:fs";

type RealFs = typeof import("node:fs");

const rec = vi.hoisted(() => ({
  readdir: new Map<string, string>(),
  /** Listings of the path that still pass through before the fault starts. */
  pass: new Map<string, number>(),
  /** When set, listings of `key` are counted (see scanListings). */
  count: undefined as { key: string; n: number } | undefined,
}));

vi.mock("node:fs", async (importOriginal) => {
  const real = await importOriginal<RealFs>();
  const wrapped = {
    ...real,
    readdirSync: ((p: string, ...rest: unknown[]) => {
      const key = String(p);
      if (rec.count?.key === key) rec.count.n += 1;
      const pass = rec.pass.get(key) ?? 0;
      if (pass > 0) {
        rec.pass.set(key, pass - 1);
        return (real.readdirSync as (...a: unknown[]) => unknown)(p, ...rest);
      }
      const code = rec.readdir.get(key);
      if (code !== undefined) {
        throw Object.assign(
          new Error(`a\ncapdesk: OK: forged ${code}: scandir '${String(p)}'`),
          { code, syscall: "scandir", path: String(p) },
        );
      }
      return (real.readdirSync as (...a: unknown[]) => unknown)(p, ...rest);
    }) as RealFs["readdirSync"],
  };
  return { ...wrapped, default: wrapped };
});

const { run } = await import("../../../src/cli/main.js");
const { candidates, checkRef, nextNumber, readVersion, resolveRef } =
  await import("../../../src/core/book/versions.js");
const { storeScopedVersion } =
  await import("../../../src/core/positions/store.js");
const { outOfBandScan } = await import("../../../src/core/book/doctor.js");
const { HOST, makeBook, NOW, recordHandEdit, snapshot, tempDir } =
  await import("../../helpers/book.js");
const { bookV1V2 } = await import("../../helpers/positions-book.js");
const { ID_A, importOrigin, put, storeVersion, v1, writeState } =
  await import("../../helpers/versions.js");

const HINT =
  "restore the file from git; positions/*, policy/* and state.yaml cannot be adopted";
const CODES = ["EACCES", "EIO", "ESTALE"] as const;
const KINDS = ["positions", "policy"] as const;
const io = {
  now: new Date(NOW),
  env: {},
  cwd: "/",
  host: HOST,
  pid: process.pid,
};
const ctx = {
  command: "test store",
  profile: "interactive" as const,
  run: null,
  now: NOW,
  pid: process.pid,
  host: HOST,
};

beforeEach(() => {
  rec.readdir.clear();
  rec.pass.clear();
  rec.count = undefined;
});

/** The one error every unlistable folder gives. */
const unlisted = (kind: string, code: string) => ({
  code: "FILE_MODIFIED",
  message: `the directory cannot be listed (${code})`,
  file: kind,
  hint: HINT,
});

/** Arms the seam for `<root>/<kind>` only; the snapshot is taken disarmed. */
function arm(root: string, kind: string, code: string): void {
  rec.readdir.set(path.join(root, kind), code);
}

/** How many times the step 2a scan (outOfBandScan) lists `<root>/<kind>`, measured. */
function scanListings(root: string, kind: string): number {
  rec.count = { key: path.join(root, kind), n: 0 };
  outOfBandScan(root);
  const { n } = rec.count;
  rec.count = undefined;
  return n;
}

/** As arm, once the step 2a scan's own listings of the folder have passed. */
function armAfterScan(root: string, kind: string, code: string): void {
  rec.pass.set(path.join(root, kind), scanListings(root, kind));
  arm(root, kind, code);
}

/** The result holds no marker, no thrown text and no absolute path; messages are ASCII. */
function clean(result: unknown, root: string): void {
  const json = JSON.stringify(result);
  expect(json).not.toContain("forged");
  expect(json).not.toContain("scandir '");
  expect(json).not.toContain(root);
  const errors = (result as { errors?: { message: string }[] }).errors ?? [];
  for (const e of errors) expect(e.message).toMatch(/^[ -~]+$/);
}

const change = (account: string, asOf: string) => ({
  account,
  asOf,
  positions: [
    {
      account,
      instrument: "ETF-WORLD",
      quantity: "1",
      cost_basis: "10.00",
      currency: "EUR",
    },
  ],
  cash: [{ account, currency: "EUR", amount: "5.00" }],
  origin: importOrigin(account),
});

function names(root: string, kind: string): string[] {
  return readdirSync(path.join(root, kind)).sort();
}

describe("criterion 1: storeScopedVersion refuses on an unlistable positions/", () => {
  it.each(CODES)(
    "V1 and V2 stored, head V2, %s: exactly 1 error, nothing created, book unchanged",
    (code) => {
      const { root } = bookV1V2();
      const before = snapshot(root);
      const files = names(root, "positions");
      armAfterScan(root, "positions", code);
      const result = storeScopedVersion(root, ctx, change("C", "2026-11-09"));
      rec.readdir.clear();
      expect(result).toEqual({
        ok: false,
        errors: [unlisted("positions", code)],
        warnings: [],
      });
      expect(names(root, "positions")).toEqual(files);
      expect(snapshot(root)).toEqual(before);
      clean(result, root);
    },
  );

  it.each(CODES)(
    "positions null and one hand-placed 0001, %s: the same single error, no second 0001",
    (code) => {
      const root = makeBook();
      const placed = storeVersion(root, v1(), "0001");
      // Recorded, so step 2a finds no untracked file (the class B precedent);
      // state.yaml still says positions: null.
      recordHandEdit(root, placed.file);
      const before = snapshot(root);
      armAfterScan(root, "positions", code);
      const result = storeScopedVersion(root, ctx, change("C", "2026-11-09"));
      rec.readdir.clear();
      expect(result).toEqual({
        ok: false,
        errors: [unlisted("positions", code)],
        warnings: [],
      });
      expect(names(root, "positions")).toEqual([placed.file.slice(10)]);
      expect(snapshot(root)).toEqual(before);
      clean(result, root);
    },
  );
});

describe("criterion 2: nextNumber gives no number", () => {
  it.each(KINDS.flatMap((k) => CODES.map((c) => [k, c] as const)))(
    "%s unlistable with 0001 and 0002, %s: the refusal, never 0001",
    (kind, code) => {
      const root = makeBook();
      put(root, `${kind}/0001-${"a".repeat(16)}.yaml`, "a");
      put(root, `${kind}/0002-${"b".repeat(16)}.yaml`, "b");
      arm(root, kind, code);
      const result = nextNumber(root, kind);
      expect(result).toEqual({
        ok: false,
        errors: [unlisted(kind, code)],
      });
      expect(typeof result).not.toBe("string");
      clean(result, root);
    },
  );

  it.each(["eio", "", "E-IO"])(
    "a malformed errno code %j becomes UNKNOWN",
    (code) => {
      const root = makeBook();
      arm(root, "positions", code);
      expect(nextNumber(root, "positions")).toEqual({
        ok: false,
        errors: [unlisted("positions", "UNKNOWN")],
      });
    },
  );
});

describe("criterion 3: the stored-version read names the fault", () => {
  it.each(KINDS.flatMap((k) => CODES.map((c) => [k, c] as const)))(
    "readVersion of the head, %s unlistable, %s: 1 FILE_MODIFIED, no FILE_MISSING, no data",
    (kind, code) => {
      const root = makeBook();
      let id: string;
      if (kind === "positions") {
        id = storeVersion(root, v1(), "0001").id;
      } else {
        id = `sha256:${"c".repeat(64)}`;
        put(root, `policy/0001-${"c".repeat(16)}.yaml`, "c");
      }
      arm(root, kind, code);
      const result = readVersion(root, kind, id, kind);
      expect(result).toEqual({
        ok: false,
        errors: [unlisted(kind, code)],
      });
      expect(Object.hasOwn(result, "data")).toBe(false);
      clean(result, root);
    },
  );

  it.each(CODES)(
    "checkRef and resolveRef (the check-to-resolve case), %s",
    (code) => {
      const root = makeBook();
      const s = storeVersion(root, v1(), "0001");
      const arg = s.id.slice(7, 23);
      arm(root, "positions", code);
      const checked = checkRef(root, "positions", arg, "a");
      expect(checked).toEqual({
        ok: false,
        error: unlisted("positions", code),
      });
      const resolved = resolveRef(root, "positions", arg, "a");
      expect(resolved).toEqual({
        ok: false,
        errors: [unlisted("positions", code)],
      });
      expect(Object.hasOwn(resolved, "candidates")).toBe(false);
      clean(checked, root);
      clean(resolved, root);
    },
  );
});

interface Envelope {
  ok: boolean;
  errors: { code: string; message: string; file?: string }[];
}

describe("criterion 4: positions diff on an unlistable positions/", () => {
  it.each(CODES)(
    "no argument, %s: exit 2, 1 error, book unchanged",
    async (code) => {
      const { root } = bookV1V2();
      const before = snapshot(root);
      arm(root, "positions", code);
      const r = await run(["positions", "diff", "--book", root, "--json"], io);
      rec.readdir.clear();
      const body = JSON.parse(r.stdout) as Envelope;
      expect(r.code).toBe(2);
      expect(body.errors).toEqual([unlisted("positions", code)]);
      expect(snapshot(root)).toEqual(before);
      clean(body, root);
    },
  );

  it.each(CODES)(
    "<V1 id16> <V2 id16>, %s: exit 2, exactly 1 error (no REF_*), book unchanged",
    async (code) => {
      const { root, s1, s2 } = bookV1V2();
      const before = snapshot(root);
      arm(root, "positions", code);
      const r = await run(
        [
          "positions",
          "diff",
          "--book",
          root,
          "--json",
          "--",
          s1.id.slice(7, 23),
          s2.id.slice(7, 23),
        ],
        io,
      );
      rec.readdir.clear();
      const body = JSON.parse(r.stdout) as Envelope;
      expect(r.code).toBe(2);
      expect(body.errors).toEqual([unlisted("positions", code)]);
      expect(snapshot(root)).toEqual(before);
      clean(body, root);
    },
  );
});

describe("criterion 5: a missing folder still counts as empty", () => {
  it("no positions/: nextNumber is 0001 and readVersion is FILE_MISSING with data", () => {
    const root = makeBook();
    expect(nextNumber(root, "positions")).toBe("0001");
    expect(nextNumber(root, "policy")).toBe("0001");
    expect(readVersion(root, "positions", ID_A, "positions")).toEqual({
      ok: false,
      errors: [
        {
          code: "FILE_MISSING",
          message: "no intact stored version holds the id this key names",
          field: "positions",
          hint: "restore it from git; capdesk doctor names the path",
        },
      ],
      data: { missing: { positions: ID_A } },
    });
  });

  it("a positions/ that is a symlink (not-dir) still has no candidates", () => {
    const root = makeBook();
    const other = tempDir();
    put(other, `0001-${"a".repeat(16)}.yaml`, "a");
    rmSync(path.join(root, "positions"), { recursive: true, force: true });
    symlinkSync(other, path.join(root, "positions"));
    expect(candidates(root, "positions")).toEqual([]);
    expect(nextNumber(root, "positions")).toBe("0001");
  });

  it("a listable folder still gives its next number", () => {
    const root = makeBook();
    const s = storeVersion(root, v1(), "0001");
    writeState(root, { policy: null, positions: s.id });
    expect(nextNumber(root, "positions")).toBe("0002");
  });
});
