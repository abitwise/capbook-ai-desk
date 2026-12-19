// CAP-168 QE: what the mutants of `appendEntry`, its cut and the lock's `create`
// left uncovered. node:fs is wrapped: a write to the ledger or the lock follows a
// script, and one later call on that file fails. Synthetic data only.
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { beforeEach, describe, expect, it, vi } from "vitest";

type RealFs = typeof import("node:fs");
type Call = "ftruncate" | "fsync" | "close" | "unlink";

const disk = vi.hoisted(() => ({
  /** The file under test by its last name; "" wraps nothing. */
  target: "",
  /** The most bytes one write takes. */
  chunk: Infinity,
  /** The bytes the disk has room for; the write after them throws ENOSPC. */
  room: Infinity,
  /** The call that throws EIO, once. */
  fails: "",
  /** Another process cuts the ledger to this size just before the ENOSPC. */
  shrinkTo: -1,
  /** The calls on the target after its open, in order. */
  calls: [] as string[],
  /** The descriptors of the target that are open. */
  open: new Set<number>(),
}));

vi.mock("node:fs", async (importOriginal) => {
  const real = await importOriginal<RealFs>();
  const fault = (code: string) => Object.assign(new Error(code), { code });
  const fails = (name: Call): void => {
    disk.calls.push(name);
    if (disk.fails !== name) return;
    disk.fails = "";
    throw fault("EIO");
  };
  const wrapped = {
    ...real,
    openSync: ((p: string, flags: unknown, ...rest: unknown[]) => {
      const fd = (real.openSync as (...a: unknown[]) => number)(
        ...[p, flags, ...rest],
      );
      const writes =
        flags === "wx" ||
        (typeof flags === "number" && (flags & real.constants.O_APPEND) !== 0);
      if (writes && path.basename(p) === disk.target) disk.open.add(fd);
      return fd;
    }) as RealFs["openSync"],
    writeSync: ((fd: number, bytes: Uint8Array, offset?: number | null) => {
      const from = offset ?? 0;
      if (!disk.open.has(fd)) return real.writeSync(fd, bytes, from);
      const size = Math.min(bytes.length - from, disk.chunk, disk.room);
      if (size === 0) {
        if (disk.shrinkTo >= 0) real.ftruncateSync(fd, disk.shrinkTo);
        throw fault("ENOSPC");
      }
      disk.room -= size;
      return real.writeSync(fd, bytes, from, size);
    }) as RealFs["writeSync"],
    ftruncateSync: ((fd: number, size?: number) => {
      if (disk.open.has(fd)) fails("ftruncate");
      real.ftruncateSync(fd, size);
    }) as RealFs["ftruncateSync"],
    fsyncSync: ((fd: number) => {
      if (disk.open.has(fd)) fails("fsync");
      real.fsyncSync(fd);
    }) as RealFs["fsyncSync"],
    // As on Linux, the descriptor is gone also when close reports a fault.
    closeSync: ((fd: number) => {
      real.closeSync(fd);
      if (disk.open.delete(fd)) fails("close");
    }) as RealFs["closeSync"],
    unlinkSync: ((p: string) => {
      if (path.basename(p) === disk.target) fails("unlink");
      real.unlinkSync(p);
    }) as RealFs["unlinkSync"],
  };
  return { ...wrapped, default: wrapped };
});

const { appendEntry, entryLine, makeEntry, readLedger } =
  await import("../../../src/core/book/ledger.js");
const { releaseLock, takeLock } =
  await import("../../../src/core/book/lock.js");
const { HOST, makeBook, NOW } = await import("../../helpers/book.js");

const CLEAR = {
  target: "",
  chunk: Infinity,
  room: Infinity,
  fails: "" as const,
  shrinkTo: -1,
};
beforeEach(() => {
  Object.assign(disk, CLEAR);
  disk.calls = [];
  disk.open.clear();
});

/** The code of the error `step` throws. */
function codeOf(step: () => unknown): unknown {
  try {
    step();
  } catch (err) {
    return (err as { code?: unknown }).code;
  }
  return "no error";
}

describe("appendEntry", () => {
  /** A book and its next entry, with characters of 2, 3 and 4 bytes in UTF-8. */
  function setup() {
    const root = makeBook();
    const entry = makeEntry(readLedger(root).at(-1), {
      approval: { instruction: "één € 😀" } as never,
      at: NOW,
      command: "test write",
      profile: "interactive",
      run: null,
      files: [],
    });
    const line = Buffer.from(entryLine(entry));
    expect(line.length).toBeGreaterThan(entryLine(entry).length);
    const file = path.join(root, ".capdesk/ledger.jsonl");
    disk.target = "ledger.jsonl";
    return { root, entry, line, file, old: readFileSync(file) };
  }

  it("writes the same line when every write takes 1 byte", () => {
    const { root, entry, line, file, old } = setup();
    disk.chunk = 1;
    appendEntry(root, entry);
    expect(readFileSync(file).equals(Buffer.concat([old, line]))).toBe(true);
    expect(readLedger(root).at(-1)).toEqual(entry);
  });

  it("cuts a line that lacks only its LF, then syncs the cut", () => {
    const { root, entry, line, file, old } = setup();
    disk.room = line.length - 1;
    expect(codeOf(() => appendEntry(root, entry))).toBe("ENOSPC");
    expect(readFileSync(file).equals(old)).toBe(true);
    expect(disk.calls).toEqual(["ftruncate", "fsync", "close"]);
  });

  it("throws the first error when the sync of the cut fails", () => {
    const { root, entry, file, old } = setup();
    Object.assign(disk, { room: 10, fails: "fsync" });
    expect(codeOf(() => appendEntry(root, entry))).toBe("ENOSPC");
    expect(readFileSync(file).equals(old)).toBe(true);
  });

  it("changes nothing more when the ledger got shorter meanwhile", () => {
    const { root, entry, file, old } = setup();
    Object.assign(disk, { room: 10, shrinkTo: old.length - 5 });
    expect(codeOf(() => appendEntry(root, entry))).toBe("ENOSPC");
    expect(readFileSync(file).equals(old.subarray(0, -5))).toBe(true);
    expect(disk.calls).toEqual(["close"]);
  });
});

describe("the lock file this call made", () => {
  const take = (root: string) => takeLock(root, HOST, process.pid);
  function setup() {
    const root = makeBook();
    disk.target = "lock";
    return { root, file: path.join(root, ".capdesk/lock") };
  }

  it("is removed when only its close fails, and the next take succeeds", () => {
    const { root, file } = setup();
    disk.fails = "close";
    expect(codeOf(() => take(root))).toBe("EIO");
    expect(existsSync(file)).toBe(false);
    const next = take(root);
    if (!next.ok) throw new Error("the lock was not taken");
    expect(next.warnings).toEqual([]);
    releaseLock(next.lock);
    expect(existsSync(file)).toBe(false);
  });

  it("is closed, then removed, when its write fails", () => {
    const { root, file } = setup();
    disk.room = 5;
    expect(codeOf(() => take(root))).toBe("ENOSPC");
    expect(disk.calls).toEqual(["close", "unlink"]);
    expect(disk.open.size).toBe(0);
    expect(existsSync(file)).toBe(false);
  });

  it.each<Call>(["close", "unlink"])(
    "gives the write's error when its %s fails too",
    (name) => {
      const { root } = setup();
      Object.assign(disk, { room: 5, fails: name });
      expect(codeOf(() => take(root))).toBe("ENOSPC");
      expect(disk.calls).toEqual(["close", "unlink"]);
    },
  );
});
