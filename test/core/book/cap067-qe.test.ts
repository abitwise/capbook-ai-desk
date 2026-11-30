// CAP-067 QE (subtask cap-067-qe): edge cases for the heads cap and the book read
// bounds that the engineer's tests leave to review (ADR-0006 gf-arch22 item 4,
// "(gf-arch32) Output and read bounds"; ADR-0004 gf-arch24 item 2).
// - readBookFile reads at most the bound plus 1 bytes, measured on large sparse
//   files through a wrapped node:fs (no device is ever read);
// - nothing is hashed past the bound, and the hash starts only after the last read;
// - the descriptor is closed on every path, the failure paths included;
// - "too-large" through every caller: readHeads, readVersion, storeScopedVersion;
// - the heads cap at its edges, and no key text past the 64-code-point cut.
// Fixtures are built at test time; the sparse files are removed with the temp dir.
import {
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  statSync,
  symlinkSync,
  truncateSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const probe = vi.hoisted(() => ({
  events: [] as string[],
  readBytes: 0,
  /** The furthest byte offset any read asked for: never past the bound plus 1. */
  reach: 0,
  opened: [] as number[],
  closed: [] as number[],
  hashes: 0,
  failRead: false,
  fakeFstat: false,
  reset() {
    this.events = [];
    this.readBytes = 0;
    this.reach = 0;
    this.opened = [];
    this.closed = [];
    this.hashes = 0;
    this.failRead = false;
    this.fakeFstat = false;
  },
}));

vi.mock("node:fs", async (importOriginal) => {
  const real = await importOriginal<typeof import("node:fs")>();
  const wrapped = {
    ...real,
    openSync: ((...args: Parameters<typeof real.openSync>) => {
      const fd = real.openSync(...args);
      probe.opened.push(fd);
      return fd;
    }) as typeof real.openSync,
    closeSync: ((fd: number) => {
      probe.closed.push(fd);
      real.closeSync(fd);
    }) as typeof real.closeSync,
    fstatSync: ((...args: Parameters<typeof real.fstatSync>) => {
      const st = real.fstatSync(...args);
      if (probe.fakeFstat) {
        if (st !== undefined) st.isFile = () => false;
      }
      return st;
    }) as typeof real.fstatSync,
    readSync: ((
      fd: number,
      buf: NodeJS.ArrayBufferView,
      ...rest: unknown[]
    ) => {
      if (probe.failRead) {
        throw Object.assign(new Error("injected"), { code: "EIO" });
      }
      const length =
        typeof rest[1] === "number" ? rest[1] : (buf as Buffer).byteLength;
      probe.reach = Math.max(probe.reach, probe.readBytes + length);
      const n = (real.readSync as (...a: unknown[]) => number)(
        fd,
        buf,
        ...rest,
      );
      probe.readBytes += n;
      probe.events.push("read");
      return n;
    }) as typeof real.readSync,
  };
  return { ...wrapped, default: wrapped };
});

vi.mock("node:crypto", async (importOriginal) => {
  const real = await importOriginal<typeof import("node:crypto")>();
  const wrapped = {
    ...real,
    createHash: ((...args: Parameters<typeof real.createHash>) => {
      probe.hashes += 1;
      probe.events.push("hash");
      return real.createHash(...args);
    }) as typeof real.createHash,
  };
  return { ...wrapped, default: wrapped };
});

const { readBookFile, VERSION_FILE_MAX_BYTES } =
  await import("../../../src/core/book/read.js");
const { readHeads, readVersion, STATE_YAML } =
  await import("../../../src/core/book/versions.js");
const { storeScopedVersion } =
  await import("../../../src/core/positions/store.js");
const { makeBook, HOST, NOW, git, recordHandEdit } =
  await import("../../helpers/book.js");
const { put, writeState, storeVersion, v1, importOrigin } =
  await import("../../helpers/versions.js");

const HINT =
  "restore the file from git; positions/*, policy/* and state.yaml cannot be adopted";
const EXTRA = "the heads file holds a key other than policy and positions";
const HEADS_OVER = "the heads file is larger than 65536 bytes";
const VERSION_OVER = "the stored version is larger than 16777216 bytes";
const GIB = 1024 * 1024 * 1024;
const BIG = 60_000;

let root = "";
beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), "capdesk-cap067-qe-"));
  probe.reset();
});
afterEach(() => {
  probe.reset();
  rmSync(root, { recursive: true, force: true });
});

/** A sparse file of `size` bytes at `rel` (only its length is written). */
function sparse(base: string, rel: string, size: number) {
  put(base, rel, "");
  truncateSync(join(base, rel), size);
  expect(statSync(join(base, rel)).size).toBe(size);
}

/** Every descriptor opened since the reset was closed, in the same order. */
function expectAllClosed() {
  expect(probe.opened.length).toBeGreaterThan(0);
  expect(probe.closed).toEqual(probe.opened);
}

describe(
  "readBookFile reads at most the bound plus 1 bytes",
  { timeout: 30_000 },
  () => {
    it(
      "a 1 GiB sparse file under the default bound: too-large after 16777217 bytes, never hashed",
      () => {
        sparse(root, "positions/big.yaml", GIB);
        probe.reset();
        const r = readBookFile(root, "positions/big.yaml");
        expect(r).toEqual({ ok: false, reason: "too-large" });
        expect(probe.reach).toBeLessThanOrEqual(VERSION_FILE_MAX_BYTES + 1);
        expect(probe.readBytes).toBe(VERSION_FILE_MAX_BYTES + 1);
        expect(probe.hashes).toBe(0);
        expectAllClosed();
      },
      BIG,
    );

    it("a 1 GiB sparse file under a 65536-byte bound reads 65537 bytes", () => {
      sparse(root, "f", GIB);
      probe.reset();
      expect(readBookFile(root, "f", 65536)).toEqual({
        ok: false,
        reason: "too-large",
      });
      expect(probe.reach).toBeLessThanOrEqual(65537);
      expect(probe.readBytes).toBe(65537);
      expect(probe.hashes).toBe(0);
      expectAllClosed();
    });

    it("exactly the bound: hashed once, and only after the last read", () => {
      put(root, "f", Buffer.alloc(3 * 65536 + 5, 0x61));
      probe.reset();
      const r = readBookFile(root, "f", 3 * 65536 + 5);
      expect(r.ok).toBe(true);
      expect(probe.readBytes).toBe(3 * 65536 + 5);
      expect(probe.reach).toBe(3 * 65536 + 6);
      expect(probe.hashes).toBe(1);
      expect(probe.events.lastIndexOf("read")).toBeLessThan(
        probe.events.indexOf("hash"),
      );
      expectAllClosed();
    });

    it("the bound plus 1 across a chunk edge: never hashed", () => {
      put(root, "f", Buffer.alloc(65536 + 1, 0x61));
      probe.reset();
      expect(readBookFile(root, "f", 65536)).toEqual({
        ok: false,
        reason: "too-large",
      });
      expect(probe.readBytes).toBe(65537);
      expect(probe.hashes).toBe(0);
      expectAllClosed();
    });
  },
);

describe(
  "readBookFile closes the descriptor on every path",
  { timeout: 30_000 },
  () => {
    it("ok", () => {
      put(root, "f", "abc");
      probe.reset();
      expect(readBookFile(root, "f", 3).ok).toBe(true);
      expectAllClosed();
    });

    it("too-large", () => {
      put(root, "f", "abcd");
      probe.reset();
      expect(readBookFile(root, "f", 3)).toEqual({
        ok: false,
        reason: "too-large",
      });
      expectAllClosed();
    });

    it("fstat says not a regular file", () => {
      put(root, "f", "abc");
      probe.reset();
      probe.fakeFstat = true;
      expect(readBookFile(root, "f", 3)).toEqual({
        ok: false,
        reason: "not-regular",
      });
      expectAllClosed();
      expect(probe.readBytes).toBe(0);
    });

    it("a read that throws is unreadable with an ASCII errno, nothing hashed", () => {
      put(root, "f", "abc");
      probe.reset();
      probe.failRead = true;
      expect(readBookFile(root, "f", 3)).toEqual({
        ok: false,
        reason: "unreadable",
        errno: "EIO",
      });
      expect(probe.hashes).toBe(0);
      expectAllClosed();
    });
  },
);

describe("too-large through every caller", { timeout: 30_000 }, () => {
  it("readHeads: a 1 GiB sparse state.yaml is one problem after 65537 bytes", () => {
    sparse(root, STATE_YAML, GIB);
    probe.reset();
    expect(readHeads(root)).toEqual({
      ok: false,
      errors: [
        {
          code: "FILE_MODIFIED",
          message: HEADS_OVER,
          file: STATE_YAML,
          hint: HINT,
        },
      ],
    });
    expect(probe.readBytes).toBe(65537);
    expect(probe.hashes).toBe(0);
    expectAllClosed();
  });

  it(
    "readVersion: a 1 GiB sparse candidate is one problem after 16777217 bytes",
    () => {
      const id16 = "00112233445566ff";
      const id = `sha256:${id16}${"0".repeat(48)}`;
      const file = `positions/0001-${id16}.yaml`;
      sparse(root, file, GIB);
      writeState(root, { policy: null, positions: id });
      probe.reset();
      expect(readVersion(root, "positions", id, "positions")).toEqual({
        ok: false,
        errors: [
          { code: "FILE_MODIFIED", message: VERSION_OVER, file, hint: HINT },
        ],
      });
      expect(probe.readBytes).toBe(VERSION_FILE_MAX_BYTES + 1);
      expect(probe.hashes).toBe(0);
      expectAllClosed();
    },
    BIG,
  );

  it(
    "readVersion: an oversized and a linked candidate, one problem each in name order",
    () => {
      const id16 = "00112233445566ff";
      const id = `sha256:${id16}${"0".repeat(48)}`;
      sparse(root, `positions/0001-${id16}.yaml`, 16777217);
      put(root, "elsewhere.yaml", "x");
      symlinkSync(
        join(root, "elsewhere.yaml"),
        join(root, `positions/0002-${id16}.yaml`),
      );
      const r = readVersion(root, "positions", id, "positions");
      expect(r).toEqual({
        ok: false,
        errors: [
          {
            code: "FILE_MODIFIED",
            message: VERSION_OVER,
            file: `positions/0001-${id16}.yaml`,
            hint: HINT,
          },
          {
            code: "FILE_MODIFIED",
            message: "the stored version is not a regular file",
            file: `positions/0002-${id16}.yaml`,
            hint: HINT,
          },
        ],
      });
    },
    BIG,
  );

  describe("storeScopedVersion", () => {
    const ctx = {
      command: "test store",
      profile: "interactive" as const,
      run: null,
      now: NOW,
      pid: process.pid,
      host: HOST,
    };
    const change = (asOf: string) => ({
      account: "A",
      asOf,
      positions: [
        {
          account: "A",
          instrument: "ETF-WORLD",
          quantity: "1",
          cost_basis: "1",
          currency: "EUR",
        },
      ],
      cash: [],
      origin: importOrigin("A"),
    });
    /** Sizes outside .git, the ledger lines and HEAD: no full read of a sparse file. */
    const stamp = (book: string) => {
      const out: Record<string, number> = {};
      const walk = (rel: string) => {
        for (const e of readdirSync(join(book, rel), { withFileTypes: true })) {
          const r = rel === "" ? e.name : `${rel}/${e.name}`;
          if (r === ".git") continue;
          if (e.isDirectory()) walk(r);
          else out[r] = statSync(join(book, r)).size;
        }
      };
      walk("");
      return {
        out,
        ledger: readFileSync(join(book, ".capdesk/ledger.jsonl"), "utf8"),
        head: git(book, "rev-parse", "HEAD"),
      };
    };

    it(
      "an oversized head version refuses with its FILE_MODIFIED and writes nothing",
      () => {
        const book = makeBook();
        try {
          const first = storeScopedVersion(book, ctx, change("2026-11-01"));
          if (!first.ok || first.file === undefined) throw new Error("setup");
          truncateSync(join(book, first.file), 64 * 1024 * 1024);
          // CAP-009 class A: the hand edit is recorded, so step 2a passes.
          recordHandEdit(book, first.file);
          const before = stamp(book);
          const r = storeScopedVersion(book, ctx, change("2026-11-02"));
          expect(r).toMatchObject({
            ok: false,
            errors: [
              {
                code: "FILE_MODIFIED",
                message: VERSION_OVER,
                file: first.file,
              },
            ],
          });
          expect(r.ok || r.errors).toHaveLength(1);
          expect(stamp(book)).toEqual(before);
        } finally {
          rmSync(book, { recursive: true, force: true });
        }
      },
      BIG,
    );

    it(
      "an oversized state.yaml refuses with the heads bound and writes nothing",
      () => {
        const book = makeBook();
        try {
          truncateSync(join(book, STATE_YAML), 65537);
          // CAP-009 class A: the hand edit is recorded, so step 2a passes.
          recordHandEdit(book, STATE_YAML);
          const before = stamp(book);
          const r = storeScopedVersion(book, ctx, change("2026-11-01"));
          expect(r).toMatchObject({
            ok: false,
            errors: [
              { code: "FILE_MODIFIED", message: HEADS_OVER, file: STATE_YAML },
            ],
          });
          expect(r.ok || r.errors).toHaveLength(1);
          expect(stamp(book)).toEqual(before);
        } finally {
          rmSync(book, { recursive: true, force: true });
        }
      },
      BIG,
    );
  });
});

describe("the heads cap at its edges", { timeout: 30_000 }, () => {
  const NULL_HEADS = "policy: null\npositions: null\n";
  const BAD_HEADS = "policy: 1\npositions: 2\n";
  const keys = (n: number) =>
    Array.from(
      { length: n },
      (_, i) => `k${String(i).padStart(4, "0")}: 1\n`,
    ).join("");
  const countMessage = (t: number) =>
    `the heads file has ${t} faults; only the first 200 are listed`;
  const errorsOf = (r: ReturnType<typeof readHeads>) => {
    if (r.ok) throw new Error("expected a refusal");
    return r.errors;
  };

  it("2 head faults plus 198 keys are exactly 200 problems, no count", () => {
    put(root, STATE_YAML, BAD_HEADS + keys(198));
    const errors = errorsOf(readHeads(root));
    expect(errors).toHaveLength(200);
    expect(errors.map((e) => e.field).slice(0, 2)).toEqual([
      "policy",
      "positions",
    ]);
    expect(errors.every((e) => e.field !== undefined)).toBe(true);
  });

  it("2 head faults plus 199 keys: the head faults first, then the count of 201", () => {
    put(root, STATE_YAML, BAD_HEADS + keys(199));
    const errors = errorsOf(readHeads(root));
    expect(errors).toHaveLength(201);
    expect(errors.map((e) => e.field).slice(0, 3)).toEqual([
      "policy",
      "positions",
      "k0000",
    ]);
    expect(errors[199]?.field).toBe("k0197");
    expect(errors[200]).toEqual({
      code: "FILE_MODIFIED",
      message: countMessage(201),
      file: STATE_YAML,
      hint: HINT,
    });
  });

  it("the most keys that fit, padded to exactly 65536 bytes: 7278 faults counted", () => {
    const body = NULL_HEADS + keys(7278);
    const pad = 65536 - Buffer.byteLength(body);
    expect(pad).toBe(5);
    const text = `${body}#${"p".repeat(pad - 2)}\n`;
    expect(Buffer.byteLength(text)).toBe(65536);
    put(root, STATE_YAML, text);
    const errors = errorsOf(readHeads(root));
    expect(errors).toHaveLength(201);
    expect(errors[200]?.message).toBe(countMessage(7278));
  }, 30_000);

  it("the same keys one byte over: only the bound problem, no count", () => {
    const body = NULL_HEADS + keys(7278);
    const text = `${body}#${"p".repeat(65537 - Buffer.byteLength(body) - 2)}\n`;
    expect(Buffer.byteLength(text)).toBe(65537);
    put(root, STATE_YAML, text);
    expect(readHeads(root)).toEqual({
      ok: false,
      errors: [
        {
          code: "FILE_MODIFIED",
          message: HEADS_OVER,
          file: STATE_YAML,
          hint: HINT,
        },
      ],
    });
  });

  it("250 keys of 100 code points: no text past the cut, fixed messages only", () => {
    const tail = "\u{1D538}".repeat(35);
    const longKey = (i: number) =>
      `q${String(i).padStart(4, "0")}${"y".repeat(60)}${tail}`;
    expect([...longKey(0)]).toHaveLength(100);
    const text =
      NULL_HEADS +
      Array.from({ length: 250 }, (_, i) => `${longKey(i)}: 1\n`).join("");
    expect(Buffer.byteLength(text)).toBeLessThanOrEqual(65536);
    put(root, STATE_YAML, text);
    const r = readHeads(root);
    const errors = errorsOf(r);
    expect(errors).toHaveLength(201);
    const cut = `${EXTRA} (key cut to 64 code points)`;
    errors.slice(0, 200).forEach((e, i) => {
      expect(e.message).toBe(cut);
      expect(e.field).toBe(
        `q${String(i).padStart(4, "0")}${"y".repeat(59)}...`,
      );
      expect([...(e.field ?? "")]).toHaveLength(67);
    });
    expect(errors[200]).toEqual({
      code: "FILE_MODIFIED",
      message: countMessage(250),
      file: STATE_YAML,
      hint: HINT,
    });
    const json = JSON.stringify(r);
    expect(json).not.toContain("\u{1D538}");
    expect(json).not.toContain("q0200");
    expect(json).not.toContain("q0249");
  });
});

it("a stored version under the bound still reads through the wrapped read", () => {
  const s = storeVersion(root, v1(), "0001");
  writeState(root, { policy: null, positions: s.id });
  probe.reset();
  const r = readVersion(root, "positions", s.id, "positions");
  expect(r).toEqual({ ok: true, id: s.id, file: s.file, bytes: s.bytes });
  expect(probe.readBytes).toBe(s.bytes.length);
  expectAllClosed();
});

describe("the other refusals keep their fixed messages through both callers", () => {
  it("readVersion: fstat says not regular after the listing", () => {
    const s = storeVersion(root, v1(), "0001");
    probe.reset();
    probe.fakeFstat = true;
    expect(readVersion(root, "positions", s.id, "positions")).toEqual({
      ok: false,
      errors: [
        {
          code: "FILE_MODIFIED",
          message: "the stored version is not a regular file",
          file: s.file,
          hint: HINT,
        },
      ],
    });
    expectAllClosed();
  });

  it("readVersion: a read that throws names only the errno", () => {
    const s = storeVersion(root, v1(), "0001");
    probe.reset();
    probe.failRead = true;
    expect(readVersion(root, "positions", s.id, "positions")).toEqual({
      ok: false,
      errors: [
        {
          code: "FILE_MODIFIED",
          message: "the stored version cannot be read (EIO)",
          file: s.file,
          hint: HINT,
        },
      ],
    });
    expectAllClosed();
  });

  it("readHeads: a read that throws names only the errno", () => {
    writeState(root, { policy: null, positions: null });
    probe.reset();
    probe.failRead = true;
    expect(readHeads(root)).toEqual({
      ok: false,
      errors: [
        {
          code: "FILE_MODIFIED",
          message: "the heads file cannot be read (EIO)",
          file: STATE_YAML,
          hint: HINT,
        },
      ],
    });
    expectAllClosed();
  });
});
