// CAP-070 QE: more swaps of .capdesk/config.yaml after the real lstat in
// loadConfig (R-066-2, NFR-14). node:fs is wrapped as in config-race.test.ts;
// the hook runs once, right after the real lstat returned a regular file, and
// either replaces the path with a prepared entry or deletes it. Opens, closes
// and bytes read are counted for the config path only. Fixtures are synthetic.
import { execFileSync } from "node:child_process";
import {
  mkdirSync,
  readFileSync,
  renameSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import { createServer, type Server } from "node:net";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  BOOK_FILE_MAX_BYTES,
  CHECK_ERRORS_MAX,
  CONFIG_FILE,
  configYaml,
  loadConfig,
} from "../../../src/core/book/config.js";
import { makeBook, tempDir } from "../../helpers/book.js";

type RealFs = typeof import("node:fs");

interface Hooks {
  watch: string;
  swap?: { path: string; prepared: string | null };
  readThrows?: Error;
  fstatThrows?: Error;
  opens: number;
  closes: number;
  bytesRead: number;
  fds: Set<number>;
}

const h = vi.hoisted((): Hooks => ({
  watch: "",
  opens: 0,
  closes: 0,
  bytesRead: 0,
  fds: new Set(),
}));

vi.mock("node:fs", async (importOriginal) => {
  const real = await importOriginal<RealFs>();
  return {
    ...real,
    lstatSync: (p: string) => {
      const stats = real.lstatSync(p);
      if (h.swap !== undefined && h.swap.path === p) {
        const { prepared } = h.swap;
        h.swap = undefined;
        real.rmSync(p);
        if (prepared !== null) real.renameSync(prepared, p);
      }
      return stats;
    },
    openSync: (p: string, flags: number, mode?: number) => {
      if (p !== h.watch) return real.openSync(p, flags, mode);
      h.opens++;
      if (
        (flags & real.constants.O_NONBLOCK) === 0 &&
        real.statSync(p).isFIFO()
      ) {
        throw Object.assign(new Error("blocking open of a FIFO"), {
          code: "QE_BLOCKING_FIFO_OPEN",
        });
      }
      const fd = real.openSync(p, flags);
      h.fds.add(fd);
      return fd;
    },
    fstatSync: (fd: number) => {
      if (h.fds.has(fd) && h.fstatThrows !== undefined) throw h.fstatThrows;
      return real.fstatSync(fd);
    },
    readSync: (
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
    },
    closeSync: (fd: number) => {
      real.closeSync(fd);
      if (h.fds.delete(fd)) h.closes++;
    },
  };
});

const SECRET = "secret_from_outside_the_book";
const REFUSED = {
  ok: false,
  errors: [
    {
      code: "CONFIG_INVALID",
      message: "the config file is not a regular file",
      file: CONFIG_FILE,
    },
  ],
};
const MISSING = {
  ok: false,
  errors: [
    {
      code: "CONFIG_INVALID",
      message: "the config file is missing",
      file: CONFIG_FILE,
    },
  ],
};
const DIST_CONFIG = pathToFileURL(
  path.resolve(import.meta.dirname, "../../../dist/core/book/config.js"),
).href;

/** A book from init whose config.yaml the hooks watch; the swap is armed with `prepare`'s entry (null deletes). */
function armed(prepare: ((swapPath: string) => void) | null): string {
  const root = makeBook();
  const configPath = path.join(root, CONFIG_FILE);
  h.watch = configPath;
  if (prepare === null) {
    h.swap = { path: configPath, prepared: null };
    return root;
  }
  const swapPath = path.join(root, ".capdesk", "swap");
  prepare(swapPath);
  h.swap = { path: configPath, prepared: swapPath };
  return root;
}

/** A book from init whose config.yaml the hooks watch, with no swap armed. */
function watched(): string {
  const root = makeBook();
  h.watch = path.join(root, CONFIG_FILE);
  return root;
}

/** An outside dir holding an outside config with the secret key. */
function outsideConfig(): string {
  const file = path.join(tempDir(), "outside.yaml");
  writeFileSync(file, `${configYaml("auto")}${SECRET}: 1\n`);
  return file;
}

const servers: Server[] = [];

beforeEach(() => {
  h.watch = "";
  h.swap = undefined;
  h.readThrows = undefined;
  h.fstatThrows = undefined;
  h.opens = 0;
  h.closes = 0;
  h.bytesRead = 0;
  h.fds.clear();
});

afterEach(async () => {
  for (const s of servers.splice(0))
    await new Promise<void>((resolve) => s.close(() => resolve()));
});

describe("QE CAP-070: the deletion between lstat and open", () => {
  it("reports a config deleted after the lstat as missing, not as a throw", () => {
    const root = armed(null);
    expect(loadConfig(root)).toEqual(MISSING);
    expect(h.opens).toBe(1);
    expect(h.closes).toBe(0);
  });
});

describe("QE CAP-070: more swap targets are refused and never read", () => {
  it("refuses a symlink to an outside directory", () => {
    const dir = tempDir();
    writeFileSync(path.join(dir, "config.yaml"), `${SECRET}: 1\n`);
    const root = armed((p) => symlinkSync(dir, p));
    const result = loadConfig(root);
    expect(result).toEqual(REFUSED);
    expect(h.opens).toBe(1);
    expect(h.fds.size).toBe(0);
    expect(h.bytesRead).toBe(0);
  });

  it("refuses a symlink to a FIFO without blocking", () => {
    const fifo = path.join(tempDir(), "fifo");
    execFileSync("mkfifo", [fifo]);
    const root = armed((p) => symlinkSync(fifo, p));
    expect(loadConfig(root)).toEqual(REFUSED);
    expect(h.opens).toBe(1);
    expect(h.fds.size).toBe(0);
    expect(h.bytesRead).toBe(0);
  });

  it("refuses a relative symlink to an outside file and leaves it byte-identical", () => {
    const outside = outsideConfig();
    const before = readFileSync(outside);
    const root = armed((p) =>
      symlinkSync(path.relative(path.dirname(p), outside), p),
    );
    const result = loadConfig(root);
    expect(result).toEqual(REFUSED);
    expect(JSON.stringify(result)).not.toContain(SECRET);
    expect(readFileSync(outside).equals(before)).toBe(true);
  });

  it("refuses a directory swap with exactly one open and one close, nothing read", () => {
    const root = armed((p) => mkdirSync(p));
    expect(loadConfig(root)).toEqual(REFUSED);
    expect(h.opens).toBe(1);
    expect(h.closes).toBe(1);
    expect(h.bytesRead).toBe(0);
  });

  it("never reads or follows a socket swapped in: it is not a regular file (CAP-008 criterion 30)", async () => {
    // open(2) on a Unix socket fails (ENXIO on Linux, EOPNOTSUPP on macOS);
    // CAP-008 criterion 30 maps both to the not-regular problem.
    const dir = tempDir();
    const sock = path.join(dir, "s");
    const server = createServer();
    servers.push(server);
    await new Promise<void>((resolve) => server.listen(sock, resolve));
    const root = armed((p) => renameSync(sock, p));
    expect(loadConfig(root)).toEqual(REFUSED);
    expect(h.fds.size).toBe(0);
    expect(h.bytesRead).toBe(0);
  });
});

describe("QE CAP-070: the descriptor is closed on every path after the open", () => {
  it("closes it when fstat throws", () => {
    const root = watched();
    h.fstatThrows = Object.assign(new Error("io"), { code: "EIO" });
    expect(loadConfig(root)).toEqual({
      ok: false,
      errors: [
        {
          code: "CONFIG_INVALID",
          message: "the config file cannot be read (EIO)",
          file: CONFIG_FILE,
        },
      ],
    });
    expect(h.opens).toBe(1);
    expect(h.closes).toBe(1);
  });

  it("closes it when the read throws", () => {
    const root = watched();
    h.readThrows = Object.assign(new Error("io"), { code: "EIO" });
    expect(loadConfig(root)).toEqual({
      ok: false,
      errors: [
        {
          code: "CONFIG_INVALID",
          message: "the config file cannot be read (EIO)",
          file: CONFIG_FILE,
        },
      ],
    });
    expect(h.opens).toBe(1);
    expect(h.closes).toBe(1);
  });

  it("closes it when the read hits the bound", () => {
    const root = watched();
    writeFileSync(h.watch, `${configYaml("auto")}#${"x".repeat(200_000)}\n`);
    expect(loadConfig(root)).toEqual({
      ok: false,
      errors: [
        {
          code: "CONFIG_INVALID",
          message: `the config file is larger than ${BOOK_FILE_MAX_BYTES} bytes`,
          file: CONFIG_FILE,
        },
      ],
    });
    expect(h.bytesRead).toBe(BOOK_FILE_MAX_BYTES + 1);
    expect(h.closes).toBe(1);
  });
});

describe("QE CAP-070: the CAP-066 cut and cap through the new open", () => {
  it("a regular file swapped in from inside the book still gets the key cut and the problem cap", () => {
    const keys = Array.from(
      { length: CHECK_ERRORS_MAX + 5 },
      (_, i) => `${"k".repeat(100)}${String(i)}: 1\n`,
    ).join("");
    const root = armed((p) => writeFileSync(p, `${configYaml("auto")}${keys}`));
    const result = loadConfig(root);
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.errors).toHaveLength(CHECK_ERRORS_MAX + 1);
    for (const e of result.errors.slice(0, CHECK_ERRORS_MAX)) {
      expect(e.message).toBe("unknown key (key cut to 64 code points)");
      expect(e.field).toBe(`${"k".repeat(64)}...`);
    }
    expect(result.errors.at(-1)?.message).toBe(
      `the config file has ${String(CHECK_ERRORS_MAX + 5)} faults; only the first ${String(CHECK_ERRORS_MAX)} are listed`,
    );
    expect(h.opens).toBe(1);
    expect(h.closes).toBe(1);
  });
});

describe("QE CAP-070: the built module with the real node:fs (no vitest mock)", () => {
  function runChild(root: string, prepared: string): string {
    const configPath = path.join(root, CONFIG_FILE);
    const script = [
      `import fs from "node:fs";`,
      `import { syncBuiltinESMExports } from "node:module";`,
      `const configPath = ${JSON.stringify(configPath)};`,
      `const prepared = ${JSON.stringify(prepared)};`,
      `const realLstat = fs.lstatSync;`,
      `let swapped = false;`,
      `fs.lstatSync = (p, ...rest) => {`,
      `  const stats = realLstat(p, ...rest);`,
      `  if (!swapped && p === configPath) { swapped = true; fs.renameSync(prepared, configPath); }`,
      `  return stats;`,
      `};`,
      `syncBuiltinESMExports();`,
      `const { loadConfig } = await import(${JSON.stringify(DIST_CONFIG)});`,
      `const result = loadConfig(${JSON.stringify(root)});`,
      `process.stdout.write(JSON.stringify({ result, swapped }));`,
    ].join("\n");
    return execFileSync(
      process.execPath,
      ["--input-type=module", "-e", script],
      { encoding: "utf8", timeout: 10_000, killSignal: "SIGKILL" },
    );
  }

  it("criterion 1 holds in a child: a symlink to an outside file is refused and no outside value is printed", () => {
    const root = makeBook();
    const outside = outsideConfig();
    const before = readFileSync(outside);
    const prepared = path.join(root, ".capdesk", "swap");
    symlinkSync(outside, prepared);
    const out = runChild(root, prepared);
    expect(out).not.toContain(SECRET);
    const seen = JSON.parse(out) as { result: unknown; swapped: boolean };
    expect(seen.swapped).toBe(true);
    expect(seen.result).toEqual(REFUSED);
    expect(readFileSync(outside).equals(before)).toBe(true);
  }, 20_000);
});
