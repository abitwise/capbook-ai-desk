// CAP-064 QE (cap-064-qe): the lock read under swaps at the exact moments the
// lock code reads it (N1, ADR-0004 step 2, NFR-14). node:fs is wrapped, as in
// config-race.test.ts: a hook armed for the lock path swaps a prepared entry in
// (1) right after create()'s O_EXCL open fails, (2) right after the book read's
// lstat of the lock, or (3) right after the break guard is created. Every
// fixture is synthetic, built in a temp dir.
import { execFileSync, spawnSync } from "node:child_process";
import {
  closeSync,
  constants,
  existsSync,
  lstatSync,
  mkdirSync,
  openSync,
  readFileSync,
  readlinkSync,
  rmSync,
  symlinkSync,
  unlinkSync,
  writeFileSync,
} from "node:fs";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { releaseLock, takeLock } from "../../../src/core/book/lock.js";
import {
  applyChanges,
  type Build,
  type WriteContext,
} from "../../../src/core/book/writer.js";
import { HOST, makeBook, NOW, tempDir } from "../../helpers/book.js";

type RealFs = typeof import("node:fs");

interface Hooks {
  lock: string;
  guard: string;
  /** Runs once, right after create()'s O_EXCL open of the lock fails. */
  afterCreateFails?: () => void;
  /** Runs once, right after an lstat of the lock. */
  afterLstat?: () => void;
  /** Runs once, right after the break guard is created. */
  afterGuard?: () => void;
  lockOpenFlags: number[];
}

const h = vi.hoisted((): Hooks => ({ lock: "", guard: "", lockOpenFlags: [] }));

vi.mock("node:fs", async (importOriginal) => {
  const real = await importOriginal<RealFs>();
  const once = (key: "afterCreateFails" | "afterLstat" | "afterGuard") => {
    const fn = h[key];
    h[key] = undefined;
    fn?.();
  };
  return {
    ...real,
    lstatSync: (p: string, ...rest: unknown[]) => {
      const stats = (real.lstatSync as (...a: unknown[]) => unknown)(
        p,
        ...rest,
      );
      if (p === h.lock) once("afterLstat");
      return stats;
    },
    openSync: (p: string, flags: string | number, mode?: number) => {
      if (p === h.lock && typeof flags === "number") {
        h.lockOpenFlags.push(flags);
        // Without O_NONBLOCK a FIFO with no writer blocks this worker forever.
        if (
          (flags & real.constants.O_NONBLOCK) === 0 &&
          real.statSync(p, { throwIfNoEntry: false })?.isFIFO() === true
        ) {
          throw Object.assign(new Error("blocking open of a FIFO"), {
            code: "QE_BLOCKING_FIFO_OPEN",
          });
        }
      }
      if (p === h.lock && flags === "wx") {
        try {
          return real.openSync(p, flags, mode);
        } catch (err) {
          once("afterCreateFails");
          throw err;
        }
      }
      const fd = real.openSync(p, flags, mode);
      if (p === h.guard && flags === "wx") once("afterGuard");
      return fd;
    },
  };
});

const ctx: WriteContext = {
  command: "test qe64 race",
  profile: "interactive",
  run: null,
  now: NOW,
  pid: process.pid,
  host: HOST,
};
const writeA: Build = () =>
  new Map([["a.txt", new TextEncoder().encode("a\n")]]);

const LOCKED = {
  code: "BOOK_LOCKED",
  message: "the book is locked by another capdesk process",
  file: ".capdesk/lock",
  hint: "wait for it to finish, then run the command again",
};

function deadPid(): number {
  return spawnSync(process.execPath, ["-e", ""]).pid;
}
const staleText = (pid: number) => `{"host":"${HOST}","pid":${String(pid)}}\n`;

const held: number[] = [];

/** A book with the hooks pointed at its lock (armed only after makeBook). */
function book(): string {
  const root = makeBook();
  h.lock = path.join(root, ".capdesk/lock");
  h.guard = path.join(root, ".capdesk/lock.break");
  return root;
}

/** Replaces the lock with a link to `target`. */
const toLink = (lock: string, target: string) => () => {
  rmSync(lock, { recursive: true, force: true });
  symlinkSync(target, lock);
};

beforeEach(() => {
  h.lock = "";
  h.guard = "";
  h.afterCreateFails = undefined;
  h.afterLstat = undefined;
  h.afterGuard = undefined;
  h.lockOpenFlags = [];
});
afterEach(() => {
  for (const fd of held.splice(0)) closeSync(fd);
});

function expectHeld(result: {
  ok: boolean;
  errors?: unknown;
  warnings?: unknown;
}): void {
  expect(result.ok).toBe(false);
  expect(result.errors).toEqual([LOCKED]);
  expect(result.warnings).toEqual([]);
}

describe("CAP-064 QE: a link swapped in while the lock is read", () => {
  it("between create's EEXIST and the read: a link to a stale-looking outside file is held, link and file kept", () => {
    const root = book();
    writeFileSync(h.lock, staleText(deadPid()));
    const fake = path.join(tempDir(), "fake-lock");
    const text = staleText(deadPid());
    writeFileSync(fake, text);
    h.afterCreateFails = toLink(h.lock, fake);
    const result = applyChanges(root, ctx, writeA);
    expect(h.afterCreateFails).toBeUndefined();
    expectHeld(result);
    expect(readlinkSync(h.lock)).toBe(fake);
    expect(readFileSync(fake, "utf8")).toBe(text);
    expect(existsSync(h.guard)).toBe(false);
    expect(JSON.stringify(result)).not.toContain(fake);
  });

  it("between the lstat and the open: O_NOFOLLOW refuses the link (ELOOP), held, link kept", () => {
    const root = book();
    writeFileSync(h.lock, staleText(deadPid()));
    const fake = path.join(tempDir(), "fake-lock");
    writeFileSync(fake, staleText(deadPid()));
    h.afterLstat = toLink(h.lock, fake);
    const result = applyChanges(root, ctx, writeA);
    expect(h.afterLstat).toBeUndefined();
    expectHeld(result);
    expect(readlinkSync(h.lock)).toBe(fake);
    expect(existsSync(h.guard)).toBe(false);
    expect(existsSync(path.join(root, "a.txt"))).toBe(false);
    // The open that met the link carried O_NOFOLLOW and O_NONBLOCK.
    expect(h.lockOpenFlags.length).toBeGreaterThan(0);
    for (const flags of h.lockOpenFlags) {
      expect(flags & constants.O_NOFOLLOW).toBe(constants.O_NOFOLLOW);
      expect(flags & constants.O_NONBLOCK).toBe(constants.O_NONBLOCK);
    }
  });

  it("between the lstat and the open: a FIFO (held open, stale JSON queued) is refused by fstat, held, FIFO kept", () => {
    const root = book();
    writeFileSync(h.lock, staleText(deadPid()));
    const prepared = path.join(root, ".capdesk", "qe64-fifo");
    execFileSync("mkfifo", [prepared]);
    const fd = openSync(prepared, "r+");
    held.push(fd);
    writeFileSync(fd, staleText(deadPid()));
    h.afterLstat = () => {
      unlinkSync(h.lock);
      execFileSync("mv", [prepared, h.lock]);
    };
    const result = applyChanges(root, ctx, writeA);
    expectHeld(result);
    expect(lstatSync(h.lock).isFIFO()).toBe(true);
    expect(existsSync(h.guard)).toBe(false);
  });
});

describe("CAP-064 QE: a stale lock that changes between the judge and the break", () => {
  it("bytes change to another stale lock: LOCKED, the new bytes kept, the guard removed", () => {
    const root = book();
    writeFileSync(h.lock, staleText(deadPid()));
    const second = staleText(deadPid());
    h.afterGuard = () => {
      writeFileSync(h.lock, second);
    };
    const result = applyChanges(root, ctx, writeA);
    expect(h.afterGuard).toBeUndefined();
    expectHeld(result);
    expect(readFileSync(h.lock, "utf8")).toBe(second);
    expect(existsSync(h.guard)).toBe(false);
  });

  it("swapped for a link to an outside file with the SAME judged bytes: LOCKED, link and file kept (red on 46df4f9)", () => {
    const root = book();
    const text = staleText(deadPid());
    writeFileSync(h.lock, text);
    const fake = path.join(tempDir(), "same-bytes");
    writeFileSync(fake, text);
    h.afterGuard = toLink(h.lock, fake);
    const result = applyChanges(root, ctx, writeA);
    expectHeld(result);
    expect(lstatSync(h.lock).isSymbolicLink()).toBe(true);
    expect(readlinkSync(h.lock)).toBe(fake);
    expect(readFileSync(fake, "utf8")).toBe(text);
    expect(existsSync(h.guard)).toBe(false);
  });

  it("swapped for a directory: LOCKED, directory kept, guard removed", () => {
    const root = book();
    writeFileSync(h.lock, staleText(deadPid()));
    h.afterGuard = () => {
      unlinkSync(h.lock);
      mkdirSync(h.lock);
    };
    expectHeld(applyChanges(root, ctx, writeA));
    expect(lstatSync(h.lock).isDirectory()).toBe(true);
    expect(existsSync(h.guard)).toBe(false);
  });

  it("swapped for the same stale bytes padded past 4096: LOCKED, byte-identical", () => {
    const root = book();
    const text = staleText(deadPid());
    writeFileSync(h.lock, text);
    const padded = `${text.trimEnd()}${" ".repeat(4200)}\n`;
    h.afterGuard = () => {
      writeFileSync(h.lock, padded);
    };
    expectHeld(applyChanges(root, ctx, writeA));
    expect(readFileSync(h.lock, "utf8")).toBe(padded);
  });

  it("removed before the re-read: the lock is taken with no LOCK_BROKEN warning", () => {
    const root = book();
    writeFileSync(h.lock, staleText(deadPid()));
    h.afterGuard = () => {
      unlinkSync(h.lock);
    };
    const result = applyChanges(root, ctx, writeA);
    expect(result).toMatchObject({ ok: true, warnings: [] });
    expect(existsSync(h.lock)).toBe(false);
    expect(existsSync(h.guard)).toBe(false);
  });
});

describe("CAP-064 QE: releaseLock under a swap at the read", () => {
  it("our lock swapped for a link to a file with our bytes between the lstat and the open: kept", () => {
    const root = book();
    const t = takeLock(root, HOST, process.pid);
    if (!t.ok) throw new Error("takeLock refused");
    const copy = path.join(tempDir(), "copy");
    writeFileSync(copy, t.lock.content);
    h.afterLstat = toLink(h.lock, copy);
    releaseLock(t.lock);
    expect(h.afterLstat).toBeUndefined();
    expect(readlinkSync(h.lock)).toBe(copy);
    expect(readFileSync(copy, "utf8")).toBe(t.lock.content);
  });
});
