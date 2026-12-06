// CAP-115 (ADR-0004 gf-arch78): an open that fails with an errno Node cannot name
// (code "UNKNOWN", as a socket gives on macOS) is checked once more with lstat.
// A present entry that is not a regular file is "not-regular"; anything else
// stays unreadable (UNKNOWN). Named codes keep their result and get no second
// lstat. On Linux an unnamed errno cannot be produced for real, so node:fs is
// mocked: the open of one path first swaps the entry for the kind a case names,
// then throws code UNKNOWN, errno -102. The first lstat (in locate) sees a
// regular file, so the swap happens at the open. Each lstat, open and read call
// is counted.
import { createServer, type Server } from "node:net";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

type RealFs = typeof import("node:fs");
type Swap = "socket" | "dir" | "symlink" | "file" | "gone";

const h = vi.hoisted(() => ({
  watch: "",
  socketSrc: "",
  swap: "file",
  openCode: "UNKNOWN",
  lstatThrows: undefined as Error | undefined,
  opens: 0,
  reads: 0,
  lstatsAfterOpen: 0,
  fds: new Set<number>(),
}));

vi.mock("node:fs", async (importOriginal) => {
  const real = await importOriginal<RealFs>();
  const doSwap = (): void => {
    if (h.swap === "file") return;
    real.rmSync(h.watch, { force: true });
    if (h.swap === "socket") real.renameSync(h.socketSrc, h.watch);
    if (h.swap === "dir") real.mkdirSync(h.watch);
    if (h.swap === "symlink") {
      const target = `${h.watch}.target`;
      real.writeFileSync(target, "target");
      real.symlinkSync(target, h.watch);
    }
  };
  const wrapped = {
    ...real,
    lstatSync: ((p: string, options?: object) => {
      if (p === h.watch && h.opens > 0) {
        h.lstatsAfterOpen++;
        if (h.lstatThrows !== undefined) throw h.lstatThrows;
      }
      return (real.lstatSync as (p: string, o?: object) => unknown)(p, options);
    }) as RealFs["lstatSync"],
    openSync: ((p: string, flags: number, mode?: number) => {
      if (p !== h.watch) {
        const fd = real.openSync(p, flags, mode);
        h.fds.add(fd);
        return fd;
      }
      h.opens++;
      doSwap();
      throw Object.assign(new Error("forged"), {
        code: h.openCode,
        errno: -102,
      });
    }) as RealFs["openSync"],
    readSync: ((
      fd: number,
      buf: Buffer,
      offset: number,
      length: number,
      position: null,
    ) => {
      h.reads++;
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
const { mkdirSync, writeFileSync } = await import("node:fs");

const servers: Server[] = [];

beforeEach(() => {
  h.watch = "";
  h.socketSrc = "";
  h.swap = "file";
  h.openCode = "UNKNOWN";
  h.lstatThrows = undefined;
  h.opens = 0;
  h.reads = 0;
  h.lstatsAfterOpen = 0;
  h.fds.clear();
});

afterEach(async () => {
  await Promise.all(
    servers
      .splice(0)
      .map((s) => new Promise<void>((resolve) => s.close(() => resolve()))),
  );
});

const errno = (code: string) => Object.assign(new Error("forged"), { code });

/** A listening Unix socket at `file` (a short path: macOS caps sun_path at 104 bytes). */
async function socketAt(file: string): Promise<void> {
  const server = createServer();
  servers.push(server);
  await new Promise<void>((resolve) => server.listen(file, resolve));
}

/** Watches `file`, and when the case swaps in a socket, readies it at `<dir>/s`. */
async function arm(dir: string, file: string, swap: Swap): Promise<void> {
  h.watch = file;
  h.swap = swap;
  if (swap === "socket") {
    h.socketSrc = path.join(dir, "s");
    await socketAt(h.socketSrc);
  }
  // The setup (makeBook runs git and reads) is not the call under test.
  h.opens = 0;
  h.reads = 0;
  h.lstatsAfterOpen = 0;
}

/** A temp dir with the regular file d/f.md, watched at its open. */
async function bookFile(swap: Swap): Promise<string> {
  const root = tempDir();
  mkdirSync(path.join(root, "d"));
  writeFileSync(path.join(root, "d", "f.md"), "hello");
  await arm(root, path.join(root, "d", "f.md"), swap);
  return root;
}

/** A fresh book with .capdesk/config.yaml watched at its open. */
async function configBook(swap: Swap): Promise<string> {
  const root = makeBook();
  await arm(root, path.join(root, CONFIG_FILE), swap);
  return root;
}

const readers = {
  readBookFile: (root: string) => readBookFile(root, "d/f.md"),
  readListedFile: (root: string) => readListedFile(root, "d", "f.md"),
  hashBookFile: (root: string) => hashBookFile(root, "d/f.md"),
};

const configFault = (message: string) => ({
  ok: false,
  errors: [{ code: "CONFIG_INVALID", message, file: CONFIG_FILE }],
});
const NOT_REGULAR = configFault("the config file is not a regular file");
const UNKNOWN_FAULT = configFault("the config file cannot be read (UNKNOWN)");

describe("criterion 2: an UNKNOWN open of a socket, a directory or a link is not-regular", () => {
  for (const [name, read] of Object.entries(readers)) {
    for (const swap of ["socket", "dir", "symlink"] as const) {
      it(`${name}: a ${swap} at the open gives not-regular with no read, no descriptor open, 1 lstat after the open`, async () => {
        const root = await bookFile(swap);
        expect(read(root)).toStrictEqual({ ok: false, reason: "not-regular" });
        expect(h.opens).toBe(1);
        expect(h.reads).toBe(0);
        expect(h.fds.size).toBe(0);
        expect(h.lstatsAfterOpen).toBe(1);
      });
    }
  }
});

describe("criterion 3: an UNKNOWN open of a regular file, or a second lstat that fails, stays unreadable (UNKNOWN)", () => {
  const UNREADABLE = { ok: false, reason: "unreadable", errno: "UNKNOWN" };
  for (const [name, read] of Object.entries(readers)) {
    it(`${name}: a regular file at the open gives unreadable UNKNOWN`, async () => {
      const root = await bookFile("file");
      expect(read(root)).toStrictEqual(UNREADABLE);
      expect(h.opens).toBe(1);
      expect(h.reads).toBe(0);
      expect(h.fds.size).toBe(0);
    });
    it(`${name}: a socket whose lstat after the open throws EACCES gives unreadable UNKNOWN`, async () => {
      const root = await bookFile("socket");
      h.lstatThrows = errno("EACCES");
      expect(read(root)).toStrictEqual(UNREADABLE);
      expect(h.reads).toBe(0);
      expect(h.fds.size).toBe(0);
    });
    it(`${name}: an entry gone at the open, lstat throwing ENOENT, gives unreadable UNKNOWN, not missing`, async () => {
      const root = await bookFile("gone");
      h.lstatThrows = errno("ENOENT");
      expect(read(root)).toStrictEqual(UNREADABLE);
      expect(h.reads).toBe(0);
      expect(h.fds.size).toBe(0);
    });
  }
});

describe("criterion 4: loadConfig names the same two refusals", () => {
  for (const swap of ["socket", "dir", "symlink"] as const) {
    it(`a ${swap} at the config open is not a regular file`, async () => {
      const root = await configBook(swap);
      expect(loadConfig(root)).toStrictEqual(NOT_REGULAR);
      expect(h.reads).toBe(0);
      expect(h.fds.size).toBe(0);
    });
  }
  it("a regular file at the config open is cannot be read (UNKNOWN)", async () => {
    const root = await configBook("file");
    expect(loadConfig(root)).toStrictEqual(UNKNOWN_FAULT);
    expect(h.reads).toBe(0);
    expect(h.fds.size).toBe(0);
  });
  it("a socket whose lstat after the open throws is cannot be read (UNKNOWN)", async () => {
    const root = await configBook("socket");
    h.lstatThrows = errno("EACCES");
    expect(loadConfig(root)).toStrictEqual(UNKNOWN_FAULT);
    expect(h.reads).toBe(0);
    expect(h.fds.size).toBe(0);
  });
});

describe("criterion 5: a named code keeps its result and gets no lstat after the open", () => {
  const named = [
    ["EACCES", { ok: false, reason: "unreadable", errno: "EACCES" }],
    ["EIO", { ok: false, reason: "unreadable", errno: "EIO" }],
    ["ENXIO", { ok: false, reason: "not-regular" }],
  ] as const;
  for (const [code, result] of named) {
    it(`readBookFile: ${code} with a socket at the open gives the base result`, async () => {
      const root = await bookFile("socket");
      h.openCode = code;
      expect(readers.readBookFile(root)).toStrictEqual(result);
      expect(h.lstatsAfterOpen).toBe(0);
      expect(h.reads).toBe(0);
    });
    it(`loadConfig: ${code} with a socket at the open gives the base message`, async () => {
      const root = await configBook("socket");
      h.openCode = code;
      expect(loadConfig(root)).toStrictEqual(
        code === "ENXIO"
          ? NOT_REGULAR
          : configFault(`the config file cannot be read (${code})`),
      );
      expect(h.lstatsAfterOpen).toBe(0);
      expect(h.reads).toBe(0);
    });
  }
});
