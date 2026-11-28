import { execFileSync } from "node:child_process";
import {
  appendFileSync,
  constants,
  mkdirSync,
  mkdtempSync,
  rmSync,
  symlinkSync,
  truncateSync,
  writeFileSync,
} from "node:fs";
import { createServer } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
  afterAll,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";
import { readInputFile } from "../../../src/core/book/input-file.js";

// CAP-057 QE/E2E: tries to break the ADR-0026 reader. node:fs is wrapped, and
// every wrapper passes through to the real call unless a test sets a hook. The
// hooks swap a FIFO or a device in after the stat, force short reads, grow or
// shrink a file during the read, and fail a read or a close. They count opens
// and closes, which is portable where an OS descriptor count is not.

type RealFs = typeof import("node:fs");

interface Hooks {
  statSaysRegular: boolean;
  statFault?: () => never;
  opens: number;
  closes: number;
  openFlags: number[];
  readChunk: number;
  bytesRead: number;
  onRead?: () => void;
  readThrows?: Error;
  closeThrows?: Error;
}

const h = vi.hoisted((): Hooks => ({
  statSaysRegular: false,
  opens: 0,
  closes: 0,
  openFlags: [],
  readChunk: 0,
  bytesRead: 0,
}));

vi.mock("node:fs", async (importOriginal) => {
  const real = await importOriginal<RealFs>();
  return {
    ...real,
    statSync: (path: string) => {
      h.statFault?.();
      const stats = real.statSync(path);
      // A regular file at stat time, swapped for something else before the open.
      return h.statSaysRegular ? { ...stats, isFile: () => true } : stats;
    },
    openSync: (path: string, flags: number) => {
      h.opens++;
      h.openFlags.push(flags);
      // Without O_NONBLOCK a FIFO with no writer blocks this worker forever, and
      // no test timeout can end a synchronous call; fail loudly instead.
      if (
        (flags & real.constants.O_NONBLOCK) === 0 &&
        real.statSync(path).isFIFO()
      ) {
        throw Object.assign(new Error("blocking open of a FIFO"), {
          code: "QE_BLOCKING_FIFO_OPEN",
        });
      }
      return real.openSync(path, flags);
    },
    readSync: (
      fd: number,
      buf: Buffer,
      offset: number,
      length: number,
      position: null,
    ) => {
      h.onRead?.();
      if (h.readThrows !== undefined) throw h.readThrows;
      const want = h.readChunk > 0 ? Math.min(length, h.readChunk) : length;
      const n = real.readSync(fd, buf, offset, want, position);
      h.bytesRead += n;
      return n;
    },
    closeSync: (fd: number) => {
      real.closeSync(fd);
      h.closes++;
      if (h.closeThrows !== undefined) throw h.closeThrows;
    },
  };
});

const MAX = 1048576;
const RSS_LIMIT = 200 * 1024 * 1024;

let dir = "";
beforeAll(() => {
  dir = mkdtempSync(join(tmpdir(), "capdesk-input-qe-"));
});
afterAll(() => {
  rmSync(dir, { recursive: true, force: true });
});
beforeEach(() => {
  h.statSaysRegular = false;
  h.statFault = undefined;
  h.opens = 0;
  h.closes = 0;
  h.openFlags = [];
  h.readChunk = 0;
  h.bytesRead = 0;
  h.onRead = undefined;
  h.readThrows = undefined;
  h.closeThrows = undefined;
});

function target(name: string): { abs: string; given: string } {
  return { abs: join(dir, name), given: `in/ZQXJ-${name}.csv` };
}

function pattern(size: number): Buffer {
  const buf = Buffer.alloc(size);
  for (let i = 0; i < size; i++) buf[i] = (i * 31 + 7) % 251;
  return buf;
}

/** Criterion 5's shape, for the refusals found here. */
function expectRefusal(
  result: ReturnType<typeof readInputFile>,
  code: string,
  abs: string,
  given: string,
) {
  expect(result.ok).toBe(false);
  if (result.ok) return;
  const problem = result.error;
  expect(problem.code).toBe(code);
  expect(problem.file).toBe(given);
  expect(Object.keys(problem).sort()).toEqual(
    ["code", "file", "hint", "message"].sort(),
  );
  expect(problem.message).not.toContain(given);
  expect(problem.message).not.toContain(abs);
  expect(problem.message).not.toContain("ZQXJ");
  expect(problem.message).toMatch(/^[\x20-\x7e]*$/);
}

describe("readInputFile under attack (CAP-057 QE)", () => {
  describe("ADR-0026 step 1: a non-regular file found by stat is never opened", () => {
    it("opens none of a FIFO, a folder, /dev/zero, a symlink to a FIFO or to a folder", () => {
      const fifo = target("s1-fifo");
      execFileSync("mkfifo", [fifo.abs]);
      const folder = target("s1-folder");
      mkdirSync(folder.abs);
      const toFifo = target("s1-link-fifo");
      symlinkSync(fifo.abs, toFifo.abs);
      const toFolder = target("s1-link-folder");
      symlinkSync(folder.abs, toFolder.abs);
      for (const t of [
        fifo,
        folder,
        toFifo,
        toFolder,
        { abs: "/dev/zero", given: "in/ZQXJ-zero" },
      ]) {
        expectRefusal(
          readInputFile(t.abs, t.given),
          "INPUT_FILE_NOT_REGULAR",
          t.abs,
          t.given,
        );
      }
      expect(h.opens).toBe(0);
      expect(process.memoryUsage().rss).toBeLessThan(RSS_LIMIT);
    });

    it("refuses /dev/null and a Unix socket as not regular, unopened", async () => {
      const sock = target("s1-sock");
      const server = createServer();
      await new Promise<void>((resolve) => server.listen(sock.abs, resolve));
      try {
        expectRefusal(
          readInputFile(sock.abs, sock.given),
          "INPUT_FILE_NOT_REGULAR",
          sock.abs,
          sock.given,
        );
      } finally {
        await new Promise<void>((resolve) => server.close(() => resolve()));
      }
      const given = "in/ZQXJ-null";
      expectRefusal(
        readInputFile("/dev/null", given),
        "INPUT_FILE_NOT_REGULAR",
        "/dev/null",
        given,
      );
      expect(h.opens).toBe(0);
    });
  });

  describe("ADR-0026 step 2: a FIFO or device swapped in after the stat", () => {
    it("opens a FIFO without blocking and refuses it on fstat", () => {
      h.statSaysRegular = true;
      const fifo = target("s2-fifo");
      execFileSync("mkfifo", [fifo.abs]);
      const result = readInputFile(fifo.abs, fifo.given);
      expectRefusal(result, "INPUT_FILE_NOT_REGULAR", fifo.abs, fifo.given);
      expect(h.openFlags).toHaveLength(1);
      expect(h.openFlags[0]! & constants.O_NONBLOCK).toBe(constants.O_NONBLOCK);
      expect(h.openFlags[0]! & (constants.O_WRONLY | constants.O_RDWR)).toBe(0);
      expect(h.bytesRead).toBe(0);
      expect(h.closes).toBe(h.opens);
    });

    it("refuses /dev/zero on fstat before reading a byte, RSS under 200 MB", () => {
      h.statSaysRegular = true;
      const given = "in/ZQXJ-zero";
      expectRefusal(
        readInputFile("/dev/zero", given),
        "INPUT_FILE_NOT_REGULAR",
        "/dev/zero",
        given,
      );
      expect(h.bytesRead).toBe(0);
      expect(h.closes).toBe(1);
      expect(process.memoryUsage().rss).toBeLessThan(RSS_LIMIT);
    });
  });

  describe("ADR-0026 step 3: the bounded read", () => {
    it("loops over short reads and returns all 1048576 bytes", () => {
      h.readChunk = 4093;
      const t = target("s3-short");
      const bytes = pattern(MAX);
      writeFileSync(t.abs, bytes);
      const result = readInputFile(t.abs, t.given);
      expect(result.ok).toBe(true);
      if (result.ok) expect(result.bytes.equals(bytes)).toBe(true);
    });

    it("loops over short reads and still refuses 1048577 bytes", () => {
      h.readChunk = 4093;
      const t = target("s3-short-big");
      writeFileSync(t.abs, Buffer.alloc(MAX + 1, "ZQXJ"));
      expectRefusal(
        readInputFile(t.abs, t.given),
        "INPUT_FILE_TOO_LARGE",
        t.abs,
        t.given,
      );
      expect(h.bytesRead).toBe(MAX + 1);
    });

    it("cuts a file that grows during the read at 1048577 bytes", () => {
      const t = target("s3-grow");
      writeFileSync(t.abs, "ZQXJ\n");
      h.onRead = () => appendFileSync(t.abs, Buffer.alloc(300 * 1024, "ZQXJ"));
      expectRefusal(
        readInputFile(t.abs, t.given),
        "INPUT_FILE_TOO_LARGE",
        t.abs,
        t.given,
      );
      expect(h.bytesRead).toBe(MAX + 1);
    });

    it("returns what the one read saw when a file over the cap shrinks first", () => {
      const t = target("s3-shrink");
      writeFileSync(t.abs, Buffer.alloc(2 * MAX, "a"));
      h.onRead = () => {
        if (h.bytesRead === 0) truncateSync(t.abs, 10);
      };
      const result = readInputFile(t.abs, t.given);
      expect(result.ok).toBe(true);
      if (result.ok)
        expect(result.bytes.equals(Buffer.alloc(10, "a"))).toBe(true);
    });
  });

  describe("ADR-0026 step 4: the descriptor is closed whatever happens", () => {
    it("closes once after a good read, a too-large file, and a read error", () => {
      const ok = target("s4-ok");
      writeFileSync(ok.abs, "a,b\n");
      expect(readInputFile(ok.abs, ok.given).ok).toBe(true);
      const big = target("s4-big");
      writeFileSync(big.abs, Buffer.alloc(MAX + 1, "ZQXJ"));
      expect(readInputFile(big.abs, big.given).ok).toBe(false);
      expect(h.opens).toBe(2);
      expect(h.closes).toBe(2);

      const bad = target("s4-eio");
      writeFileSync(bad.abs, "ZQXJ");
      h.readThrows = Object.assign(
        new Error(`EIO: i/o error, read '${bad.abs}'`),
        {
          code: "EIO",
          path: bad.abs,
        },
      );
      const result = readInputFile(bad.abs, bad.given);
      expectRefusal(result, "INPUT_FILE_UNREADABLE", bad.abs, bad.given);
      if (!result.ok) expect(result.error.message).toContain("EIO");
      expect(h.opens).toBe(3);
      expect(h.closes).toBe(3);
    });

    it("keeps the bytes and never throws when the close fails after a good read", () => {
      const t = target("s4-close");
      const bytes = Buffer.from("symbol,qty\nAAA,1\n");
      writeFileSync(t.abs, bytes);
      h.closeThrows = Object.assign(new Error("EIO: close"), { code: "EIO" });
      const result = readInputFile(t.abs, t.given);
      expect(result.ok).toBe(true);
      if (result.ok) expect(result.bytes.equals(bytes)).toBe(true);
      const big = target("s4-close-big");
      writeFileSync(big.abs, Buffer.alloc(MAX + 1, "ZQXJ"));
      expectRefusal(
        readInputFile(big.abs, big.given),
        "INPUT_FILE_TOO_LARGE",
        big.abs,
        big.given,
      );
    });
  });

  describe("messages never hold the path or the bytes", () => {
    it("names only a well-formed Node error code, else UNKNOWN", () => {
      const t = target("m-odd");
      const faults: unknown[] = [
        Object.assign(new Error(`odd ${t.abs}`), { code: `E ${t.abs}` }),
        Object.assign(new Error("lower"), { code: "enoent" }),
        Object.assign(new Error("number"), { code: 2 }),
        null,
        `string ${t.abs}`,
      ];
      for (const fault of faults) {
        h.statFault = () => {
          throw fault;
        };
        const result = readInputFile(t.abs, t.given);
        expectRefusal(result, "INPUT_FILE_UNREADABLE", t.abs, t.given);
        if (!result.ok)
          expect(result.error.message).toBe(
            "input file cannot be read (UNKNOWN)",
          );
      }
    });

    it("reports a path past NAME_MAX as ENAMETOOLONG without echoing it", () => {
      const abs = join(dir, "ZQXJ".repeat(80));
      const given = "ZQXJ".repeat(80);
      const result = readInputFile(abs, given);
      expectRefusal(result, "INPUT_FILE_UNREADABLE", abs, given);
      if (!result.ok) expect(result.error.message).toContain("ENAMETOOLONG");
    });

    it("keeps LF and ESC out of the message and passes the given text through as file", () => {
      const abs = join(dir, "lf\nesc\x1b[31m");
      writeFileSync(abs, "x");
      const okResult = readInputFile(abs, "in/lf\nesc\x1b[31m");
      expect(okResult.ok).toBe(true);
      const given = "in/ZQXJ\n\x1b[2Jmissing";
      const result = readInputFile(`${abs}\x1b`, given);
      expectRefusal(result, "INPUT_FILE_UNREADABLE", `${abs}\x1b`, given);
      if (!result.ok)
        expect(result.error.message).toBe("input file cannot be read (ENOENT)");
    });

    it("refuses a NUL byte in the path as unreadable without echoing it", () => {
      const abs = join(dir, "ZQXJ\0nul");
      const given = "in/ZQXJ\0nul";
      expectRefusal(
        readInputFile(abs, given),
        "INPUT_FILE_UNREADABLE",
        abs,
        given,
      );
      expect(h.opens).toBe(0);
    });
  });
});
