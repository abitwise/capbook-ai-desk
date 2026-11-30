// CAP-080 QE (subtask cap-080-qe): the book read hardening through every caller
// in the Tech Lead's table (plan 941a6030), by seam. node:fs is wrapped: the
// lstat or the open of chosen exact paths throws an error shaped like a real
// Node error (code, syscall, path) whose message holds a marker and the path, so
// a leak of err.message or the path into a result is seen. Each errno of
// EACCES, EIO, ELOOP, ENXIO and EOPNOTSUPP, at the lstat and at the open, plus
// ENOENT (still dropped) and an errno that is not ASCII upper case (UNKNOWN).
// Callers: listDir, readVersion, readHeads, nextNumber, storeScopedVersion (the
// head-file change and a write next to an unreadable 0002), and doctor's install
// and ledger reads. A seam, not a permission fixture: no chmod, no skip.
import { describe, expect, it, vi, beforeEach } from "vitest";
import path from "node:path";
import { readFileSync, rmSync } from "node:fs";

type RealFs = typeof import("node:fs");

const rec = vi.hoisted(() => ({
  lstat: new Map<string, string>(),
  open: new Map<string, string>(),
  opened: [] as string[],
  // CAP-009 class A: lstat faults armed only once step 2a's scan has run, so
  // the write's own read meets them (the hand edit moved after step 2a).
  afterScan: new Map<string, string>(),
}));

vi.mock("../../../src/core/book/doctor.js", async (importOriginal) => {
  const real =
    await importOriginal<typeof import("../../../src/core/book/doctor.js")>();
  return {
    ...real,
    outOfBandScan: (...args: Parameters<typeof real.outOfBandScan>) => {
      const scanned = real.outOfBandScan(...args);
      if (rec.afterScan.size > 0) {
        for (const [p, code] of rec.afterScan) rec.lstat.set(p, code);
        rec.afterScan.clear();
        rec.opened.length = 0; // the scan's opens
      }
      return scanned;
    },
  };
});

vi.mock("node:fs", async (importOriginal) => {
  const real = await importOriginal<RealFs>();
  const fault = (code: string, syscall: string, p: string) =>
    Object.assign(
      new Error(`a\ncapdesk: OK: forged ${code}: ${syscall} '${p}'`),
      { code, syscall, path: p },
    );
  const wrapped = {
    ...real,
    lstatSync: ((p: string, ...rest: unknown[]) => {
      const code = rec.lstat.get(String(p));
      if (code !== undefined) throw fault(code, "lstat", String(p));
      return real.lstatSync(p, ...(rest as []));
    }) as RealFs["lstatSync"],
    openSync: ((p: string, flags: number, mode?: number) => {
      rec.opened.push(String(p));
      const code = rec.open.get(String(p));
      if (code !== undefined) throw fault(code, "open", String(p));
      return real.openSync(p, flags, mode);
    }) as RealFs["openSync"],
  };
  return { ...wrapped, default: wrapped };
});

const { listDir } = await import("../../../src/core/book/read.js");
const { nextNumber, readHeads, readVersion } =
  await import("../../../src/core/book/versions.js");
const { doctor } = await import("../../../src/core/book/doctor.js");
const { storeScopedVersion } =
  await import("../../../src/core/positions/store.js");
const { git, HOST, makeBook, NOW, recordHandEdit, snapshot, tempDir } =
  await import("../../helpers/book.js");
const { installFixture } = await import("../../helpers/doctor.js");
const { importOrigin, put, storeVersion, v1, writeState } =
  await import("../../helpers/versions.js");

const HINT =
  "restore the file from git; positions/*, policy/* and state.yaml cannot be adopted";
const ERRNOS = ["EACCES", "EIO", "ELOOP", "ENXIO", "EOPNOTSUPP"] as const;
const SWAPPED = new Set(["ELOOP", "ENXIO", "EOPNOTSUPP"]);

beforeEach(() => {
  rec.lstat.clear();
  rec.open.clear();
  rec.opened.length = 0;
  rec.afterScan.clear();
});

/** The result holds no marker, no thrown text and no absolute path. */
function clean(result: unknown, root: string): void {
  const json = JSON.stringify(result);
  expect(json).not.toContain("forged");
  expect(json).not.toContain("lstat '");
  expect(json).not.toContain("open '");
  expect(json).not.toContain(root);
}

/** Every message is fixed ASCII text, an errno at most in parentheses. */
function asciiMessages(errors: { message: string }[]): void {
  for (const e of errors) expect(e.message).toMatch(/^[ -~]+$/);
}

function storedBook() {
  const root = makeBook();
  const stored = storeVersion(root, v1(), "0001");
  writeState(root, { policy: null, positions: stored.id });
  return { root, ...stored };
}

describe("listDir at the lstat: kept with its errno, ENOENT dropped", () => {
  it.each(ERRNOS)("%s keeps b as kind other with that errno", (code) => {
    const root = tempDir();
    put(root, "d/a", "a");
    put(root, "d/b", "b");
    put(root, "d/c", "c");
    rec.lstat.set(path.join(root, "d", "b"), code);
    const listed = listDir(root, "d");
    expect(listed).toEqual({
      ok: true,
      entries: [
        { name: "a", kind: "file" },
        { name: "b", kind: "other", errno: code },
        { name: "c", kind: "file" },
      ],
    });
    clean(listed, root);
  });

  it.each(["eacces", "E-IO", ""])(
    "an errno code %j that is not ASCII upper case is UNKNOWN, still kept",
    (code) => {
      const root = tempDir();
      put(root, "d/b", "b");
      rec.lstat.set(path.join(root, "d", "b"), code);
      expect(listDir(root, "d")).toEqual({
        ok: true,
        entries: [{ name: "b", kind: "other", errno: "UNKNOWN" }],
      });
    },
  );

  it("ENOENT on every entry gives an empty listing, never a failure", () => {
    const root = tempDir();
    put(root, "d/a", "a");
    put(root, "d/b", "b");
    rec.lstat.set(path.join(root, "d", "a"), "ENOENT");
    rec.lstat.set(path.join(root, "d", "b"), "ENOENT");
    expect(listDir(root, "d")).toEqual({ ok: true, entries: [] });
  });

  it("opens nothing", () => {
    const root = tempDir();
    put(root, "d/b", "b");
    rec.lstat.set(path.join(root, "d", "b"), "EACCES");
    listDir(root, "d");
    expect(rec.opened).toEqual([]);
  });
});

describe("readVersion: the stored version's lstat", () => {
  it.each(ERRNOS)(
    "%s gives exactly one FILE_MODIFIED with that errno; the file is never opened",
    (code) => {
      const { root, id, file } = storedBook();
      const abs = path.join(root, file);
      rec.lstat.set(abs, code);
      const result = readVersion(root, "positions", id, "positions");
      expect(result).toEqual({
        ok: false,
        errors: [
          {
            code: "FILE_MODIFIED",
            message: `the stored version cannot be read (${code})`,
            file,
            hint: HINT,
          },
        ],
      });
      expect(rec.opened).not.toContain(abs);
      clean(result, root);
    },
  );

  it("ENOENT still drops it: FILE_MISSING with data.missing", () => {
    const { root, id, file } = storedBook();
    rec.lstat.set(path.join(root, file), "ENOENT");
    const result = readVersion(root, "positions", id, "positions");
    expect(result).toMatchObject({
      ok: false,
      errors: [{ code: "FILE_MISSING", field: "positions" }],
      data: { missing: { positions: id } },
    });
  });

  it("an errno candidate counts toward the 200 cap and none is opened", () => {
    const { root, id } = storedBook();
    const id16 = id.slice(7, 23);
    // 201 more candidates named with the head's id16, numbered after it, each
    // with a failing lstat; the intact 0001 comes first in listing order.
    const strays: string[] = [];
    for (let n = 2; n <= 202; n++) {
      const rel = `positions/${String(n).padStart(4, "0")}-${id16}.yaml`;
      put(root, rel, "x");
      rec.lstat.set(path.join(root, rel), "EIO");
      strays.push(path.join(root, rel));
    }
    const result = readVersion(root, "positions", id, "positions");
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.errors).toHaveLength(201);
    expect(result.errors.slice(0, 200).map((e) => e.message)).toEqual(
      Array.from(
        { length: 200 },
        () => "the stored version cannot be read (EIO)",
      ),
    );
    expect(result.errors[200]).toMatchObject({
      code: "FILE_MODIFIED",
      file: "positions",
      message:
        "the directory holds 202 stored versions named with this id; reading stopped after the first 200 faults",
    });
    for (const s of strays) expect(rec.opened).not.toContain(s);
    clean(result, root);
  });
});

describe("readVersion: the stored version's open", () => {
  it.each(ERRNOS)(
    "%s gives one FILE_MODIFIED: not regular for a swap, cannot be read otherwise",
    (code) => {
      const { root, id, file } = storedBook();
      rec.open.set(path.join(root, file), code);
      const result = readVersion(root, "positions", id, "positions");
      expect(result).toEqual({
        ok: false,
        errors: [
          {
            code: "FILE_MODIFIED",
            message: SWAPPED.has(code)
              ? "the stored version is not a regular file"
              : `the stored version cannot be read (${code})`,
            file,
            hint: HINT,
          },
        ],
      });
      clean(result, root);
    },
  );

  it("ENOENT at the open is a concurrent delete: FILE_MISSING", () => {
    const { root, id, file } = storedBook();
    rec.open.set(path.join(root, file), "ENOENT");
    expect(readVersion(root, "positions", id, "positions")).toMatchObject({
      ok: false,
      errors: [{ code: "FILE_MISSING" }],
      data: { missing: { positions: id } },
    });
  });
});

describe("readHeads (.capdesk/state.yaml)", () => {
  it.each(ERRNOS)(
    "%s at the lstat gives the heads file cannot be read (errno)",
    (code) => {
      const root = makeBook();
      rec.lstat.set(path.join(root, ".capdesk", "state.yaml"), code);
      const result = readHeads(root);
      expect(result).toEqual({
        ok: false,
        errors: [
          {
            code: "FILE_MODIFIED",
            message: `the heads file cannot be read (${code})`,
            file: ".capdesk/state.yaml",
            hint: HINT,
          },
        ],
      });
      clean(result, root);
    },
  );

  it.each(ERRNOS)(
    "%s at the open: not regular for a swap, cannot be read otherwise",
    (code) => {
      const root = makeBook();
      rec.open.set(path.join(root, ".capdesk", "state.yaml"), code);
      const result = readHeads(root);
      expect(result.ok).toBe(false);
      if (result.ok) return;
      expect(result.errors.map((e) => e.message)).toEqual([
        SWAPPED.has(code)
          ? "the heads file is not a regular file"
          : `the heads file cannot be read (${code})`,
      ]);
      clean(result, root);
    },
  );

  it.each(["lstat", "open"] as const)(
    "ENOENT at the %s gives the heads file is missing",
    (at) => {
      const root = makeBook();
      rec[at].set(path.join(root, ".capdesk", "state.yaml"), "ENOENT");
      const result = readHeads(root);
      expect(result.ok).toBe(false);
      if (result.ok) return;
      expect(result.errors).toMatchObject([
        { code: "FILE_MISSING", message: "the heads file is missing" },
      ]);
    },
  );
});

describe("nextNumber counts a name whose lstat failed", () => {
  const first = `positions/0001-${"1".repeat(16)}.yaml`;
  const second = `positions/0002-${"2".repeat(16)}.yaml`;

  it.each(ERRNOS)("%s on 0002 gives 0003", (code) => {
    const root = makeBook();
    put(root, first, "x");
    put(root, second, "y");
    rec.lstat.set(path.join(root, second), code);
    rec.opened.length = 0; // init's opens
    expect(nextNumber(root, "positions")).toBe("0003");
    expect(rec.opened).toEqual([]);
  });

  it("ENOENT on 0002 gives 0002 (gone by its lstat)", () => {
    const root = makeBook();
    put(root, first, "x");
    put(root, second, "y");
    rec.lstat.set(path.join(root, second), "ENOENT");
    expect(nextNumber(root, "positions")).toBe("0002");
  });
});

describe("storeScopedVersion through the guarded writer", () => {
  const ctx = {
    command: "test store",
    profile: "interactive" as const,
    run: null,
    now: NOW,
    pid: process.pid,
    host: HOST,
  };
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
  const stored = (root: string, account: string, asOf: string) => {
    const r = storeScopedVersion(root, ctx, change(account, asOf));
    if (!r.ok || r.id === undefined || r.file === undefined) {
      throw new Error("stored: the store failed");
    }
    return { id: r.id, file: r.file };
  };

  it.each(["EACCES", "EIO"])(
    "a head whose lstat fails with %s: FILE_MODIFIED with that errno, no data.missing, nothing written",
    (code) => {
      const root = makeBook();
      stored(root, "A", "2026-11-01");
      const head = stored(root, "B", "2026-11-02");
      const before = snapshot(root);
      rec.afterScan.set(path.join(root, head.file), code);
      const result = storeScopedVersion(root, ctx, change("A", "2026-11-03"));
      rec.lstat.clear();
      expect(result).toEqual({
        ok: false,
        errors: [
          {
            code: "FILE_MODIFIED",
            message: `the stored version cannot be read (${code})`,
            file: head.file,
            hint: HINT,
          },
        ],
        warnings: [],
      });
      expect(snapshot(root)).toEqual(before);
      clean(result, root);
    },
  );

  it("a head whose file is gone: FILE_MISSING with data.missing, nothing written (unchanged)", () => {
    const root = makeBook();
    const head = stored(root, "A", "2026-11-01");
    rmSync(path.join(root, head.file));
    // CAP-009 class A: the hand delete is recorded, so step 2a passes.
    recordHandEdit(root, head.file);
    const before = snapshot(root);
    const result = storeScopedVersion(root, ctx, change("A", "2026-11-03"));
    expect(result).toMatchObject({
      ok: false,
      errors: [{ code: "FILE_MISSING", field: "positions" }],
      data: { missing: { positions: head.id } },
    });
    expect(snapshot(root)).toEqual(before);
  });

  it("a write next to a 0002 whose lstat fails takes 0003, never reusing 0002", () => {
    const root = makeBook();
    const head = stored(root, "A", "2026-11-01");
    expect(head.file.startsWith("positions/0001-")).toBe(true);
    const stray = `positions/0002-${"2".repeat(16)}.yaml`;
    put(root, stray, "stray");
    // CAP-009 class A: the stray is recorded, so step 2a passes, and its lstat
    // fault is armed after step 2a's scan.
    recordHandEdit(root, stray);
    // CAP-104: the recorded stray is committed by hand, so it is outside the
    // write's commit scope and its faked lstat cannot leave HEAD short of it.
    git(root, "add", "-A");
    git(
      root,
      "-c",
      "user.name=t",
      "-c",
      "user.email=t@t.invalid",
      "commit",
      "-q",
      "-m",
      "fixture",
    );
    rec.afterScan.set(path.join(root, stray), "EACCES");
    const result = storeScopedVersion(root, ctx, change("B", "2026-11-02"));
    rec.lstat.clear();
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.file).toBe(`positions/0003-${result.id?.slice(7, 23)}.yaml`);
    expect(readFileSync(path.join(root, stray), "utf8")).toBe("stray");
    expect(rec.opened).not.toContain(path.join(root, stray));
  });
});

describe("doctor's install and ledger reads (in process)", () => {
  const INSTALL = ".capdesk/install.json";
  const LEDGER = ".capdesk/ledger.jsonl";
  const drift = (r: ReturnType<typeof doctor>) =>
    r.errors
      .filter((e) => e.code === "INSTALL_DRIFT" && e.file === INSTALL)
      .map((e) => e.message);
  const chain = (r: ReturnType<typeof doctor>) =>
    r.errors.filter((e) => e.code === "CHAIN_BROKEN").map((e) => e.message);

  it.each(ERRNOS)(
    "install.json open %s: not regular for a swap, cannot be read otherwise",
    (code) => {
      const root = makeBook();
      installFixture(root);
      rec.open.set(path.join(root, INSTALL), code);
      const r = doctor(root);
      expect(drift(r)).toEqual([
        SWAPPED.has(code)
          ? "the install file is not a regular file"
          : `the install file cannot be read (${code})`,
      ]);
      asciiMessages(r.errors);
      clean(r, root);
    },
  );

  it.each(ERRNOS)(
    "install.json lstat %s: the install file cannot be read (errno)",
    (code) => {
      const root = makeBook();
      installFixture(root);
      rec.lstat.set(path.join(root, INSTALL), code);
      const r = doctor(root);
      expect(drift(r)).toEqual([`the install file cannot be read (${code})`]);
      asciiMessages(r.errors);
      clean(r, root);
    },
  );

  it.each(["lstat", "open"] as const)(
    "install.json ENOENT at the %s: no install finding",
    (at) => {
      const root = makeBook();
      installFixture(root);
      rec[at].set(path.join(root, INSTALL), "ENOENT");
      expect(drift(doctor(root))).toEqual([]);
    },
  );

  it.each(ERRNOS)(
    "ledger open %s: CHAIN_BROKEN not a regular file for a swap, cannot be read otherwise",
    (code) => {
      const root = makeBook();
      rec.open.set(path.join(root, LEDGER), code);
      const r = doctor(root);
      expect(chain(r)).toEqual([
        SWAPPED.has(code)
          ? "the ledger is not a regular file in a real .capdesk directory"
          : `the ledger cannot be read (${code})`,
      ]);
      expect(r.data).toEqual({ entries: null, paths: null });
      asciiMessages(r.errors);
      clean(r, root);
    },
  );

  it.each(ERRNOS)(
    "ledger lstat %s: the ledger cannot be read (errno)",
    (code) => {
      const root = makeBook();
      rec.lstat.set(path.join(root, LEDGER), code);
      const r = doctor(root);
      expect(chain(r)).toEqual([`the ledger cannot be read (${code})`]);
      asciiMessages(r.errors);
      clean(r, root);
    },
  );
});
