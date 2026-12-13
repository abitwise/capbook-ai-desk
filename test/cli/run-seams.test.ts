// CAP-024 T5: the run commands at the node:fs seam (criteria 4, 7, 13, 14, 16 and
// 18; ADR-0030 decision 8). node:fs is wrapped as in cap082-qe.test.ts and
// config-read.test.ts: listings, opens, fstats and reads are recorded, and a fault
// can be armed on one path. A write (step 2a) and a read (the read gate) both run
// the out-of-band scan first, and the scan lists and hashes the book too, so the
// scan's own calls are measured on a solo scan and let through uncounted: a fault
// starts at the command's own call, and a count is the command's calls minus the
// scan's. The forged error's message holds a marker, so a leak is seen.
import path from "node:path";
import { beforeEach, describe, expect, it, vi } from "vitest";

type RealFs = typeof import("node:fs");

const rec = vi.hoisted(() => ({
  on: false,
  listed: [] as string[],
  opened: [] as string[],
  /** readdir faults: path to errno, after `pass` good listings. */
  readdir: new Map<string, { code: string; pass: number }>(),
  /** open faults on one path: the fstat or the read fails, after `pass` good opens. */
  file: undefined as
    | { path: string; at: "fstat" | "read"; code: string; pass: number }
    | undefined,
  fds: new Set<number>(),
}));

function forged(p: string, code: string, syscall: string): Error {
  return Object.assign(
    new Error(`a\ncapdesk: OK: forged ${code}: ${syscall} '${p}'`),
    { code, syscall, path: p },
  );
}

vi.mock("node:fs", async (importOriginal) => {
  const real = await importOriginal<RealFs>();
  const wrapped = {
    ...real,
    readdirSync: ((p: string, ...rest: unknown[]) => {
      const key = String(p);
      if (rec.on) rec.listed.push(key);
      const fault = rec.readdir.get(key);
      if (fault !== undefined) {
        if (fault.pass > 0) fault.pass -= 1;
        else throw forged(key, fault.code, "scandir");
      }
      return (real.readdirSync as (...a: unknown[]) => unknown)(p, ...rest);
    }) as RealFs["readdirSync"],
    openSync: ((p: string, ...rest: unknown[]) => {
      const key = String(p);
      if (rec.on) rec.opened.push(key);
      const fd = (real.openSync as (...a: unknown[]) => number)(p, ...rest);
      const f = rec.file;
      if (f !== undefined && f.path === key) {
        if (f.pass > 0) f.pass -= 1;
        else rec.fds.add(fd);
      }
      return fd;
    }) as RealFs["openSync"],
    fstatSync: ((fd: number, ...rest: unknown[]) => {
      const st = (
        real.fstatSync as (...a: unknown[]) => import("node:fs").Stats
      )(fd, ...rest);
      if (rec.fds.has(fd) && rec.file?.at === "fstat") {
        return Object.assign(
          Object.create(Object.getPrototypeOf(st) as object),
          st,
          {
            isFile: () => false,
            isDirectory: () => true,
          },
        ) as import("node:fs").Stats;
      }
      return st;
    }) as RealFs["fstatSync"],
    readSync: ((fd: number, ...rest: unknown[]) => {
      if (rec.fds.has(fd) && rec.file?.at === "read") {
        throw forged("fd", rec.file.code, "read");
      }
      return (real.readSync as (...a: unknown[]) => number)(fd, ...rest);
    }) as RealFs["readSync"],
    closeSync: (fd: number) => {
      rec.fds.delete(fd);
      real.closeSync(fd);
    },
  };
  return { ...wrapped, default: wrapped };
});

const { outOfBandScan } = await import("../../src/core/book/doctor.js");
const { makeBook, snapshot } = await import("../helpers/book.js");
const { AS_OF, computeBook, policyOf, pos, putPrices, close } =
  await import("../helpers/compute-book.js");
const { crit12Book, runJson, start } = await import("../helpers/run-book.js");

const HINT =
  "restore the file from git; positions/*, policy/* and state.yaml cannot be adopted";
const MANIFEST = "runs/0001-status/manifest.yaml";

function disarm(): void {
  rec.on = false;
  rec.listed = [];
  rec.opened = [];
  rec.readdir.clear();
  rec.file = undefined;
  rec.fds.clear();
}

beforeEach(disarm);

/** The listings and opens of `fn`, recorded. */
async function recorded<T>(fn: () => T | Promise<T>) {
  rec.listed = [];
  rec.opened = [];
  rec.on = true;
  try {
    const out = await fn();
    return { out, listed: [...rec.listed], opened: [...rec.opened] };
  } finally {
    rec.on = false;
  }
}

/** The scan's own calls on `root`, measured on a solo scan. */
const scanCalls = (root: string) => recorded(() => outOfBandScan(root));

const count = (xs: string[], p: string) => xs.filter((x) => x === p).length;
const under = (xs: string[], dir: string) =>
  xs.filter((x) => x === dir || x.startsWith(`${dir}${path.sep}`)).sort();

/** Fails the listing of `<root>/<rel>` with `code`, once the scan's listings passed. */
async function armListing(root: string, rel: string, code: string) {
  const key = path.join(root, rel);
  const scan = await scanCalls(root);
  rec.readdir.set(key, { code, pass: count(scan.listed, key) });
}

/** Faults the manifest's fstat or read, once the scan's opens of it passed. */
async function armFile(root: string, at: "fstat" | "read", code = "EIO") {
  const key = path.join(root, MANIFEST);
  const scan = await scanCalls(root);
  rec.file = { path: key, at, code, pass: count(scan.opened, key) };
}

function clean(body: unknown, root: string): void {
  const json = JSON.stringify(body);
  expect(json).not.toContain("forged");
  expect(json).not.toContain(root);
}

describe("criterion 4: a malformed id touches no path built from it", () => {
  it.each(["../x", "0001-other", "1-status"])(
    "%s: RUN_NOT_FOUND, no listing or open under runs/ beyond the scan's",
    async (id) => {
      const root = makeBook();
      await start(root);
      const was = snapshot(root);
      const scan = await scanCalls(root);
      const cmd = await recorded(() => runJson(root, "run", "finish", id));
      expect(cmd.out.code).toBe(2);
      expect(cmd.out.body.errors.map((e) => e.code)).toEqual(["RUN_NOT_FOUND"]);
      expect(cmd.out.body.data).toEqual({ run: id });
      const runs = path.join(root, "runs");
      expect(under(cmd.listed, runs)).toEqual(under(scan.listed, runs));
      expect(under(cmd.opened, runs)).toEqual(under(scan.opened, runs));
      const fromId = path.resolve(runs, id);
      expect(
        [...cmd.listed, ...cmd.opened].filter(
          (p) => p === fromId || p.startsWith(`${fromId}${path.sep}`),
        ),
      ).toEqual(
        [...scan.listed, ...scan.opened].filter(
          (p) => p === fromId || p.startsWith(`${fromId}${path.sep}`),
        ),
      );
      expect(snapshot(root)).toEqual(was);
    },
  );
});

describe("criteria 7 and 13: a missing head reads nothing under policy/, positions/ or prices/", () => {
  it("criterion 7: a fresh book with EACCES armed on prices/ exits 0, prices null, 0 listings of prices/", async () => {
    const root = makeBook();
    putPrices(root, AS_OF, { closes: [close("EQ-A", "1.00")], fx: [] });
    await armListing(root, "prices", "EACCES");
    const scan = rec.readdir.get(path.join(root, "prices"))?.pass ?? 0;
    const cmd = await recorded(() =>
      runJson(
        root,
        "run",
        "start",
        "--workflow",
        "setup",
        "--dispatch",
        "spawn",
      ),
    );
    disarm();
    expect(cmd.out.code).toBe(0);
    expect(count(cmd.listed, path.join(root, "prices"))).toBe(scan);
  });

  it("criterion 13: one head alone: the command reads under policy/, positions/ and prices/ only what the scan reads", async () => {
    for (const root of [
      computeBook({
        policy: policyOf([["equity", 1]]),
        prices: { [AS_OF]: { closes: [close("EQ-A", "1.00")], fx: [] } },
      }),
      computeBook({
        positions: [pos("EQ-A", "1")],
        prices: { [AS_OF]: { closes: [close("EQ-A", "1.00")], fx: [] } },
      }),
    ]) {
      const scan = await scanCalls(root);
      const cmd = await recorded(() => start(root));
      expect(cmd.out.code).toBe(0);
      for (const dir of ["policy", "positions", "prices"]) {
        const d = path.join(root, dir);
        expect(under(cmd.opened, d)).toEqual(under(scan.opened, d));
        expect(under(cmd.listed, d)).toEqual(under(scan.listed, d));
      }
    }
  });
});

describe("criterion 14: EIO on the prices/ listing", () => {
  it("run start gives compute's single error for it, and the book is unchanged", async () => {
    const root = crit12Book();
    await armListing(root, "prices", "EIO");
    const c = await runJson(root, "compute", "--as-of", AS_OF);
    disarm();
    const want = {
      code: "FILE_MODIFIED",
      message: "the directory cannot be listed (EIO)",
      file: "prices",
      hint: HINT,
    };
    expect(c.body.errors).toEqual([want]);
    const was = snapshot(root);
    await armListing(root, "prices", "EIO");
    const r = await start(root);
    disarm();
    expect(r.code).toBe(2);
    expect(r.body.errors).toEqual([want]);
    clean(r.body, root);
    expect(snapshot(root)).toEqual(was);
  });
});

describe("criterion 16: runs/ cannot be listed", () => {
  it.each(["EACCES", "EIO", "ESTALE"])(
    "%s: run start gives exactly 1 FILE_MODIFIED file runs, no new run, the book unchanged",
    async (code) => {
      const root = makeBook();
      await start(root);
      await runJson(root, "run", "finish", "0001-status");
      const was = snapshot(root);
      await armListing(root, "runs", code);
      const r = await start(root);
      disarm();
      expect(r.code).toBe(2);
      expect(r.body.errors).toEqual([
        {
          code: "FILE_MODIFIED",
          message: `the directory cannot be listed (${code})`,
          file: "runs",
          hint: HINT,
        },
      ]);
      clean(r.body, root);
      expect(snapshot(root)).toEqual(was);
    },
  );

  it("EIO: run status with no id gives the same single error", async () => {
    const root = makeBook();
    await start(root);
    await armListing(root, "runs", "EIO");
    const r = await runJson(root, "run", "status");
    expect(r.code).toBe(2);
    expect(r.body.errors).toEqual([
      {
        code: "FILE_MODIFIED",
        message: "the directory cannot be listed (EIO)",
        file: "runs",
        hint: HINT,
      },
    ]);
  });
});

describe("criterion 18: the reader's seam rows", () => {
  it.each([
    ["fstat", "the run manifest is not a regular file"],
    ["read", "the run manifest cannot be read (EIO)"],
  ] as const)(
    "%s: run finish and run status give exactly the row's FILE_MODIFIED, the book unchanged",
    async (at, message) => {
      const root = makeBook();
      await start(root);
      const was = snapshot(root);
      for (const argv of [
        ["run", "finish", "0001-status"],
        ["run", "status", "0001-status"],
      ]) {
        await armFile(root, at);
        const r = await runJson(root, ...argv);
        disarm();
        expect(r.code).toBe(2);
        expect(r.body.errors).toEqual([
          { code: "FILE_MODIFIED", message, file: MANIFEST, hint: HINT },
        ]);
        clean(r.body, root);
        expect(snapshot(root)).toEqual(was);
      }
    },
  );
});

describe("ADR-0030 decision 8: the kit version reads nothing", () => {
  it("run start opens no .capdesk/install.json", async () => {
    const root = makeBook();
    const cmd = await recorded(() => start(root));
    expect(cmd.out.code).toBe(0);
    expect(
      cmd.opened.filter((p) =>
        p.endsWith(path.join(".capdesk", "install.json")),
      ),
    ).toEqual([]);
  });
});
