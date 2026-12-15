// CAP-090 QE (cap090-qe): the release's no-listing read (ADR-0004 step 6,
// gf-arch55) under a swap at the exact moment it reads. node:fs is wrapped, as in
// cap064-lock-race-qe.test.ts: a hook armed for the lock path runs once, right
// after an lstat of the lock. With the root at 0300 the book read cannot list the
// root, so that lstat is the fallback's own. The swap lands between the
// fallback's lstat and its open, so only the O_NOFOLLOW open stands between the
// release and the link (NFR-14). The suite refuses to run as root
// (test/helpers/no-root.ts), so the chmod cases always run.
import {
  chmodSync,
  constants,
  existsSync,
  lstatSync,
  readFileSync,
  readlinkSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { releaseLock, takeLock } from "../../../src/core/book/lock.js";
import { HOST, makeBook, tempDir } from "../../helpers/book.js";

type RealFs = typeof import("node:fs");

interface Hooks {
  lock: string;
  /** Runs once, right after an lstat of the lock. */
  afterLstat?: () => void;
  lstats: number;
  lockOpenFlags: number[];
}

const h = vi.hoisted((): Hooks => ({ lock: "", lstats: 0, lockOpenFlags: [] }));

vi.mock("node:fs", async (importOriginal) => {
  const real = await importOriginal<RealFs>();
  return {
    ...real,
    lstatSync: (p: string, ...rest: unknown[]) => {
      const stats = (real.lstatSync as (...a: unknown[]) => unknown)(
        p,
        ...rest,
      );
      if (p === h.lock) {
        h.lstats += 1;
        const fn = h.afterLstat;
        h.afterLstat = undefined;
        fn?.();
      }
      return stats;
    },
    openSync: (p: string, flags: string | number, mode?: number) => {
      if (p === h.lock && typeof flags === "number")
        h.lockOpenFlags.push(flags);
      return real.openSync(p, flags, mode);
    },
  };
});

const chmodded: [string, number][] = [];

beforeEach(() => {
  h.lock = "";
  h.afterLstat = undefined;
  h.lstats = 0;
  h.lockOpenFlags = [];
});
// Registered after the helpers' afterEach, so it runs first and the temp books
// can be removed.
afterEach(() => {
  restoreModes();
});

function chmodTo(p: string, mode: number): void {
  chmodded.push([p, lstatSync(p).mode & 0o7777]);
  chmodSync(p, mode);
}

function restoreModes(): void {
  for (const [p, mode] of chmodded.splice(0).reverse()) chmodSync(p, mode);
}

function ourLock(root: string) {
  const t = takeLock(root, HOST, process.pid);
  if (!t.ok) throw new Error("takeLock refused");
  return t.lock;
}

describe("CAP-090 QE race: the release's no-listing read at root 0300", () => {
  it("our own lock: read once by lstat, opened with O_NOFOLLOW|O_NONBLOCK, and removed", () => {
    const root = makeBook();
    const lock = ourLock(root);
    h.lock = path.join(root, ".capdesk/lock");
    chmodTo(root, 0o300);
    releaseLock(lock);
    restoreModes();
    expect(existsSync(h.lock)).toBe(false);
    expect(h.lstats).toBe(1);
    expect(h.lockOpenFlags).toHaveLength(1);
    const flags = h.lockOpenFlags[0] as number;
    const { O_NOFOLLOW, O_NONBLOCK, O_WRONLY, O_RDWR } = constants;
    expect(flags & O_NOFOLLOW).toBe(O_NOFOLLOW);
    expect(flags & O_NONBLOCK).toBe(O_NONBLOCK);
    expect(flags & (O_WRONLY | O_RDWR)).toBe(0);
  });

  it("our lock swapped for a link to an outside file holding our exact bytes, between the lstat and the open: kept, target unchanged", () => {
    const root = makeBook();
    const lock = ourLock(root);
    const outside = path.join(tempDir(), "copy-of-our-lock");
    h.lock = path.join(root, ".capdesk/lock");
    h.afterLstat = () => {
      writeFileSync(outside, lock.content);
      rmSync(h.lock, { force: true });
      symlinkSync(outside, h.lock);
    };
    chmodTo(root, 0o300);
    releaseLock(lock);
    restoreModes();
    expect(h.afterLstat).toBeUndefined();
    expect(lstatSync(h.lock).isSymbolicLink()).toBe(true);
    expect(readlinkSync(h.lock)).toBe(outside);
    expect(readFileSync(outside, "utf8")).toBe(lock.content);
  });
});
