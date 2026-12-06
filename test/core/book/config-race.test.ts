// CAP-070: loadConfig survives a swap of .capdesk/config.yaml after its lstat
// (R-066-2, NFR-14, ADR-0004 gf-arch24 item 2). node:fs is wrapped; lstatSync
// calls the real one, then, when a hook is armed for that path, renames a
// prepared entry over it and returns the real (regular-file) stats. Every
// fixture is synthetic, built in a temp dir.
import { execFileSync } from "node:child_process";
import {
  constants,
  mkdirSync,
  readFileSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  CONFIG_FILE,
  configYaml,
  loadConfig,
} from "../../../src/core/book/config.js";
import { makeBook, tempDir } from "../../helpers/book.js";

type RealFs = typeof import("node:fs");

// Only opens of `watch` (the config path) are counted: makeBook opens other
// files (the lock) before the test arms anything.
interface Hooks {
  watch: string;
  swap?: { path: string; prepared: string };
  openThrows?: Error;
  opens: number;
  closes: number;
  openFlags: number[];
  bytesRead: number;
  fds: Set<number>;
}

const h = vi.hoisted((): Hooks => ({
  watch: "",
  opens: 0,
  closes: 0,
  openFlags: [],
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
        // A directory cannot be renamed over a file, so remove the file first.
        real.rmSync(p);
        real.renameSync(prepared, p);
      }
      return stats;
    },
    openSync: (p: string, flags: number, mode?: number) => {
      if (p !== h.watch) return real.openSync(p, flags, mode);
      h.opens++;
      h.openFlags.push(flags);
      if (h.openThrows !== undefined) throw h.openThrows;
      // Without O_NONBLOCK a FIFO with no writer blocks this worker forever;
      // fail loudly instead of hanging.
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
    readSync: (
      fd: number,
      buf: Buffer,
      offset: number,
      length: number,
      position: null,
    ) => {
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
const NOT_REGULAR = "the config file is not a regular file";
const REFUSED = {
  ok: false,
  errors: [{ code: "CONFIG_INVALID", message: NOT_REGULAR, file: CONFIG_FILE }],
};
const DIST_CONFIG = pathToFileURL(
  path.resolve(import.meta.dirname, "../../../dist/core/book/config.js"),
).href;

/** A book from init; the hooks watch its config.yaml. */
function book(): string {
  const root = makeBook();
  h.watch = path.join(root, CONFIG_FILE);
  return root;
}

/** A book from init, with the swap armed to put `prepare`'s entry over config.yaml. */
function armed(prepare: (swapPath: string) => void): string {
  const root = book();
  const swapPath = path.join(root, ".capdesk", "swap");
  prepare(swapPath);
  h.swap = { path: path.join(root, CONFIG_FILE), prepared: swapPath };
  return root;
}

beforeEach(() => {
  h.watch = "";
  h.swap = undefined;
  h.openThrows = undefined;
  h.opens = 0;
  h.closes = 0;
  h.openFlags = [];
  h.bytesRead = 0;
  h.fds.clear();
});

describe("CAP-070: a swap after lstat is refused, never followed or blocked on", () => {
  it("criterion 1: a symlink to an outside file is refused and the outside file stays untouched", () => {
    const outside = path.join(tempDir(), "outside.yaml");
    writeFileSync(outside, `${configYaml("auto")}${SECRET}: 1\n`);
    const before = readFileSync(outside);
    const root = armed((p) => symlinkSync(outside, p));
    const result = loadConfig(root);
    expect(result).toEqual(REFUSED);
    expect(JSON.stringify(result)).not.toContain(SECRET);
    expect(readFileSync(outside).equals(before)).toBe(true);
    expect(h.openFlags).toHaveLength(1);
    const flags = h.openFlags[0] ?? 0;
    expect(flags & constants.O_NOFOLLOW).toBe(constants.O_NOFOLLOW);
    expect(flags & constants.O_NONBLOCK).toBe(constants.O_NONBLOCK);
    expect(flags & (constants.O_WRONLY | constants.O_RDWR)).toBe(0);
  });

  it("a dangling symlink is refused as not regular, not missing", () => {
    const root = armed((p) =>
      symlinkSync(path.join(path.dirname(p), "nowhere"), p),
    );
    expect(loadConfig(root)).toEqual(REFUSED);
  });

  it("a FIFO swapped in is refused by fstat, with the descriptor closed and nothing read", () => {
    const root = armed((p) => execFileSync("mkfifo", [p]));
    expect(loadConfig(root)).toEqual(REFUSED);
    expect(h.opens).toBe(1);
    expect(h.closes).toBe(h.opens);
    expect(h.bytesRead).toBe(0);
  });

  it("a directory swapped in is refused, with the descriptor closed", () => {
    const root = armed((p) => mkdirSync(p));
    expect(loadConfig(root)).toEqual(REFUSED);
    expect(h.closes).toBe(h.opens);
  });

  it("any other open error is CONFIG_INVALID with its errno (CAP-008 R3)", () => {
    const root = book();
    h.openThrows = Object.assign(new Error("io"), { code: "EIO" });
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
  });

  it("a regular config loads as before with one open and one close", () => {
    const root = book();
    expect(loadConfig(root)).toEqual({
      ok: true,
      config: {
        schema: 1,
        approval_mode: "chat",
        dispatch: "auto",
        git: { autocommit: true },
      },
    });
    expect(h.opens).toBe(1);
    expect(h.closes).toBe(1);
  });

  it("a missing config is still reported as missing", () => {
    const root = book();
    rmSync(path.join(root, CONFIG_FILE));
    expect(loadConfig(root)).toEqual({
      ok: false,
      errors: [
        {
          code: "CONFIG_INVALID",
          message: "the config file is missing",
          file: CONFIG_FILE,
        },
      ],
    });
  });
});

describe("CAP-070 criterion 2: a FIFO swap cannot hang loadConfig", () => {
  it("returns within 5 s in a child that is killed after 10 s", () => {
    const root = makeBook();
    const configPath = path.join(root, CONFIG_FILE);
    const fifo = path.join(root, ".capdesk", "swap");
    execFileSync("mkfifo", [fifo]);
    // A blocking open of a FIFO with no writer cannot be ended by a test
    // timeout, so the swap and the load run in a child under a SIGKILL timeout.
    // The child wraps fs.lstatSync before it imports the built dist/ module
    // (globalSetup builds it from src/), so the module sees the wrapper.
    const script = [
      `import fs from "node:fs";`,
      `import { syncBuiltinESMExports } from "node:module";`,
      `const configPath = ${JSON.stringify(configPath)};`,
      `const fifo = ${JSON.stringify(fifo)};`,
      `const realLstat = fs.lstatSync;`,
      `let swapped = false;`,
      `fs.lstatSync = (p, ...rest) => {`,
      `  const stats = realLstat(p, ...rest);`,
      `  if (!swapped && p === configPath) { swapped = true; fs.renameSync(fifo, configPath); }`,
      `  return stats;`,
      `};`,
      `syncBuiltinESMExports();`,
      `const { loadConfig } = await import(${JSON.stringify(DIST_CONFIG)});`,
      `const started = performance.now();`,
      `const result = loadConfig(${JSON.stringify(root)});`,
      `process.stdout.write(JSON.stringify({ result, swapped, ms: performance.now() - started }));`,
    ].join("\n");
    const out = execFileSync(
      process.execPath,
      ["--input-type=module", "-e", script],
      { encoding: "utf8", timeout: 10_000, killSignal: "SIGKILL" },
    );
    const seen = JSON.parse(out) as {
      result: unknown;
      swapped: boolean;
      ms: number;
    };
    expect(seen.swapped).toBe(true);
    expect(seen.ms).toBeLessThan(5000);
    expect(seen.result).toEqual(REFUSED);
  }, 20_000);
});
