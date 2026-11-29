// CAP-008 T5 (criterion 30; R3; the R-066-2 per-component residual): loadConfig
// and readConfig read .capdesk/config.yaml through readBookFile. node:fs is
// wrapped as in config-race.test.ts: opens, fstats and reads of the config path
// can be made to throw, and descriptors and bytes read are counted for it.
import { chmodSync, cpSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import path from "node:path";
import { beforeEach, describe, expect, it, vi } from "vitest";

type RealFs = typeof import("node:fs");

const h = vi.hoisted(() => ({
  watch: "",
  openThrows: undefined as Error | undefined,
  fstatThrows: undefined as Error | undefined,
  readThrows: undefined as Error | undefined,
  opens: 0,
  closes: 0,
  bytesRead: 0,
  fds: new Set<number>(),
}));

vi.mock("node:fs", async (importOriginal) => {
  const real = await importOriginal<RealFs>();
  const wrapped = {
    ...real,
    openSync: ((p: string, flags: number, mode?: number) => {
      if (p !== h.watch) return real.openSync(p, flags, mode);
      h.opens++;
      if (h.openThrows !== undefined) throw h.openThrows;
      const fd = real.openSync(p, flags);
      h.fds.add(fd);
      return fd;
    }) as RealFs["openSync"],
    fstatSync: ((fd: number) => {
      if (h.fds.has(fd) && h.fstatThrows !== undefined) throw h.fstatThrows;
      return real.fstatSync(fd);
    }) as RealFs["fstatSync"],
    readSync: ((
      fd: number,
      buf: Buffer,
      offset: number,
      length: number,
      position: null,
    ) => {
      if (h.fds.has(fd) && h.readThrows !== undefined) throw h.readThrows;
      const n = real.readSync(fd, buf, offset, length, position);
      if (h.fds.has(fd)) h.bytesRead += n;
      return n;
    }) as RealFs["readSync"],
    closeSync: (fd: number) => {
      real.closeSync(fd);
      if (h.fds.delete(fd)) h.closes++;
    },
  };
  return { ...wrapped, default: wrapped };
});

const { BOOK_FILE_MAX_BYTES, CONFIG_FILE, configYaml, loadConfig, readConfig } =
  await import("../../../src/core/book/config.js");
const { makeBook, tempDir } = await import("../../helpers/book.js");

const isRoot = process.getuid?.() === 0;
const LF = "\n";
const SECRET = "secret_from_outside_the_book";

const fault = (message: string) => ({
  ok: false,
  errors: [{ code: "CONFIG_INVALID", message, file: CONFIG_FILE }],
});
const NOT_REGULAR = fault("the config file is not a regular file");
const MISSING = fault("the config file is missing");
const errno = (code: string) =>
  Object.assign(new Error(`x${LF}capdesk: OK: forged`), { code });

beforeEach(() => {
  h.watch = "";
  h.openThrows = undefined;
  h.fstatThrows = undefined;
  h.readThrows = undefined;
  h.opens = 0;
  h.closes = 0;
  h.bytesRead = 0;
  h.fds.clear();
});

function watched(): string {
  const root = makeBook();
  h.watch = path.join(root, CONFIG_FILE);
  return root;
}

describe("criterion 30: a socket at the config open is not a regular file", () => {
  for (const code of ["EOPNOTSUPP", "ENXIO"]) {
    it(`gives not a regular file for ${code}, with no descriptor open and no byte read`, () => {
      const root = watched();
      h.openThrows = errno(code);
      expect(loadConfig(root)).toEqual(NOT_REGULAR);
      expect(h.opens).toBe(1);
      expect(h.fds.size).toBe(0);
      expect(h.bytesRead).toBe(0);
    });
  }

  it("keeps ELOOP as not a regular file and ENOENT as missing", () => {
    const root = watched();
    h.openThrows = errno("ELOOP");
    expect(loadConfig(root)).toEqual(NOT_REGULAR);
    h.openThrows = errno("ENOENT");
    expect(loadConfig(root)).toEqual(MISSING);
  });
});

describe("R3: any other config read error is CONFIG_INVALID with the errno, never a throw", () => {
  for (const at of ["open", "fstat", "read"] as const) {
    it(`gives cannot be read (EIO) when ${at} fails, with the descriptor closed`, () => {
      const root = watched();
      const err = errno("EIO");
      if (at === "open") h.openThrows = err;
      if (at === "fstat") h.fstatThrows = err;
      if (at === "read") h.readThrows = err;
      const result = loadConfig(root);
      expect(result).toEqual(fault("the config file cannot be read (EIO)"));
      expect(JSON.stringify(result)).not.toContain("forged");
      expect(h.closes).toBe(at === "open" ? 0 : 1);
      expect(h.fds.size).toBe(0);
    });
  }

  it("gives (UNKNOWN) for a code that is not an ASCII errno", () => {
    const root = watched();
    h.openThrows = errno(`E${LF}X`);
    expect(loadConfig(root)).toEqual(
      fault("the config file cannot be read (UNKNOWN)"),
    );
  });

  it.skipIf(isRoot)("gives (EACCES) for a mode-000 config", () => {
    const root = makeBook();
    chmodSync(path.join(root, CONFIG_FILE), 0o000);
    expect(loadConfig(root)).toEqual(
      fault("the config file cannot be read (EACCES)"),
    );
  });

  it("gives larger than the bound for an oversized config", () => {
    const root = makeBook();
    writeFileSync(
      path.join(root, CONFIG_FILE),
      `${configYaml("auto")}#${"x".repeat(BOOK_FILE_MAX_BYTES)}\n`,
    );
    expect(loadConfig(root)).toEqual(
      fault(`the config file is larger than ${BOOK_FILE_MAX_BYTES} bytes`),
    );
  });
});

describe("R-066-2: each component is listed and lstat-ed", () => {
  it("gives missing for a config under a symlinked .capdesk, and no outside key reaches the result", () => {
    const root = makeBook();
    const copy = path.join(tempDir(), "capdesk");
    cpSync(path.join(root, ".capdesk"), copy, { recursive: true });
    writeFileSync(
      path.join(copy, "config.yaml"),
      `${configYaml("auto")}${SECRET}: 1\n`,
    );
    rmSync(path.join(root, ".capdesk"), { recursive: true });
    symlinkSync(copy, path.join(root, ".capdesk"));
    const result = loadConfig(root);
    expect(result).toEqual(MISSING);
    expect(JSON.stringify(result)).not.toContain(SECRET);
    expect(JSON.stringify(readConfig(root))).not.toContain(SECRET);
  });
});

describe("readConfig gives git.autocommit for doctor (ADR-0004 gf-arch24 item 4)", () => {
  function withConfig(text: string): string {
    const root = makeBook();
    writeFileSync(path.join(root, CONFIG_FILE), text);
    return root;
  }
  const yaml = (autocommit: string) =>
    configYaml("auto").replace(
      '"autocommit": true',
      `"autocommit": ${autocommit}`,
    );

  it("is true for true and false for false, with the config result", () => {
    expect(readConfig(withConfig(yaml("true")))).toMatchObject({
      autocommit: true,
      result: { ok: true },
    });
    expect(readConfig(withConfig(yaml("false")))).toMatchObject({
      autocommit: false,
      result: { ok: true },
    });
  });

  it('is true for the string "no", with the field finding', () => {
    const read = readConfig(withConfig(yaml('"no"')));
    expect(read.autocommit).toBe(true);
    expect(read.result).toEqual({
      ok: false,
      errors: [
        {
          code: "CONFIG_INVALID",
          message: "wrong value or type",
          file: CONFIG_FILE,
          field: "git.autocommit",
        },
      ],
    });
  });

  it("is true for a config that is too large, unparseable, missing or not a map", () => {
    for (const text of [
      `${yaml("false")}#${"x".repeat(BOOK_FILE_MAX_BYTES)}\n`,
      "a: [\n",
      "- 1\n",
      "git: 1\n",
    ]) {
      expect(readConfig(withConfig(text)).autocommit).toBe(true);
    }
    const root = makeBook();
    rmSync(path.join(root, CONFIG_FILE));
    expect(readConfig(root)).toEqual({ result: MISSING, autocommit: true });
  });

  it("loadConfig equals readConfig's result", () => {
    const root = withConfig(`${yaml("false")}harness: x\n`);
    expect(loadConfig(root)).toEqual(readConfig(root).result);
  });
});
