// CAP-067 delta QE (subtask cap-067-qe2): edge cases for criterion 6 that the
// engineer's cap067-version-cap.test.ts leaves to review (ADR-0006 gf-arch41, "A
// stored version, the cap and one listing").
// - <C> counts every listed name with the id16, of any lstat kind (directories,
//   symlinks, FIFOs, intact copies), and no name outside the candidate pattern;
// - the boundary where the 200th problem is the last candidate (no count problem);
// - intact copies do not count toward the cap and cost one bounded read each; an
//   intact candidate after the 200th problem is not opened and adds the count;
// - a candidate gone at the open (a real unlink, not an injected errno);
// - readListedFile: malformed names, non-regular files, the fd closed on every
//   path, the bound; the race-only messages (ENXIO for a socket swapped in);
// - exactly one listing of <kind>/ per readVersion, for both kinds.
// Fixtures are written at test time into books made by init and removed after each
// test by the book helper. Listings and opens are counted, never timed.
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import {
  mkdirSync,
  renameSync,
  rmSync,
  symlinkSync,
  truncateSync,
  unlinkSync,
  writeFileSync,
} from "node:fs";
import { createServer, type Server } from "node:net";
import { basename, dirname, join } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const probe = vi.hoisted(() => ({
  listed: [] as string[],
  opened: [] as string[],
  fds: [] as number[],
  closed: [] as number[],
  readBytes: 0,
  /** Runs before the real open of this path (a race simulated at the open). */
  beforeOpen: new Map<string, () => void>(),
  failRead: false,
  failFstat: false,
  reset() {
    this.listed = [];
    this.opened = [];
    this.fds = [];
    this.closed = [];
    this.readBytes = 0;
  },
}));

vi.mock("node:fs", async (importOriginal) => {
  const real = await importOriginal<typeof import("node:fs")>();
  const wrapped = {
    ...real,
    readdirSync: ((...args: Parameters<typeof real.readdirSync>) => {
      probe.listed.push(String(args[0]));
      return real.readdirSync(...args);
    }) as typeof real.readdirSync,
    openSync: ((...args: Parameters<typeof real.openSync>) => {
      const p = String(args[0]);
      probe.opened.push(p);
      probe.beforeOpen.get(p)?.();
      const fd = real.openSync(...args);
      probe.fds.push(fd);
      return fd;
    }) as typeof real.openSync,
    closeSync: ((fd: number) => {
      probe.closed.push(fd);
      real.closeSync(fd);
    }) as typeof real.closeSync,
    fstatSync: ((...args: Parameters<typeof real.fstatSync>) => {
      if (probe.failFstat) {
        throw Object.assign(new Error("injected"), { code: "EIO" });
      }
      return real.fstatSync(...args);
    }) as typeof real.fstatSync,
    readSync: ((...args: unknown[]) => {
      if (probe.failRead) {
        throw Object.assign(new Error("injected"), { code: "EIO" });
      }
      const n = (real.readSync as (...a: unknown[]) => number)(...args);
      probe.readBytes += n;
      return n;
    }) as typeof real.readSync,
  };
  return { ...wrapped, default: wrapped };
});

const { readVersion } = await import("../../../src/core/book/versions.js");
const { readListedFile, VERSION_FILE_MAX_BYTES } =
  await import("../../../src/core/book/read.js");
const { makeBook } = await import("../../helpers/book.js");
const { writeState } = await import("../../helpers/versions.js");

const HINT =
  "restore the file from git; positions/*, policy/* and state.yaml cannot be adopted";
const MISMATCH = "the stored version does not match the id in its name";
const NOT_REGULAR = "the stored version is not a regular file";
const H16 = "abcdef0123456789";
const H = `sha256:${H16}${"0".repeat(48)}`;
const sha256 = (b: string | Uint8Array) =>
  createHash("sha256").update(b).digest("hex");
const name = (i: number, h16 = H16) =>
  `${String(i).padStart(5, "0")}-${h16}.yaml`;
const countMessage = (c: number) =>
  `the directory holds ${c} stored versions named with this id; reading stopped after the first 200 faults`;
const countProblem = (kind: string, c: number) => ({
  code: "FILE_MODIFIED",
  message: countMessage(c),
  file: kind,
  hint: HINT,
});
const INTACT = "qe67b intact stored version bytes\n";
const INTACT_ID = `sha256:${sha256(INTACT)}`;
const I16 = INTACT_ID.slice(7, 23);

type Kind = "positions" | "policy";

/** A book made by init whose `kind` head is `id`, with `<kind>/` created empty. */
function book(kind: Kind, id = H): { root: string; dir: string } {
  const root = makeBook();
  writeState(root, {
    policy: kind === "policy" ? id : null,
    positions: kind === "positions" ? id : null,
  });
  const dir = join(root, kind);
  mkdirSync(dir, { recursive: true });
  return { root, dir };
}

/** Writes the one-byte bad candidates `from` to `to` (inclusive). */
function bad(dir: string, from: number, to: number, h16 = H16): void {
  for (let i = from; i <= to; i++) writeFileSync(join(dir, name(i, h16)), "x");
}

function counts(root: string, kind: Kind) {
  const dir = join(root, kind);
  return {
    listings: probe.listed.filter((p) => p === dir).length,
    opens: probe.opened.filter(
      (p) =>
        dirname(p) === dir &&
        /^[0-9]{4,}-[0-9a-f]{16}\.yaml$/.test(basename(p)),
    ).length,
  };
}

function read(root: string, kind: Kind, id = H) {
  probe.reset();
  return readVersion(root, kind, id, kind);
}

const servers: Server[] = [];

/** A listening unix socket at `path` (a socket file a test can move into place). */
async function socketAt(path: string): Promise<void> {
  const server = createServer();
  servers.push(server);
  await new Promise<void>((resolve) => server.listen(path, resolve));
}

beforeEach(() => {
  probe.reset();
  probe.beforeOpen.clear();
  probe.failRead = false;
  probe.failFstat = false;
});

afterEach(async () => {
  probe.beforeOpen.clear();
  probe.failRead = false;
  probe.failFstat = false;
  for (const s of servers.splice(0)) {
    await new Promise<void>((resolve) => s.close(() => resolve()));
  }
});

describe("<C>: every listed name with the id16, of any lstat kind (gf-arch41)", () => {
  it("counts directories, symlinks, FIFOs and intact copies after the cap; none is opened", () => {
    const { root, dir } = book("positions", INTACT_ID);
    bad(dir, 1, 200, I16);
    mkdirSync(join(dir, name(201, I16)));
    symlinkSync(name(1, I16), join(dir, name(202, I16)));
    execFileSync("mkfifo", [join(dir, name(203, I16))]);
    writeFileSync(join(dir, name(204, I16)), INTACT);
    writeFileSync(join(dir, name(205, I16)), INTACT);
    // Not counted: other id16, outside the pattern, or a 3-digit number.
    bad(dir, 206, 210);
    writeFileSync(join(dir, `00211-${I16}.yml`), "x");
    writeFileSync(join(dir, `001-${I16}.yaml`), "x");
    writeFileSync(join(dir, `00212-${I16.toUpperCase()}.yaml`), "x");
    writeFileSync(join(dir, `00213-${I16}.yaml~`), "x");
    const result = read(root, "positions", INTACT_ID);
    expect(counts(root, "positions")).toEqual({ listings: 1, opens: 200 });
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.errors).toHaveLength(201);
    expect(result.errors[199]?.file).toBe(`positions/${name(200, I16)}`);
    expect(result.errors[200]).toStrictEqual(countProblem("positions", 205));
  }, 60_000);

  it("non-file kinds before the cap give the listing's message, count toward it and are never opened", () => {
    const { root, dir } = book("positions");
    for (let i = 1; i <= 100; i++) mkdirSync(join(dir, name(i)));
    for (let i = 101; i <= 199; i++) {
      symlinkSync("/nonexistent-qe67b", join(dir, name(i)));
    }
    bad(dir, 200, 201);
    const result = read(root, "positions");
    expect(counts(root, "positions")).toEqual({ listings: 1, opens: 1 });
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.errors).toHaveLength(201);
    expect(
      result.errors.slice(0, 199).every((e) => e.message === NOT_REGULAR),
    ).toBe(true);
    expect(result.errors[199]).toMatchObject({
      file: `positions/${name(200)}`,
      message: MISMATCH,
    });
    expect(result.errors[200]).toStrictEqual(countProblem("positions", 201));
  }, 60_000);

  it("the 200th problem from the last candidate, a directory: 200 problems, no count problem", () => {
    const { root, dir } = book("positions");
    bad(dir, 1, 199);
    mkdirSync(join(dir, name(200)));
    const result = read(root, "positions");
    expect(counts(root, "positions")).toEqual({ listings: 1, opens: 199 });
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.errors).toHaveLength(200);
    expect(result.errors[199]).toStrictEqual({
      code: "FILE_MODIFIED",
      message: NOT_REGULAR,
      file: `positions/${name(200)}`,
      hint: HINT,
    });
  }, 60_000);

  it("the 200th problem from the last candidate, with other-id names after it: no count problem", () => {
    const { root, dir } = book("positions");
    bad(dir, 1, 200);
    bad(dir, 201, 260, "0123456789abcdef");
    const result = read(root, "positions");
    expect(counts(root, "positions")).toEqual({ listings: 1, opens: 200 });
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.errors).toHaveLength(200);
    expect(result.errors.some((e) => e.file === "positions")).toBe(false);
  }, 60_000);
});

describe("intact copies (gf-arch41: not counted toward the cap, one bounded read each)", () => {
  it("an intact candidate after the 200th problem is not opened and adds the count problem", () => {
    const { root, dir } = book("positions", INTACT_ID);
    bad(dir, 1, 200, I16);
    writeFileSync(join(dir, name(201, I16)), INTACT);
    const result = read(root, "positions", INTACT_ID);
    expect(counts(root, "positions")).toEqual({ listings: 1, opens: 200 });
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.errors).toHaveLength(201);
    expect(result.errors[200]).toStrictEqual(countProblem("positions", 201));
  }, 60_000);

  it("intact copies before the bad ones do not count toward the cap", () => {
    const { root, dir } = book("positions", INTACT_ID);
    writeFileSync(join(dir, name(1, I16)), INTACT);
    writeFileSync(join(dir, name(2, I16)), INTACT);
    bad(dir, 3, 202, I16);
    const result = read(root, "positions", INTACT_ID);
    expect(counts(root, "positions")).toEqual({ listings: 1, opens: 202 });
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.errors).toHaveLength(200);
    expect(result.errors[0]?.file).toBe(`positions/${name(3, I16)}`);
    expect(result.errors[199]?.file).toBe(`positions/${name(202, I16)}`);
  }, 60_000);

  it("300 intact copies and no bad one: ok, each opened once and read within the bound", () => {
    const { root, dir } = book("positions", INTACT_ID);
    for (let i = 1; i <= 300; i++)
      writeFileSync(join(dir, name(i, I16)), INTACT);
    const result = read(root, "positions", INTACT_ID);
    expect(counts(root, "positions")).toEqual({ listings: 1, opens: 300 });
    expect(probe.readBytes).toBe(300 * Buffer.byteLength(INTACT));
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.file).toBe(`positions/${name(1, I16)}`);
    expect(new TextDecoder().decode(result.bytes)).toBe(INTACT);
  }, 60_000);
});

describe("a candidate gone at the open (gf-arch41: no problem, does not count)", () => {
  it("a real unlink at the open, among the first 200: no problem, the cap moves on by one", () => {
    const { root, dir } = book("positions");
    bad(dir, 1, 201);
    const gone = join(dir, name(7));
    probe.beforeOpen.set(gone, () => unlinkSync(gone));
    const result = read(root, "positions");
    expect(counts(root, "positions")).toEqual({ listings: 1, opens: 201 });
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.errors).toHaveLength(200);
    expect(result.errors.map((e) => e.file)).not.toContain(
      `positions/${name(7)}`,
    );
    expect(result.errors.some((e) => e.file === "positions")).toBe(false);
  }, 60_000);

  it("200 listed, one gone at the open: 199 problems and no count problem", () => {
    const { root, dir } = book("positions");
    bad(dir, 1, 200);
    const gone = join(dir, name(200));
    probe.beforeOpen.set(gone, () => unlinkSync(gone));
    const result = read(root, "positions");
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.errors).toHaveLength(199);
  }, 60_000);

  it("the only candidate gone at the open: FILE_MISSING, as with no candidate", () => {
    const { root, dir } = book("positions");
    bad(dir, 1, 1);
    const gone = join(dir, name(1));
    probe.beforeOpen.set(gone, () => unlinkSync(gone));
    const result = read(root, "positions");
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.errors).toHaveLength(1);
    expect(result.errors[0]?.code).toBe("FILE_MISSING");
  });
});

describe("readListedFile (the read seam)", () => {
  it("refuses a name that is not exactly one component, with readBookFile's message, before any open", () => {
    const { root } = book("positions");
    probe.reset();
    for (const bad of ["a/b", "..", ".", "", "a\0b", "/abs", "a/", "../x"]) {
      expect(() => readListedFile(root, "positions", bad)).toThrow(
        new TypeError("book read: malformed book-relative path"),
      );
    }
    expect(() => readListedFile(root, "../positions", "x")).toThrow(TypeError);
    expect(() => readListedFile(root, "", "x")).toThrow(TypeError);
    expect(probe.opened).toEqual([]);
  });

  it("a regular file reads ok with its sha256; a missing name is missing", () => {
    const { root, dir } = book("positions");
    writeFileSync(join(dir, "f.yaml"), INTACT);
    const ok = readListedFile(root, "positions", "f.yaml");
    expect(ok).toEqual({
      ok: true,
      bytes: new Uint8Array(Buffer.from(INTACT)),
      sha256: INTACT_ID,
    });
    expect(readListedFile(root, "positions", "none.yaml")).toEqual({
      ok: false,
      reason: "missing",
    });
  });

  it("refuses a symlink (to a file, to a dir, dangling), a FIFO, a directory and a socket; every fd is closed", async () => {
    const { root, dir } = book("positions");
    writeFileSync(join(dir, "target.yaml"), INTACT);
    symlinkSync("target.yaml", join(dir, "link-file"));
    symlinkSync(".", join(dir, "link-dir"));
    symlinkSync("nowhere", join(dir, "link-dangling"));
    execFileSync("mkfifo", [join(dir, "fifo")]);
    mkdirSync(join(dir, "subdir"));
    await socketAt(join(dir, "sock"));
    probe.reset();
    for (const n of [
      "link-file",
      "link-dir",
      "link-dangling",
      "fifo",
      "subdir",
    ]) {
      expect(readListedFile(root, "positions", n), n).toEqual({
        ok: false,
        reason: "not-regular",
      });
    }
    expect(readListedFile(root, "positions", "sock")).toEqual({
      ok: false,
      reason: "unreadable",
      errno: "ENXIO",
    });
    expect(probe.opened).toHaveLength(6);
    expect(probe.fds).toHaveLength(2); // the FIFO and the directory open; the rest fail
    expect([...probe.closed].sort()).toEqual([...probe.fds].sort());
  });

  it("closes the fd when fstat or a read throws, and maps the errno", () => {
    const { root, dir } = book("positions");
    writeFileSync(join(dir, "f.yaml"), INTACT);
    probe.reset();
    probe.failRead = true;
    expect(readListedFile(root, "positions", "f.yaml")).toEqual({
      ok: false,
      reason: "unreadable",
      errno: "EIO",
    });
    probe.failRead = false;
    probe.failFstat = true;
    expect(readListedFile(root, "positions", "f.yaml")).toEqual({
      ok: false,
      reason: "unreadable",
      errno: "EIO",
    });
    probe.failFstat = false;
    expect(probe.fds).toHaveLength(2);
    expect(probe.closed).toEqual(probe.fds);
  });

  it("holds the bound: maxBytes is ok, maxBytes + 1 is too-large, and at most maxBytes + 1 bytes are read", () => {
    const { root, dir } = book("positions");
    writeFileSync(join(dir, "ten"), "0123456789");
    writeFileSync(join(dir, "eleven"), "0123456789a");
    writeFileSync(join(dir, "big"), "");
    truncateSync(join(dir, "big"), 1048576);
    expect(readListedFile(root, "positions", "ten", 10).ok).toBe(true);
    expect(readListedFile(root, "positions", "eleven", 10)).toEqual({
      ok: false,
      reason: "too-large",
    });
    probe.reset();
    expect(readListedFile(root, "positions", "big", 10)).toEqual({
      ok: false,
      reason: "too-large",
    });
    expect(probe.readBytes).toBe(11);
    expect(probe.closed).toEqual(probe.fds);
  });

  it("the default bound is VERSION_FILE_MAX_BYTES: one byte over is too-large, read to the bound plus 1 only", () => {
    const { root, dir } = book("positions");
    const big = join(dir, "over");
    writeFileSync(big, "");
    truncateSync(big, VERSION_FILE_MAX_BYTES + 4096);
    probe.reset();
    expect(readListedFile(root, "positions", "over")).toEqual({
      ok: false,
      reason: "too-large",
    });
    expect(probe.readBytes).toBe(VERSION_FILE_MAX_BYTES + 1);
    rmSync(big);
  }, 60_000);
});

describe("the race at the open (engineer note 42816a17, race-only messages)", () => {
  it("a socket swapped in for a listed file: cannot be read (ENXIO), no path in the message", async () => {
    const { root, dir } = book("positions");
    bad(dir, 1, 2);
    const target = join(dir, name(1));
    const sock = join(root, "qe67b.sock");
    await socketAt(sock);
    probe.beforeOpen.set(target, () => renameSync(sock, target));
    const result = read(root, "positions");
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.errors).toEqual([
      {
        code: "FILE_MODIFIED",
        message: "the stored version cannot be read (ENXIO)",
        file: `positions/${name(1)}`,
        hint: HINT,
      },
      {
        code: "FILE_MODIFIED",
        message: MISMATCH,
        file: `positions/${name(2)}`,
        hint: HINT,
      },
    ]);
    expect(probe.closed).toEqual(probe.fds);
  });

  it("a symlink, a directory or a FIFO swapped in: not a regular file", () => {
    const { root, dir } = book("positions");
    bad(dir, 1, 3);
    const [a, b, c] = [1, 2, 3].map((i) => join(dir, name(i))) as [
      string,
      string,
      string,
    ];
    probe.beforeOpen.set(a, () => {
      unlinkSync(a);
      symlinkSync(name(3), a);
    });
    probe.beforeOpen.set(b, () => {
      unlinkSync(b);
      mkdirSync(b);
    });
    probe.beforeOpen.set(c, () => {
      unlinkSync(c);
      execFileSync("mkfifo", [c]);
    });
    const result = read(root, "positions");
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.errors.map((e) => [e.file, e.message])).toEqual([
      [`positions/${name(1)}`, NOT_REGULAR],
      [`positions/${name(2)}`, NOT_REGULAR],
      [`positions/${name(3)}`, NOT_REGULAR],
    ]);
    expect(probe.closed).toEqual(probe.fds);
  });
});

describe("one listing of <kind>/ per readVersion, every outcome", () => {
  for (const kind of ["positions", "policy"] as const) {
    it(`${kind}: the root and <kind>/ are listed once each, and nothing else is listed`, () => {
      // ok (an intact head), FILE_MISSING (no candidate), the cap (250 bad).
      const intact = book(kind, INTACT_ID);
      writeFileSync(join(intact.dir, name(1, I16)), INTACT);
      bad(intact.dir, 2, 5, "0123456789abcdef");
      const empty = book(kind);
      const capped = book(kind);
      bad(capped.dir, 1, 250);
      for (const [root, id, ok] of [
        [intact.root, INTACT_ID, true],
        [empty.root, H, false],
        [capped.root, H, false],
      ] as const) {
        const result = read(root, kind, id);
        expect(result.ok).toBe(ok);
        expect(probe.listed).toEqual([root, join(root, kind)]);
      }
    }, 60_000);
  }

  it("a missing <kind>/ lists only the root, and gives FILE_MISSING", () => {
    const { root, dir } = book("policy");
    rmSync(dir, { recursive: true });
    const result = read(root, "policy");
    expect(probe.listed).toEqual([root]);
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.errors[0]?.code).toBe("FILE_MISSING");
  });
});
