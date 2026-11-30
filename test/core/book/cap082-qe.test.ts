// CAP-082 QE (S80-1): the cases the seam tests in cap082-unlisted.test.ts do not
// reach. node:fs is wrapped as there, plus two extras: a listing that fails only
// after N good listings of the same folder (an intermittent EIO or ESTALE between
// two listings of one command), and an lstat of the folder itself that fails (the
// locate step one level up). The seam's error has the shape a real 0300 folder
// gives on Linux (a bounded probe as uid 1000: code EACCES, syscall scandir, path
// the folder, message "EACCES: permission denied, scandir '<path>'"), and its
// message holds a marker so a leak is seen. No chmod, no skip.
// A guarded write (CAP-009 step 2a) and a read command (the read-side scan) both
// scan the book first, and the scan lists the folder too: its walk, and the
// locate of each ledgered file it hashes. The cases below count and fault the
// command's own listings, so armAfterScan lets the scan's listings pass first,
// uncounted. The scan's refusal on a folder that stays unlistable is pinned in
// cap009-cap082.test.ts.
import { describe, expect, it, vi, beforeEach } from "vitest";
import path from "node:path";
import { readdirSync } from "node:fs";

type RealFs = typeof import("node:fs");

interface Fault {
  /** The errno code, or undefined for an error with no code at all. */
  code: string | undefined;
  /** Listings of this path that still succeed before the fault starts. */
  after: number;
}

const rec = vi.hoisted(() => ({
  readdir: new Map<string, Fault>(),
  seen: new Map<string, number>(),
  lstat: new Map<string, string>(),
  /** Listings that pass through uncounted before the fault's count starts. */
  pass: new Map<string, number>(),
  /** When set, listings of `key` are counted (see scanListings). */
  count: undefined as { key: string; n: number } | undefined,
}));

function forged(p: string, code: string | undefined, syscall: string): Error {
  const err = new Error(
    `a\ncapdesk: OK: forged ${String(code)}: ${syscall} '${p}'`,
  );
  return code === undefined
    ? Object.assign(err, { syscall, path: p })
    : Object.assign(err, { code, syscall, path: p });
}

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
      const fault = rec.readdir.get(key);
      if (fault !== undefined) {
        const n = rec.seen.get(key) ?? 0;
        rec.seen.set(key, n + 1);
        if (n >= fault.after) throw forged(key, fault.code, "scandir");
      }
      return (real.readdirSync as (...a: unknown[]) => unknown)(p, ...rest);
    }) as RealFs["readdirSync"],
    lstatSync: ((p: string, ...rest: unknown[]) => {
      const code = rec.lstat.get(String(p));
      if (code !== undefined) throw forged(String(p), code, "lstat");
      return (real.lstatSync as (...a: unknown[]) => unknown)(p, ...rest);
    }) as RealFs["lstatSync"],
  };
  return { ...wrapped, default: wrapped };
});

const { run } = await import("../../../src/cli/main.js");
const { candidates, nextNumber, readVersion } =
  await import("../../../src/core/book/versions.js");
const { storeScopedVersion } =
  await import("../../../src/core/positions/store.js");
const { outOfBandScan } = await import("../../../src/core/book/doctor.js");
const { HOST, makeBook, NOW, snapshot } = await import("../../helpers/book.js");
const { bookV1V2 } = await import("../../helpers/positions-book.js");
const { importOrigin, put, storeVersion, v1, writeState } =
  await import("../../helpers/versions.js");

const HINT =
  "restore the file from git; positions/*, policy/* and state.yaml cannot be adopted";
const CODES = ["EACCES", "EIO", "ESTALE"] as const;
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

function disarm(): void {
  rec.readdir.clear();
  rec.seen.clear();
  rec.lstat.clear();
  rec.pass.clear();
  rec.count = undefined;
}

beforeEach(disarm);

const unlisted = (kind: string, code: string) => ({
  code: "FILE_MODIFIED",
  message: `the directory cannot be listed (${code})`,
  file: kind,
  hint: HINT,
});

/** Fails every listing of `<root>/<rel>` after the first `after` good ones. */
function arm(root: string, rel: string, code: string | undefined, after = 0) {
  rec.readdir.set(rel === "" ? root : path.join(root, rel), { code, after });
}

/** How many times the scan (outOfBandScan) lists `<root>/<rel>`, measured. */
function scanListings(root: string, rel: string): number {
  rec.count = { key: path.join(root, rel), n: 0 };
  outOfBandScan(root);
  const { n } = rec.count;
  rec.count = undefined;
  return n;
}

/** As arm, once the scan's own listings of the folder have passed uncounted. */
function armAfterScan(
  root: string,
  rel: string,
  code: string | undefined,
  after = 0,
) {
  rec.pass.set(path.join(root, rel), scanListings(root, rel));
  arm(root, rel, code, after);
}

function clean(result: unknown, root: string): void {
  const json = JSON.stringify(result);
  expect(json).not.toContain("forged");
  expect(json).not.toContain("scandir '");
  expect(json).not.toContain("lstat '");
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

interface Envelope {
  ok: boolean;
  data: Record<string, unknown>;
  errors: { code: string; message: string; file?: string; field?: string }[];
}

async function diff(root: string, ...refs: string[]) {
  const args = ["positions", "diff", "--book", root, "--json"];
  if (refs.length > 0) args.push("--", ...refs);
  const r = await run(args, io);
  return { code: r.code, body: JSON.parse(r.stdout) as Envelope };
}

describe("store: the head reads, then the listing for the next number fails", () => {
  it.each(CODES)(
    "head V2 intact, %s on the second listing: 1 error, no data, nothing written",
    (code) => {
      const { root } = bookV1V2();
      const before = snapshot(root);
      const files = readdirSync(path.join(root, "positions")).sort();
      // Listing 1 is readVersion's (the head); listing 2 is nextNumber's.
      armAfterScan(root, "positions", code, 1);
      const result = storeScopedVersion(root, ctx, change("C", "2026-11-09"));
      const listings = rec.seen.get(path.join(root, "positions"));
      disarm();
      expect(listings).toBe(2);
      expect(result).toEqual({
        ok: false,
        errors: [unlisted("positions", code)],
        warnings: [],
      });
      expect(readdirSync(path.join(root, "positions")).sort()).toEqual(files);
      expect(snapshot(root)).toEqual(before);
      clean(result, root);
    },
  );
});

describe("positions diff: the listing fails part way through one command", () => {
  it.each(CODES)(
    "no argument, head read, %s on the parent's listing: exit 2, 1 error, no data.missing",
    async (code) => {
      const { root } = bookV1V2();
      const before = snapshot(root);
      armAfterScan(root, "positions", code, 1);
      const { code: exit, body } = await diff(root);
      disarm();
      expect(exit).toBe(2);
      expect(body.errors).toEqual([unlisted("positions", code)]);
      expect(body.data).toEqual({});
      expect(snapshot(root)).toEqual(before);
      clean(body, root);
    },
  );

  // after 1: b's reference check fails; after 2: both resolves fail (the check
  // to resolve case, deduped by the read loop); after 3: only b's resolve fails.
  it.each(
    [1, 2, 3].flatMap((after) => CODES.map((c) => [after, c] as const)),
  )(
    "<V1 id16> <V2 id16>, %i good listings then %s: exit 2, exactly 1 error, no REF_*",
    async (after, code) => {
      const { root, s1, s2 } = bookV1V2();
      const before = snapshot(root);
      const refs = [s1.id.slice(7, 23), s2.id.slice(7, 23)];
      armAfterScan(root, "positions", code, after);
      const { code: exit, body } = await diff(root, ...refs);
      disarm();
      expect(exit).toBe(2);
      expect(body.errors).toEqual([unlisted("positions", code)]);
      expect(body.data).toEqual({ refs: { a: refs[0], b: refs[1] } });
      expect(snapshot(root)).toEqual(before);
      clean(body, root);
    },
  );

  it("a malformed <a> is REF_MALFORMED without a listing; <b> then names the folder", async () => {
    const { root, s2 } = bookV1V2();
    const b = s2.id.slice(7, 23);
    arm(root, "positions", "EIO");
    const { code: exit, body } = await diff(root, "NOT-A-REF", b);
    disarm();
    expect(exit).toBe(2);
    expect(body.errors.map((e) => [e.code, e.field ?? e.file])).toEqual([
      ["REF_MALFORMED", "a"],
      ["FILE_MODIFIED", "positions"],
    ]);
    clean(body, root);
  });

  it("no argument with positions: null: POSITIONS_HEAD_NONE, the folder is never listed", async () => {
    const root = makeBook();
    put(root, `positions/0001-${"a".repeat(16)}.yaml`, "a");
    armAfterScan(root, "positions", "EACCES");
    const { code: exit, body } = await diff(root);
    const listings = rec.seen.get(path.join(root, "positions")) ?? 0;
    disarm();
    expect(exit).toBe(2);
    expect(body.errors.map((e) => e.code)).toEqual(["POSITIONS_HEAD_NONE"]);
    expect(listings).toBe(0);
  });
});

describe("one level up: the locate step fails before the folder is listed", () => {
  it.each(CODES)(
    "the book root cannot be listed, %s: nextNumber and readVersion refuse, never 0001",
    (code) => {
      const root = makeBook();
      const s = storeVersion(root, v1(), "0001");
      arm(root, "", code);
      const next = nextNumber(root, "positions");
      const read = readVersion(root, "positions", s.id, "positions");
      disarm();
      expect(next).toEqual({ ok: false, errors: [unlisted("positions", code)] });
      expect(read).toEqual({ ok: false, errors: [unlisted("positions", code)] });
      clean(next, root);
      clean(read, root);
    },
  );

  it.each(CODES)(
    "the lstat of policy/ fails with %s: candidates refuses, never empty",
    (code) => {
      const root = makeBook();
      put(root, `policy/0001-${"a".repeat(16)}.yaml`, "a");
      rec.lstat.set(path.join(root, "policy"), code);
      const listed = candidates(root, "policy");
      const next = nextNumber(root, "policy");
      disarm();
      expect(listed).toEqual({ ok: false, errors: [unlisted("policy", code)] });
      expect(next).toEqual({ ok: false, errors: [unlisted("policy", code)] });
      clean(listed, root);
    },
  );

  it("an lstat ENOENT of the folder (gone since the root listing) is missing: 0001", () => {
    const root = makeBook();
    rec.lstat.set(path.join(root, "positions"), "ENOENT");
    const next = nextNumber(root, "positions");
    disarm();
    expect(next).toBe("0001");
  });
});

describe("the errno is never trusted", () => {
  it.each([
    ["no code at all", undefined],
    ["a lower-case code", "eacces"],
    ["a code with a path in it", "EACCES /etc/passwd"],
  ] as const)("%s becomes UNKNOWN", (_, code) => {
    const root = makeBook();
    const s = storeVersion(root, v1(), "0001");
    writeState(root, { policy: null, positions: s.id });
    arm(root, "positions", code);
    const read = readVersion(root, "positions", s.id, "positions");
    disarm();
    expect(read).toEqual({
      ok: false,
      errors: [unlisted("positions", "UNKNOWN")],
    });
    clean(read, root);
  });

  it("a folder gone between its lstat and its listing (ENOENT at scandir) refuses: fail closed", () => {
    const root = makeBook();
    put(root, `positions/0001-${"a".repeat(16)}.yaml`, "a");
    arm(root, "positions", "ENOENT");
    const next = nextNumber(root, "positions");
    disarm();
    expect(next).toEqual({
      ok: false,
      errors: [unlisted("positions", "ENOENT")],
    });
  });
});
