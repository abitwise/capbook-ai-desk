// CAP-008 T1 (ADR-0004 gf-arch24 item 2, gf-arch29): the book walk and the
// streamed hash in read.ts. node:fs is wrapped (the config-race.test.ts
// approach): every readdir, open and read is recorded, and a test can stub an
// lstat result or make one call throw. Fixtures are synthetic temp dirs.
import { execFileSync } from "node:child_process";
import {
  chmodSync,
  mkdirSync,
  symlinkSync,
  writeFileSync,
  type Stats,
} from "node:fs";
import { createServer, type Server } from "node:net";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

type RealFs = typeof import("node:fs");
type Op = "lstat" | "readdir" | "open" | "fstat" | "read";

const rec = vi.hoisted(() => ({
  opened: [] as string[],
  listed: [] as string[],
  readLengths: [] as number[],
  bytesRead: 0,
  /** Paths whose lstat reports a character device. */
  device: new Set<string>(),
  /** One call kind that throws `error` for paths starting with `under`. */
  fault: undefined as
    { op: Op; under: string; error: unknown; fds?: Set<number> } | undefined,
  fds: new Set<number>(),
}));

function hit(op: Op, p: unknown): boolean {
  const f = rec.fault;
  return f !== undefined && f.op === op && String(p).startsWith(f.under);
}

vi.mock("node:fs", async (importOriginal) => {
  const real = await importOriginal<RealFs>();
  const wrapped = {
    ...real,
    lstatSync: ((p: string) => {
      if (hit("lstat", p)) throw rec.fault?.error;
      const st = real.lstatSync(p);
      if (rec.device.has(String(p))) {
        return Object.assign(
          Object.create(Object.getPrototypeOf(st) as object) as Stats,
          st,
          {
            isFile: () => false,
            isDirectory: () => false,
            isSymbolicLink: () => false,
            isCharacterDevice: () => true,
          },
        );
      }
      return st;
    }) as RealFs["lstatSync"],
    readdirSync: ((p: string, opts?: unknown) => {
      rec.listed.push(String(p));
      if (hit("readdir", p)) throw rec.fault?.error;
      return real.readdirSync(p, opts as undefined);
    }) as RealFs["readdirSync"],
    openSync: ((p: string, flags: number, mode?: number) => {
      rec.opened.push(String(p));
      if (hit("open", p)) throw rec.fault?.error;
      const fd = real.openSync(p, flags, mode);
      if (rec.fault !== undefined && String(p).startsWith(rec.fault.under)) {
        rec.fds.add(fd);
      }
      return fd;
    }) as RealFs["openSync"],
    fstatSync: ((fd: number) => {
      if (rec.fault?.op === "fstat" && rec.fds.has(fd)) throw rec.fault.error;
      return real.fstatSync(fd);
    }) as RealFs["fstatSync"],
    readSync: ((
      fd: number,
      buf: Buffer,
      offset: number,
      length: number,
      position: null,
    ) => {
      if (rec.fault?.op === "read" && rec.fds.has(fd)) throw rec.fault.error;
      rec.readLengths.push(length);
      const n = real.readSync(fd, buf, offset, length, position);
      rec.bytesRead += n;
      return n;
    }) as RealFs["readSync"],
  };
  return { ...wrapped, default: wrapped };
});

const { hashBookFile, readBookFile, walkBook } =
  await import("../../../src/core/book/read.js");
const { sha256 } = await import("../../../src/core/model/hash.js");
const { tempDir } = await import("../../helpers/book.js");
const {
  createNonUtf8Names,
  entriesStartingWithF,
  FE,
  FF,
  walkWithFakeNames,
} = await import("../../helpers/non-utf8.js");

const LF = "\n";
const FORGED = `a${LF}capdesk: OK: forged`;
const LOCK = ".capdesk/lock";
const WALK = { skip: [".git", ".capdesk/scratch"], listOnly: [LOCK] };

const servers: Server[] = [];

beforeEach(() => {
  rec.opened = [];
  rec.listed = [];
  rec.readLengths = [];
  rec.bytesRead = 0;
  rec.device.clear();
  rec.fault = undefined;
  rec.fds.clear();
});

afterEach(async () => {
  for (const s of servers.splice(0))
    await new Promise<void>((resolve) => s.close(() => resolve()));
});

function write(root: string, rel: string, data: string | Uint8Array): void {
  mkdirSync(path.dirname(path.join(root, rel)), { recursive: true });
  writeFileSync(path.join(root, rel), data);
}

async function socketAt(file: string): Promise<void> {
  const server = createServer();
  servers.push(server);
  await new Promise<void>((resolve) => server.listen(file, resolve));
}

const kinds = (entries: { path: string; kind: string }[]) =>
  entries.map((e) => [e.path, e.kind]);

describe("hashBookFile streams a regular file (CAP-008 T1)", () => {
  it("equals sha256 of the bytes for 0 bytes, 3 bytes and 1 MiB, read in chunks of at most 65536", () => {
    const root = tempDir();
    const big = new Uint8Array(1048576).map((_, i) => i % 251);
    for (const [name, bytes] of [
      ["empty", new Uint8Array(0)],
      ["three", new TextEncoder().encode("abc")],
      ["big", big],
    ] as const) {
      write(root, name, bytes);
      rec.readLengths = [];
      expect(hashBookFile(root, name)).toEqual({
        ok: true,
        sha256: sha256(bytes),
      });
      expect(rec.readLengths.length).toBeGreaterThan(0);
      expect(Math.max(...rec.readLengths)).toBeLessThanOrEqual(65536);
    }
  });

  it("gives not-regular for a symlink, a dangling symlink, a FIFO, a socket and a device, and opens none of the link, FIFO or device", async () => {
    const root = tempDir();
    const outside = path.join(tempDir(), "outside.txt");
    writeFileSync(outside, "outside");
    symlinkSync(outside, path.join(root, "link"));
    symlinkSync(path.join(root, "nowhere"), path.join(root, "dangling"));
    execFileSync("mkfifo", [path.join(root, "fifo")]);
    await socketAt(path.join(root, "sock"));
    write(root, "dev", "x");
    rec.device.add(path.join(root, "dev"));
    for (const name of ["link", "dangling", "fifo", "sock", "dev"]) {
      expect(hashBookFile(root, name)).toEqual({
        ok: false,
        reason: "not-regular",
      });
    }
    expect(rec.opened).toEqual([]);
  });

  it("gives missing below a symlinked directory, below a regular file and under a letter-case variant", () => {
    const root = tempDir();
    write(root, "real/f.txt", "x");
    symlinkSync(path.join(root, "real"), path.join(root, "linked"));
    write(root, "file", "x");
    write(root, "Case/f.txt", "x");
    for (const rel of ["linked/f.txt", "file/f.txt", "case/f.txt"]) {
      expect(hashBookFile(root, rel)).toEqual({ ok: false, reason: "missing" });
    }
    expect(rec.opened).toEqual([]);
  });

  it("gives unreadable EACCES for a mode-000 file", () => {
    const root = tempDir();
    write(root, "locked.txt", "x");
    chmodSync(path.join(root, "locked.txt"), 0o000);
    expect(hashBookFile(root, "locked.txt")).toEqual({
      ok: false,
      reason: "unreadable",
      errno: "EACCES",
    });
  });

  it("maps an open ENXIO to not-regular, in hashBookFile and readBookFile", () => {
    const root = tempDir();
    write(root, "f.txt", "x");
    rec.fault = {
      op: "open",
      under: path.join(root, "f.txt"),
      error: Object.assign(new Error("nx"), { code: "ENXIO" }),
    };
    expect(hashBookFile(root, "f.txt")).toEqual({
      ok: false,
      reason: "not-regular",
    });
    expect(readBookFile(root, "f.txt")).toEqual({
      ok: false,
      reason: "not-regular",
    });
  });

  it("maps an open EOPNOTSUPP to not-regular", () => {
    const root = tempDir();
    write(root, "f.txt", "x");
    rec.fault = {
      op: "open",
      under: path.join(root, "f.txt"),
      error: Object.assign(new Error("op"), { code: "EOPNOTSUPP" }),
    };
    expect(hashBookFile(root, "f.txt")).toEqual({
      ok: false,
      reason: "not-regular",
    });
  });
});

describe("no thrown text escapes hashBookFile or walkBook (S1 trigger 4)", () => {
  const forged = () => Object.assign(new Error(FORGED), { code: "EACCES" });

  for (const op of ["lstat", "readdir", "open", "fstat", "read"] as const) {
    it(`returns a result, holding no thrown text, when ${op} throws`, () => {
      const root = tempDir();
      write(root, "d/f.txt", "x");
      rec.fault = { op, under: path.join(root, "d"), error: forged() };
      const hashed = hashBookFile(root, "d/f.txt");
      const walked = walkBook(root, WALK);
      expect(hashed.ok).toBe(false);
      expect(JSON.stringify(hashed)).not.toContain("forged");
      expect(JSON.stringify(walked)).not.toContain("forged");
    });
  }

  it("gives errno UNKNOWN for a code that is not an ASCII errno", () => {
    const root = tempDir();
    write(root, "f.txt", "x");
    rec.fault = {
      op: "open",
      under: path.join(root, "f.txt"),
      error: Object.assign(new Error(FORGED), { code: `E${LF}X` }),
    };
    expect(hashBookFile(root, "f.txt")).toEqual({
      ok: false,
      reason: "unreadable",
      errno: "UNKNOWN",
    });
  });

  it("returns a result when a thrown value is not an Error", () => {
    const root = tempDir();
    write(root, "d/f.txt", "x");
    rec.fault = { op: "readdir", under: path.join(root, "d"), error: FORGED };
    expect(JSON.stringify(walkBook(root, WALK))).not.toContain("forged");
    expect(hashBookFile(root, "d/f.txt")).toEqual({
      ok: false,
      reason: "unreadable",
      errno: "UNKNOWN",
    });
  });
});

describe("walkBook (CAP-008 T1)", () => {
  it("yields .capdesk/lock with its lstat kind and never lists, opens or follows it", async () => {
    const outside = path.join(tempDir(), "outside.txt");
    writeFileSync(outside, "marker");
    const cases: [string, (p: string) => void | Promise<void>][] = [
      [
        "dir",
        (p) => {
          mkdirSync(p);
          writeFileSync(path.join(p, "x"), "x");
        },
      ],
      ["symlink", (p) => symlinkSync(outside, p)],
      ["other", (p) => execFileSync("mkfifo", [p])],
      ["symlink", (p) => symlinkSync(path.join(path.dirname(p), "none"), p)],
      ["file", (p) => writeFileSync(p, "{}")],
    ];
    for (const [kind, make] of cases) {
      const root = tempDir();
      mkdirSync(path.join(root, ".capdesk"));
      const lock = path.join(root, LOCK);
      await make(lock);
      rec.listed = [];
      rec.opened = [];
      const entries = walkBook(root, WALK);
      expect(entries.filter((e) => e.path.startsWith(LOCK))).toEqual([
        { path: LOCK, raw: Buffer.from(LOCK), utf8: true, kind },
      ]);
      expect(rec.listed.filter((p) => p.startsWith(lock))).toEqual([]);
      expect(rec.opened).toEqual([]);
    }
  });

  it("skips scratch and the root .git, yields a nested .git in any case without descending it, and never descends a link", () => {
    const root = tempDir();
    write(root, ".git/HEAD", "x");
    write(root, ".capdesk/scratch/f", "x");
    write(root, "sub/.git/x", "x");
    write(root, "sub2/.GIT/x", "x");
    write(root, "real/f.txt", "x");
    symlinkSync(path.join(root, "real"), path.join(root, "link"));
    expect(kinds(walkBook(root, WALK))).toEqual([
      [".capdesk", "dir"],
      ["link", "symlink"],
      ["real", "dir"],
      ["real/f.txt", "file"],
      ["sub", "dir"],
      ["sub/.git", "dir"],
      ["sub2", "dir"],
      ["sub2/.GIT", "dir"],
    ]);
    expect(rec.opened).toEqual([]);
  });

  it("yields a root .GIT and does not descend it", () => {
    const root = tempDir();
    write(root, ".GIT/x", "x");
    expect(kinds(walkBook(root, WALK))).toEqual([[".GIT", "dir"]]);
  });

  it(
    "yields names that are not UTF-8 with utf8 false and U+FFFD, ordered by raw bytes",
    () => {
      const root = tempDir();
      const outcome = createNonUtf8Names(root);
      // CAP-099: on every leg, the same claim through the fake-names seam: dist walkBook
      // in a child where a fresh directory lists 66 FF then 66 FE, with no such file.
      const fffd = `f${String.fromCodePoint(0xfffd)}`;
      const seam = walkWithFakeNames(tempDir(), WALK, [FF, FE]);
      expect(seam).toEqual([
        {
          path: fffd,
          raw: Buffer.from([0x66, 0xfe]),
          utf8: false,
          kind: "file",
        },
        {
          path: fffd,
          raw: Buffer.from([0x66, 0xff]),
          utf8: false,
          kind: "file",
        },
      ]);
      if (outcome === "refused") {
        expect(entriesStartingWithF(root)).toEqual([]);
        return;
      }
      const shown = `f${String.fromCodePoint(0xfffd)}`;
      expect(walkBook(root, WALK)).toEqual([
        {
          path: shown,
          raw: Buffer.from([0x66, 0xfe]),
          utf8: false,
          kind: "file",
        },
        {
          path: shown,
          raw: Buffer.from([0x66, 0xff]),
          utf8: false,
          kind: "file",
        },
      ]);
    },
  );

  it("yields a directory it cannot list with its errno and nothing below it", () => {
    const root = tempDir();
    write(root, "locked/f.txt", "x");
    chmodSync(path.join(root, "locked"), 0o000);
    try {
      expect(walkBook(root, WALK)).toEqual([
        {
          path: "locked",
          raw: Buffer.from("locked"),
          utf8: true,
          kind: "dir",
          errno: "EACCES",
        },
      ]);
    } finally {
      chmodSync(path.join(root, "locked"), 0o700);
    }
  });

  it("keeps a leading byte-order mark in a name", () => {
    const root = tempDir();
    const name = `${String.fromCodePoint(0xfeff)}x`;
    write(root, name, "x");
    expect(kinds(walkBook(root, WALK))).toEqual([[name, "file"]]);
  });
});
