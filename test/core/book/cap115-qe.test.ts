// CAP-115 QE (cap-115-qe; ADR-0004 gf-arch78): tries to break the second lstat
// that openRegular runs after an open fails with an errno Node cannot name.
// - Named codes (ELOOP, EOPNOTSUPP, ENOTSUP, EPERM, EMFILE, ENOTDIR, ENOENT)
//   keep their result and get nothing at all on the path after the open.
// - A code errnoOf cannot name (none, a number, lower case, a thrown string)
//   takes the same branch as "UNKNOWN".
// - A swap at the second lstat (a regular file with bytes put in place) can only
//   change which refusal is named: no second open, no read, no byte returned.
// - After the failed open the only call on the path is one lstat; no fstat,
//   read or open follows it.
// - A real socket, directory or FIFO at a listed name (no forged errno) is
//   not-regular with no read and every descriptor closed, on every platform.
// node:fs is wrapped as in read-open-unknown.test.ts; when nothing is forged,
// every call goes to the real fs.
import { execFileSync } from "node:child_process";
import { createServer, type Server } from "node:net";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

type RealFs = typeof import("node:fs");
type Swap =
  "socket" | "dir" | "symlink" | "dangling" | "fifo" | "file" | "gone";

interface Seam {
  watch: string;
  socketSrc: string;
  swap: Swap;
  forge: boolean;
  /** What the forged open throws (an Error with a code, or any value). */
  thrown: unknown;
  /** Runs inside the first lstat of the watched path after the open. */
  atSecondLstat: (() => void) | undefined;
  /** When set, that lstat throws lstatValue. */
  lstatThrow: boolean;
  lstatValue: unknown;
  opens: number;
  log: string[];
  fds: Set<number>;
}

const h = vi.hoisted((): Seam => ({
  watch: "",
  socketSrc: "",
  swap: "file",
  forge: true,
  thrown: undefined,
  atSecondLstat: undefined,
  lstatThrow: false,
  lstatValue: undefined,
  opens: 0,
  log: [],
  fds: new Set<number>(),
}));

vi.mock("node:fs", async (importOriginal) => {
  const real = await importOriginal<RealFs>();
  const { execFileSync: exec } =
    await vi.importActual<typeof import("node:child_process")>(
      "node:child_process",
    );
  const doSwap = (): void => {
    if (h.swap === "file") return;
    real.rmSync(h.watch, { force: true });
    if (h.swap === "socket") real.renameSync(h.socketSrc, h.watch);
    if (h.swap === "dir") real.mkdirSync(h.watch);
    if (h.swap === "fifo") exec("mkfifo", [h.watch]);
    if (h.swap === "symlink") {
      const target = `${h.watch}.target`;
      real.writeFileSync(target, "target");
      real.symlinkSync(target, h.watch);
    }
    if (h.swap === "dangling") real.symlinkSync(`${h.watch}.none`, h.watch);
  };
  const wrapped = {
    ...real,
    lstatSync: ((p: string, options?: object) => {
      if (p === h.watch && h.opens > 0) {
        h.log.push("lstat");
        if (h.atSecondLstat !== undefined) h.atSecondLstat();
        if (h.lstatThrow) throw h.lstatValue;
      }
      return (real.lstatSync as (p: string, o?: object) => unknown)(p, options);
    }) as RealFs["lstatSync"],
    openSync: ((p: string, flags: number, mode?: number) => {
      if (h.opens > 0) h.log.push(p === h.watch ? "open" : "open-other");
      if (p !== h.watch || !h.forge) {
        if (p === h.watch) h.opens++;
        const fd = real.openSync(p, flags, mode);
        h.fds.add(fd);
        return fd;
      }
      h.opens++;
      doSwap();
      throw h.thrown;
    }) as RealFs["openSync"],
    fstatSync: ((fd: number) => {
      if (h.opens > 0) h.log.push("fstat");
      return real.fstatSync(fd);
    }) as RealFs["fstatSync"],
    readSync: ((
      fd: number,
      buf: Buffer,
      offset: number,
      length: number,
      position: null,
    ) => {
      h.log.push("read");
      return real.readSync(fd, buf, offset, length, position);
    }) as RealFs["readSync"],
    closeSync: (fd: number) => {
      real.closeSync(fd);
      h.fds.delete(fd);
    },
  };
  return { ...wrapped, default: wrapped };
});

const { hashBookFile, readBookFile, readListedFile } =
  await import("../../../src/core/book/read.js");
const { CONFIG_FILE, loadConfig } =
  await import("../../../src/core/book/config.js");
const { makeBook, tempDir } = await import("../../helpers/book.js");
const { mkdirSync, renameSync, rmSync, writeFileSync } =
  await import("node:fs");

const servers: Server[] = [];
const SECRET = "QE115-SECRET-BYTES";

beforeEach(() => {
  h.watch = "";
  h.socketSrc = "";
  h.swap = "file";
  h.forge = true;
  h.thrown = forged("UNKNOWN");
  h.atSecondLstat = undefined;
  h.lstatThrow = false;
  h.lstatValue = undefined;
  h.opens = 0;
  h.log = [];
  h.fds.clear();
});

afterEach(async () => {
  await Promise.all(
    servers
      .splice(0)
      .map((s) => new Promise<void>((resolve) => s.close(() => resolve()))),
  );
});

function forged(code: unknown): Error {
  return Object.assign(new Error("forged"), { code, errno: -102 });
}

/** A listening Unix socket at `file` (a short path: macOS caps sun_path at 104 bytes). */
async function socketAt(file: string): Promise<void> {
  const server = createServer();
  servers.push(server);
  await new Promise<void>((resolve) => server.listen(file, resolve));
}

/** A temp dir with the regular file d/f.md, watched at its open. */
async function bookFile(swap: Swap): Promise<string> {
  const root = tempDir();
  mkdirSync(path.join(root, "d"));
  writeFileSync(path.join(root, "d", "f.md"), "hello");
  h.watch = path.join(root, "d", "f.md");
  h.swap = swap;
  if (swap === "socket") {
    h.socketSrc = path.join(root, "s");
    await socketAt(h.socketSrc);
  }
  return root;
}

/** Puts a regular file with SECRET in place of the watched entry. */
function secretFile(): void {
  rmSync(h.watch, { recursive: true, force: true });
  writeFileSync(h.watch, SECRET);
}

const readers = {
  readBookFile: (root: string) => readBookFile(root, "d/f.md"),
  readListedFile: (root: string) => readListedFile(root, "d", "f.md"),
  hashBookFile: (root: string) => hashBookFile(root, "d/f.md"),
};
const UNREADABLE = { ok: false, reason: "unreadable", errno: "UNKNOWN" };
const NOT_REGULAR = { ok: false, reason: "not-regular" };

describe("named codes keep the base result and get no call on the path after the open", () => {
  const named = [
    ["ELOOP", NOT_REGULAR],
    ["EOPNOTSUPP", NOT_REGULAR],
    ["ENOTSUP", { ok: false, reason: "unreadable", errno: "ENOTSUP" }],
    ["EPERM", { ok: false, reason: "unreadable", errno: "EPERM" }],
    ["EMFILE", { ok: false, reason: "unreadable", errno: "EMFILE" }],
    ["ENOTDIR", { ok: false, reason: "unreadable", errno: "ENOTDIR" }],
    ["ENOENT", { ok: false, reason: "missing" }],
  ] as const;
  for (const [name, read] of Object.entries(readers)) {
    for (const [code, result] of named) {
      it(`${name}: ${code} with a socket at the open`, async () => {
        const root = await bookFile("socket");
        h.thrown = forged(code);
        expect(read(root)).toStrictEqual(result);
        expect(h.opens).toBe(1);
        expect(h.log).toStrictEqual([]);
        expect(h.fds.size).toBe(0);
      });
    }
  }
});

describe("a code errnoOf cannot name takes the UNKNOWN branch", () => {
  const unnamed: [string, unknown][] = [
    ["no code", forged(undefined)],
    ["a number code", forged(102)],
    ["a lower-case code", forged("eopnotsupp")],
    ["a thrown string", "boom"],
    ["a thrown null", null],
  ];
  for (const [label, thrown] of unnamed) {
    it(`${label}: a socket at the open is not-regular after exactly one lstat`, async () => {
      const root = await bookFile("socket");
      h.thrown = thrown;
      expect(readers.readBookFile(root)).toStrictEqual(NOT_REGULAR);
      expect(h.log).toStrictEqual(["lstat"]);
      expect(h.fds.size).toBe(0);
    });
    it(`${label}: a regular file at the open stays unreadable (UNKNOWN)`, async () => {
      const root = await bookFile("file");
      h.thrown = thrown;
      expect(readers.readBookFile(root)).toStrictEqual(UNREADABLE);
      expect(h.log).toStrictEqual(["lstat"]);
      expect(h.fds.size).toBe(0);
    });
  }
});

describe("UNKNOWN: more kinds, and nothing after the second lstat", () => {
  for (const [name, read] of Object.entries(readers)) {
    for (const swap of ["fifo", "dangling"] as const) {
      it(`${name}: a ${swap} at the open is not-regular`, async () => {
        const root = await bookFile(swap);
        expect(read(root)).toStrictEqual(NOT_REGULAR);
        expect(h.opens).toBe(1);
        expect(h.log).toStrictEqual(["lstat"]);
        expect(h.fds.size).toBe(0);
      });
    }
    it(`${name}: a second lstat that throws a non-Error stays unreadable (UNKNOWN)`, async () => {
      const root = await bookFile("socket");
      h.lstatThrow = true;
      h.lstatValue = "not an error";
      expect(read(root)).toStrictEqual(UNREADABLE);
      expect(h.log).toStrictEqual(["lstat"]);
      expect(h.fds.size).toBe(0);
    });
  }
});

describe("a swap at the second lstat never turns a refusal into a read", () => {
  for (const [name, read] of Object.entries(readers)) {
    for (const swap of ["socket", "dir", "symlink", "gone"] as const) {
      it(`${name}: a ${swap} at the open, a regular file with bytes at the lstat: unreadable, no open, no read`, async () => {
        const root = await bookFile(swap);
        h.atSecondLstat = secretFile;
        const result = read(root);
        expect(result).toStrictEqual(UNREADABLE);
        expect(JSON.stringify(result)).not.toContain(SECRET);
        expect(h.opens).toBe(1);
        expect(h.log).toStrictEqual(["lstat"]);
        expect(h.fds.size).toBe(0);
      });
    }
    it(`${name}: a regular file at the open, a socket at the lstat: not-regular, no open, no read`, async () => {
      const root = await bookFile("file");
      await socketAt(path.join(root, "s"));
      h.atSecondLstat = () => {
        rmSync(h.watch, { force: true });
        renameSync(path.join(root, "s"), h.watch);
      };
      expect(read(root)).toStrictEqual(NOT_REGULAR);
      expect(h.opens).toBe(1);
      expect(h.log).toStrictEqual(["lstat"]);
      expect(h.fds.size).toBe(0);
    });
  }

  it("loadConfig: a socket at the config open, a config with bytes at the lstat: cannot be read (UNKNOWN)", async () => {
    const root = makeBook();
    h.watch = path.join(root, CONFIG_FILE);
    h.swap = "socket";
    h.socketSrc = path.join(root, "s");
    await socketAt(h.socketSrc);
    h.atSecondLstat = secretFile;
    h.log = []; // makeBook runs git and reads; the setup is not the call under test
    const result = loadConfig(root);
    expect(result).toStrictEqual({
      ok: false,
      errors: [
        {
          code: "CONFIG_INVALID",
          message: "the config file cannot be read (UNKNOWN)",
          file: CONFIG_FILE,
        },
      ],
    });
    expect(JSON.stringify(result)).not.toContain(SECRET);
    expect(h.opens).toBe(1);
    expect(h.log.filter((c) => c === "read" || c === "open")).toStrictEqual([]);
  });
});

describe("a real entry at a listed name, nothing forged (every platform)", () => {
  it("a real listening socket is not-regular with no read and no descriptor left open", async () => {
    const root = await bookFile("file");
    h.forge = false;
    rmSync(h.watch);
    await socketAt(h.watch);
    expect(readers.readListedFile(root)).toStrictEqual(NOT_REGULAR);
    expect(h.log.filter((c) => c === "read")).toStrictEqual([]);
    expect(h.fds.size).toBe(0);
  });
  for (const kind of ["dir", "fifo"] as const) {
    it(`a real ${kind} is not-regular with no read and no descriptor left open`, async () => {
      const root = await bookFile("file");
      h.forge = false;
      rmSync(h.watch);
      if (kind === "dir") mkdirSync(h.watch);
      else execFileSync("mkfifo", [h.watch]);
      expect(readers.readListedFile(root)).toStrictEqual(NOT_REGULAR);
      expect(h.log.filter((c) => c === "read")).toStrictEqual([]);
      expect(h.fds.size).toBe(0);
    });
  }
});
