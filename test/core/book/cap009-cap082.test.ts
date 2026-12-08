// CAP-009 x CAP-082: a positions/ folder that cannot be listed, seen by the
// out-of-band scan that now runs first. A guarded write runs step 2a (ADR-0011)
// before the store's own logic; its walk finds the folder unlistable, so the
// folder is FILE_UNTRACKED with its errno and each ledgered file below it is
// FILE_MISSING naming that errno (ADR-0004 "Exact names"), and the write refuses
// with OUT_OF_BAND_PENDING before any listing for a number: no second 0001
// (NFR-10). A read keeps the scan's findings as warnings and refuses with the
// command's own single FILE_MODIFIED (CAP-082 criterion 4). The CAP-082 files
// pin the store's own listings by letting the scan's listings pass first; this
// file pins the case where the fault is there from the scan on. node:fs is
// wrapped as in cap082-unlisted.test.ts: a seam, no chmod, no skip.
import { describe, expect, it, vi, beforeEach } from "vitest";
import path from "node:path";
import { readdirSync } from "node:fs";

type RealFs = typeof import("node:fs");

const rec = vi.hoisted(() => ({
  readdir: new Map<string, { code: string; after: number }>(),
  seen: new Map<string, number>(),
  /** openSync of this path throws an error with this code (CAP-129). */
  open: new Map<string, string>(),
}));

vi.mock("node:fs", async (importOriginal) => {
  const real = await importOriginal<RealFs>();
  const wrapped = {
    ...real,
    readdirSync: ((p: string, ...rest: unknown[]) => {
      const key = String(p);
      const fault = rec.readdir.get(key);
      if (fault !== undefined) {
        const n = rec.seen.get(key) ?? 0;
        rec.seen.set(key, n + 1);
        if (n >= fault.after) {
          throw Object.assign(
            new Error(`a\ncapdesk: OK: forged ${fault.code}: scandir '${key}'`),
            { code: fault.code, syscall: "scandir", path: key },
          );
        }
      }
      return (real.readdirSync as (...a: unknown[]) => unknown)(p, ...rest);
    }) as RealFs["readdirSync"],
    openSync: ((p: string, flags: number, mode?: number) => {
      const code = rec.open.get(String(p));
      if (code !== undefined) {
        throw Object.assign(
          new Error(`a\ncapdesk: OK: forged ${code}: open '${String(p)}'`),
          { code, syscall: "open", path: String(p) },
        );
      }
      return real.openSync(p, flags, mode);
    }) as RealFs["openSync"],
  };
  return { ...wrapped, default: wrapped };
});

const { run } = await import("../../../src/cli/main.js");
const { storeScopedVersion } =
  await import("../../../src/core/positions/store.js");
const { HOST, makeBook, NOW, recordHandEdit, snapshot } =
  await import("../../helpers/book.js");
const { bookV1V2 } = await import("../../helpers/positions-book.js");
const { importOrigin, storeVersion, v1 } =
  await import("../../helpers/versions.js");

const CODES = ["EACCES", "EIO", "ESTALE"] as const;
const PENDING = {
  code: "OUT_OF_BAND_PENDING",
  message: "nothing was written: changes made outside capdesk are pending",
  hint: "run capdesk doctor and follow the hint of each listed path: record an allowed edit with capdesk ledger adopt <path>, restore a changed or deleted file from git, or move a new file out of the book; then run the command again",
};
const CORE_HINT =
  "the core manages this location and ledger adopt cannot record a new file here: move it out of the book, then run the command again";
const MISSING_HINT =
  "restore it from git; ledger adopt cannot record a deletion";
const MODIFIED_HINT =
  "restore it from git; ledger adopt cannot record a change to this file";
const STORE_HINT =
  "restore the file from git; positions/*, policy/* and state.yaml cannot be adopted";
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
  rec.seen.clear();
  rec.open.clear();
});

function arm(root: string, code: string, after = 0): void {
  rec.readdir.set(path.join(root, "positions"), { code, after });
}

function disarm(): void {
  rec.readdir.clear();
  rec.seen.clear();
  rec.open.clear();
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

const folder = (code: string) => ({
  code: "FILE_UNTRACKED",
  message: `the directory cannot be listed (${code})`,
  file: "positions",
  hint: CORE_HINT,
});
const unreached = (file: string, code: string) => ({
  code: "FILE_MISSING",
  message: `the ledgered file cannot be reached (${code})`,
  file,
  hint: MISSING_HINT,
});

function clean(result: unknown, root: string): void {
  const json = JSON.stringify(result);
  expect(json).not.toContain("forged");
  expect(json).not.toContain("scandir '");
  expect(json).not.toContain(root);
}

function names(root: string): string[] {
  return readdirSync(path.join(root, "positions")).sort();
}

describe("step 2a: positions/ unlistable from the scan on", () => {
  it.each(CODES)(
    "V1 and V2 stored, %s: OUT_OF_BAND_PENDING with the scan's findings, nothing written",
    (code) => {
      const { root, s1, s2 } = bookV1V2();
      const before = snapshot(root);
      const files = names(root);
      arm(root, code);
      const result = storeScopedVersion(root, ctx, change("C", "2026-11-09"));
      // The walk's listing fails, so no ledgered file below is located or
      // hashed, and the store never runs: one listing.
      const listings = rec.seen.get(path.join(root, "positions"));
      disarm();
      expect(listings).toBe(1);
      expect(result).toEqual({
        ok: false,
        errors: [
          folder(code),
          unreached(s1.file, code),
          unreached(s2.file, code),
        ],
        warnings: [PENDING],
      });
      expect(names(root)).toEqual(files);
      expect(snapshot(root)).toEqual(before);
      clean(result, root);
    },
  );

  it.each(CODES)(
    "positions null and one recorded 0001, %s: refused at step 2a, no second 0001",
    (code) => {
      const root = makeBook();
      const placed = storeVersion(root, v1(), "0001");
      recordHandEdit(root, placed.file);
      const before = snapshot(root);
      arm(root, code);
      const result = storeScopedVersion(root, ctx, change("C", "2026-11-09"));
      disarm();
      expect(result).toEqual({
        ok: false,
        errors: [folder(code), unreached(placed.file, code)],
        warnings: [PENDING],
      });
      expect(names(root)).toEqual([placed.file.slice(10)]);
      expect(snapshot(root)).toEqual(before);
      clean(result, root);
    },
  );

  it.each(CODES)(
    "V1 and V2, the walk lists, then %s on each hash's open: FILE_MODIFIED per file, nothing written",
    (code) => {
      const { root, s1, s2 } = bookV1V2();
      const before = snapshot(root);
      arm(root, code, 1);
      for (const f of [s1.file, s2.file])
        rec.open.set(path.join(root, f), code);
      const result = storeScopedVersion(root, ctx, change("C", "2026-11-09"));
      const listings = rec.seen.get(path.join(root, "positions"));
      disarm();
      expect(listings).toBe(1);
      const unreadable = (file: string) => ({
        code: "FILE_MODIFIED",
        message: `the ledgered file cannot be read (${code})`,
        file,
        hint: MODIFIED_HINT,
      });
      expect(result).toEqual({
        ok: false,
        errors: [unreadable(s1.file), unreadable(s2.file)],
        warnings: [PENDING],
      });
      expect(snapshot(root)).toEqual(before);
      clean(result, root);
    },
  );
});

describe("read-side scan: positions diff with positions/ unlistable from the scan on", () => {
  it.each(CODES)(
    "no argument, %s: the one FILE_MODIFIED error, the scan's findings as warnings",
    async (code) => {
      const { root, s1, s2 } = bookV1V2();
      const before = snapshot(root);
      arm(root, code);
      const r = await run(["positions", "diff", "--book", root, "--json"], io);
      disarm();
      const body = JSON.parse(r.stdout) as {
        errors: unknown[];
        warnings: { code: string; message: string; file?: string }[];
        data: unknown;
      };
      expect(r.code).toBe(2);
      expect(body.errors).toEqual([
        {
          code: "FILE_MODIFIED",
          message: `the directory cannot be listed (${code})`,
          file: "positions",
          hint: STORE_HINT,
        },
      ]);
      expect(body.data).toEqual({});
      expect(
        body.warnings.map((w) => [w.code, w.message, w.file ?? null]),
      ).toEqual([
        [
          "OUT_OF_BAND_PENDING",
          `FILE_UNTRACKED: the directory cannot be listed (${code})`,
          "positions",
        ],
        [
          "OUT_OF_BAND_PENDING",
          `FILE_MISSING: the ledgered file cannot be reached (${code})`,
          s1.file,
        ],
        [
          "OUT_OF_BAND_PENDING",
          `FILE_MISSING: the ledgered file cannot be reached (${code})`,
          s2.file,
        ],
      ]);
      expect(snapshot(root)).toEqual(before);
      clean(body, root);
    },
  );
});
