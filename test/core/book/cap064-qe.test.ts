// CAP-064 QE (cap-064-qe): edge cases for the writer's book check (T1) and the
// lock read that never follows a link (T2), beyond the engineer's rows. Every
// fixture is synthetic and built in a temp dir. Rows that could block a thread
// on code that follows a link (a FIFO lock) run in a child process on dist/
// with a 5 s SIGKILL timer, as lock-nofollow.test.ts does.
import { execFileSync, spawn, spawnSync } from "node:child_process";
import {
  accessSync,
  chmodSync,
  closeSync,
  constants,
  cpSync,
  existsSync,
  lstatSync,
  mkdirSync,
  openSync,
  readFileSync,
  readdirSync,
  readlinkSync,
  readSync,
  renameSync,
  rmSync,
  symlinkSync,
  unlinkSync,
  writeFileSync,
} from "node:fs";
import { createServer } from "node:net";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { afterEach, describe, expect, it } from "vitest";
import { bareSha256 } from "../../../src/core/book/ledger.js";
import { releaseLock, takeLock } from "../../../src/core/book/lock.js";
import { notABook } from "../../../src/core/book/open.js";
import {
  applyChanges,
  applyChangesOrUnchanged,
  NO_CHANGE,
  type Build,
  type WriteContext,
} from "../../../src/core/book/writer.js";
import { canonicalJson } from "../../../src/core/model/canonical.js";
import { storeScopedVersion } from "../../../src/core/positions/store.js";
import type { ScopedChange } from "../../../src/core/positions/version.js";
import {
  HOST,
  ledger,
  makeBook,
  NOW,
  snapshot,
  tempDir,
} from "../../helpers/book.js";
import { importOrigin } from "../../helpers/versions.js";

const ctx: WriteContext = {
  command: "test qe64",
  profile: "interactive",
  run: null,
  now: NOW,
  pid: process.pid,
  host: HOST,
};
const readonly: WriteContext = { ...ctx, profile: "readonly" };
const writeA: Build = () =>
  new Map([["a.txt", new TextEncoder().encode("a\n")]]);

const scoped: ScopedChange = {
  account: "A",
  asOf: "2026-11-01",
  positions: [
    {
      account: "A",
      instrument: "ETF-WORLD",
      quantity: "12.5",
      cost_basis: "1234.56",
      currency: "EUR",
    },
  ],
  cash: [{ account: "A", currency: "EUR", amount: "500.00" }],
  origin: importOrigin("A"),
};

/** The three writer entries that go through onLockedBook, as one shape. */
const ENTRIES: [string, (root: string, c: WriteContext) => unknown][] = [
  ["applyChanges", (root, c) => applyChanges(root, c, writeA)],
  [
    "applyChangesOrUnchanged",
    (root, c) =>
      applyChangesOrUnchanged(root, c, () => ({ unchanged: { ...NO_CHANGE } })),
  ],
  ["storeScopedVersion", (root, c) => storeScopedVersion(root, c, scoped)],
];

/** The fixed lock texts at 46df4f9, word for word (ADR-0004; CAP-064 floor). */
const LOCKED = {
  code: "BOOK_LOCKED",
  message: "the book is locked by another capdesk process",
  file: ".capdesk/lock",
  hint: "wait for it to finish, then run the command again",
};
const GUARDED = {
  code: "BOOK_LOCKED",
  message: "another capdesk process is breaking a stale lock",
  file: ".capdesk/lock.break",
  hint: "if no capdesk process is running, remove .capdesk/lock.break and run the command again",
};
const BROKEN = {
  code: "LOCK_BROKEN",
  message: "removed a stale lock left by a process that is no longer running",
  file: ".capdesk/lock",
};
const PROFILE_DENIED = {
  code: "PROFILE_DENIED",
  message: "the readonly profile denies every write",
  field: "profile",
  hint: "run the command without --profile readonly",
};

const lockPath = (root: string) => path.join(root, ".capdesk/lock");
const guardPath = (root: string) => path.join(root, ".capdesk/lock.break");
const ledgerPath = (root: string) => path.join(root, ".capdesk/ledger.jsonl");

function deadPid(): number {
  return spawnSync(process.execPath, ["-e", ""]).pid;
}
const staleText = (pid: number) => `{"host":"${HOST}","pid":${String(pid)}}\n`;
/** A lock this live process holds: never stale. */
const liveText = () => staleText(process.pid);

/** No path, errno or OS text in a result. */
function expectNoLeak(result: unknown, ...paths: string[]): void {
  const shown = JSON.stringify(result);
  for (const p of paths) expect(shown).not.toContain(p);
  for (const word of [
    "ELOOP",
    "ENXIO",
    "EACCES",
    "EISDIR",
    "ENOENT",
    "errno",
    "/tmp",
    "capdesk-book-",
  ]) {
    expect(shown).not.toContain(word);
  }
}

function expectHeld(result: {
  ok: boolean;
  errors?: unknown;
  warnings?: unknown;
}) {
  expect(result.ok).toBe(false);
  expect(result.errors).toEqual([LOCKED]);
  expect(result.warnings).toEqual([]);
}

// ---------------------------------------------------------------------------
// Child harness: a FIFO lock that is not a link.
// ---------------------------------------------------------------------------
const dist = (rel: string) =>
  pathToFileURL(fileURLToPath(new URL(`../../../dist/${rel}`, import.meta.url)))
    .href;

const CHILD = `
const root = process.env.Q64_ROOT;
const { applyChanges } = await import(process.env.Q64_WRITER);
const result = applyChanges(root, {
  command: "test qe64", profile: "interactive", run: null,
  now: process.env.Q64_NOW, pid: process.pid, host: process.env.Q64_HOST,
}, () => new Map([["a.txt", new TextEncoder().encode("a\\n")]]));
process.stdout.write(JSON.stringify(result));
`;

function runChild(
  root: string,
): Promise<{
  timedOut: boolean;
  code: number | null;
  out: string;
  err: string;
}> {
  return new Promise((resolve, reject) => {
    const env: Record<string, string> = {
      NODE_NO_WARNINGS: "1",
      Q64_ROOT: root,
      Q64_NOW: NOW,
      Q64_HOST: HOST,
      Q64_WRITER: dist("core/book/writer.js"),
    };
    if (process.env.PATH !== undefined) env.PATH = process.env.PATH;
    const child = spawn(
      process.execPath,
      ["--input-type=module", "-e", CHILD],
      { env, stdio: ["ignore", "pipe", "pipe"] },
    );
    let out = "";
    let err = "";
    let timedOut = false;
    child.stdout.setEncoding("utf8").on("data", (d: string) => (out += d));
    child.stderr.setEncoding("utf8").on("data", (d: string) => (err += d));
    const timer = setTimeout(() => {
      timedOut = true;
      child.kill("SIGKILL");
    }, 5000);
    child.on("error", (e) => {
      clearTimeout(timer);
      reject(e);
    });
    child.on("close", (code) => {
      clearTimeout(timer);
      resolve({ timedOut, code, out, err });
    });
  });
}

const held: number[] = [];
afterEach(() => {
  for (const fd of held.splice(0)) closeSync(fd);
});

/** The book root and `.capdesk` listings with each entry's lstat kind. */
function kinds(root: string): string[] {
  const out: string[] = [];
  for (const dir of [root, path.join(root, ".capdesk")]) {
    let names: string[];
    try {
      names = readdirSync(dir);
    } catch {
      out.push(`${path.relative(root, dir)}: not a dir`);
      continue;
    }
    for (const name of names.sort()) {
      const st = lstatSync(path.join(dir, name));
      out.push(
        `${path.relative(root, path.join(dir, name))}:${st.isFile() ? `file:${String(st.size)}` : st.isDirectory() ? "dir" : st.isFIFO() ? "fifo" : "other"}`,
      );
    }
  }
  return out;
}

// ---------------------------------------------------------------------------
describe("CAP-064 QE: the writer's book check, every entry and the order", () => {
  /** `.capdesk/ledger.jsonl` moved outside and linked back. */
  function linkedLedger(): { root: string; target: string } {
    const root = makeBook();
    const target = path.join(tempDir(), "ledger.jsonl");
    renameSync(ledgerPath(root), target);
    symlinkSync(target, ledgerPath(root));
    return { root, target };
  }

  it.each(ENTRIES)(
    "%s on a linked ledger gives NOT_A_BOOK; target byte-identical, no lock files",
    (_, call) => {
      const { root, target } = linkedLedger();
      const bytes = readFileSync(target);
      const before = snapshot(root);
      const result = call(root, ctx) as { ok: boolean; errors?: unknown };
      expect(result.ok).toBe(false);
      expect(result.errors).toEqual(notABook(root));
      expect(readFileSync(target).equals(bytes)).toBe(true);
      expect(existsSync(lockPath(root))).toBe(false);
      expect(existsSync(guardPath(root))).toBe(false);
      expect(snapshot(root)).toEqual(before);
    },
  );

  it.each(ENTRIES)(
    "%s with readonly on a linked .capdesk: NOT_A_BOOK before PROFILE_DENIED",
    (_, call) => {
      const root = makeBook();
      const copy = path.join(tempDir(), "capdesk-copy");
      cpSync(path.join(root, ".capdesk"), copy, { recursive: true });
      rmSync(path.join(root, ".capdesk"), { recursive: true });
      symlinkSync(copy, path.join(root, ".capdesk"));
      // A held lock in the copy: BOOK_LOCKED would be last in the order.
      writeFileSync(path.join(copy, "lock"), liveText());
      const before = snapshot(copy);
      const result = call(root, readonly) as { ok: boolean; errors?: unknown };
      expect(result.ok).toBe(false);
      expect(result.errors).toEqual(notABook(root));
      expect(snapshot(copy)).toEqual(before);
    },
  );

  it.each(ENTRIES)(
    "%s with readonly on a real book holding a live lock: PROFILE_DENIED before BOOK_LOCKED, lock untouched",
    (_, call) => {
      const root = makeBook();
      writeFileSync(lockPath(root), liveText());
      const before = snapshot(root);
      const result = call(root, readonly) as { ok: boolean; errors?: unknown };
      expect(result.ok).toBe(false);
      expect(result.errors).toEqual([PROFILE_DENIED]);
      expect(snapshot(root)).toEqual(before);
    },
  );

  it.each(ENTRIES)(
    "%s on a real book holding a live lock: exactly the LOCKED text",
    (_, call) => {
      const root = makeBook();
      writeFileSync(lockPath(root), liveText());
      const before = snapshot(root);
      const result = call(root, ctx) as { ok: boolean; errors?: unknown };
      expect(result.ok).toBe(false);
      expect(result.errors).toEqual([LOCKED]);
      expect(snapshot(root)).toEqual(before);
    },
  );

  it.each([
    [
      ".capdesk is a regular file",
      (root: string) => {
        rmSync(path.join(root, ".capdesk"), { recursive: true });
        writeFileSync(path.join(root, ".capdesk"), "not a dir\n");
      },
    ],
    [
      "the ledger is a directory",
      (root: string) => {
        rmSync(ledgerPath(root));
        mkdirSync(ledgerPath(root));
      },
    ],
    [
      "the ledger is missing",
      (root: string) => {
        rmSync(ledgerPath(root));
      },
    ],
  ])("%s: NOT_A_BOOK, nothing touched, no lock made", (_, spoil) => {
    const root = makeBook();
    spoil(root);
    // Kinds only: a snapshot would read the FIFO ledger and block.
    const before = kinds(root);
    const result = applyChanges(root, ctx, writeA);
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.errors).toEqual(notABook(root));
    expect(kinds(root)).toEqual(before);
    expect(existsSync(path.join(root, "a.txt"))).toBe(false);
  });

  // In a child: code without the book check reads the FIFO ledger and blocks
  // the thread (measured on 46df4f9: killed at 5 s).
  it(
    "the ledger is a FIFO with no writer: NOT_A_BOOK, no hang, no lock made",
    { timeout: 15_000 },
    async () => {
      const root = makeBook();
      rmSync(ledgerPath(root));
      execFileSync("mkfifo", [ledgerPath(root)]);
      const before = kinds(root);
      const ran = await runChild(root);
      expect(ran.timedOut, "timed out").toBe(false);
      expect(ran.code, ran.err).toBe(0);
      const result = JSON.parse(ran.out) as { ok: boolean; errors: unknown };
      expect(result.ok).toBe(false);
      expect(result.errors).toEqual(notABook(root));
      expect(kinds(root)).toEqual(before);
    },
  );

  it("guard row: a book whose root is itself a link still writes (open.ts allows it)", () => {
    const real = makeBook();
    const link = path.join(tempDir(), "book-link");
    symlinkSync(real, link);
    const lines = ledger(real).length;
    expect(applyChanges(link, ctx, writeA).ok).toBe(true);
    expect(ledger(real)).toHaveLength(lines + 1);
    expect(existsSync(lockPath(real))).toBe(false);
  });
});

// ---------------------------------------------------------------------------
describe("CAP-064 QE: a lock that is not a regular file is held, never broken, never echoed", () => {
  it(
    "a lock that IS a FIFO (no link), no writer: held, no hang, FIFO kept",
    { timeout: 15_000 },
    async () => {
      const root = makeBook();
      execFileSync("mkfifo", [lockPath(root)]);
      const before = readFileSync(ledgerPath(root));
      const ran = await runChild(root);
      expect(ran.timedOut, "timed out").toBe(false);
      expect(ran.code, ran.err).toBe(0);
      const result = JSON.parse(ran.out) as { ok: boolean };
      expectHeld(result);
      expectNoLeak(result, root);
      expect(lstatSync(lockPath(root)).isFIFO()).toBe(true);
      expect(readFileSync(ledgerPath(root)).equals(before)).toBe(true);
      expect(existsSync(path.join(root, "a.txt"))).toBe(false);
    },
  );

  it(
    "a lock that IS a FIFO held open for writing (stale JSON queued in it): held, no hang, bytes not consumed",
    { timeout: 15_000 },
    async () => {
      const root = makeBook();
      execFileSync("mkfifo", [lockPath(root)]);
      const fd = openSync(lockPath(root), "r+");
      held.push(fd);
      writeFileSync(fd, staleText(deadPid()));
      const ran = await runChild(root);
      expect(ran.timedOut, "timed out").toBe(false);
      expect(ran.code, ran.err).toBe(0);
      const result = JSON.parse(ran.out) as { ok: boolean };
      expectHeld(result);
      expect(lstatSync(lockPath(root)).isFIFO()).toBe(true);
      // Nobody read the queued bytes: they are still in the pipe.
      const reader = openSync(
        lockPath(root),
        constants.O_RDONLY | constants.O_NONBLOCK,
      );
      held.push(reader);
      const buf = Buffer.alloc(256);
      const got = readSync(reader, buf, 0, buf.length, null);
      expect(buf.subarray(0, got).toString("utf8")).toContain('"pid":');
    },
  );

  it("a lock that is a directory holding a file: held, directory and file kept", () => {
    const root = makeBook();
    mkdirSync(lockPath(root));
    writeFileSync(path.join(lockPath(root), "inner"), staleText(deadPid()));
    const before = snapshot(root);
    const result = applyChanges(root, ctx, writeA);
    expectHeld(result);
    expectNoLeak(result, root);
    expect(snapshot(root)).toEqual(before);
  });

  it("a lock that is a socket: held, socket kept", async () => {
    const root = makeBook();
    const server = createServer();
    await new Promise<void>((resolve) => {
      server.listen(lockPath(root), resolve);
    });
    try {
      const result = applyChanges(root, ctx, writeA);
      expectHeld(result);
      expectNoLeak(result, root);
      expect(lstatSync(lockPath(root)).isSocket()).toBe(true);
      expect(existsSync(guardPath(root))).toBe(false);
    } finally {
      await new Promise<void>((resolve) => {
        server.close(() => {
          resolve();
        });
      });
    }
  });

  it("a dangling lock link: held, link kept, nothing created at its target", () => {
    const root = makeBook();
    const target = path.join(tempDir(), "nowhere", "lock");
    symlinkSync(target, lockPath(root));
    const result = applyChanges(root, ctx, writeA);
    expectHeld(result);
    expectNoLeak(result, target);
    expect(readlinkSync(lockPath(root))).toBe(target);
    expect(existsSync(path.dirname(target))).toBe(false);
  });

  it("an unreadable stale-looking lock: held and kept (as root it is readable, so it is broken)", () => {
    const root = makeBook();
    const text = staleText(deadPid());
    writeFileSync(lockPath(root), text);
    chmodSync(lockPath(root), 0o000);
    let readable = true;
    try {
      accessSync(lockPath(root), constants.R_OK);
    } catch {
      readable = false;
    }
    const result = applyChanges(root, ctx, writeA);
    if (readable) {
      // Running as root: the file is readable, a stale lock is broken.
      expect(result).toMatchObject({ ok: true, warnings: [BROKEN] });
      return;
    }
    expectHeld(result);
    expectNoLeak(result, root);
    chmodSync(lockPath(root), 0o600);
    expect(readFileSync(lockPath(root), "utf8")).toBe(text);
    expect(existsSync(guardPath(root))).toBe(false);
  });

  it("a stale lock of exactly 4096 bytes breaks with exactly the BROKEN warning", () => {
    const root = makeBook();
    const head = staleText(deadPid()).trimEnd();
    const text = `${head}${" ".repeat(4095 - head.length)}\n`;
    expect(Buffer.byteLength(text)).toBe(4096);
    writeFileSync(lockPath(root), text);
    const result = applyChanges(root, ctx, writeA);
    expect(result.ok).toBe(true);
    expect(result.warnings).toEqual([BROKEN]);
    expect(existsSync(lockPath(root))).toBe(false);
    expect(existsSync(guardPath(root))).toBe(false);
  });

  it("a live lock of 4097 bytes: held, byte-identical", () => {
    const root = makeBook();
    const head = liveText().trimEnd();
    const text = `${head}${" ".repeat(4096 - head.length)}\n`;
    expect(Buffer.byteLength(text)).toBe(4097);
    writeFileSync(lockPath(root), text);
    expectHeld(applyChanges(root, ctx, writeA));
    expect(readFileSync(lockPath(root), "utf8")).toBe(text);
  });

  it("a leftover guard and a linked stale-looking lock: LOCKED (judged held before the guard), both kept", () => {
    const root = makeBook();
    const fake = path.join(tempDir(), "fake-lock");
    writeFileSync(fake, staleText(deadPid()));
    symlinkSync(fake, lockPath(root));
    writeFileSync(guardPath(root), "left by a crash\n");
    const result = applyChanges(root, ctx, writeA);
    expectHeld(result);
    expect(readlinkSync(lockPath(root))).toBe(fake);
    expect(readFileSync(guardPath(root), "utf8")).toBe("left by a crash\n");
  });

  it("a leftover guard and a regular stale lock: exactly the GUARDED text, both kept", () => {
    const root = makeBook();
    const text = staleText(deadPid());
    writeFileSync(lockPath(root), text);
    writeFileSync(guardPath(root), "left by a crash\n");
    const before = snapshot(root);
    const result = applyChanges(root, ctx, writeA);
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.errors).toEqual([GUARDED]);
    expect(snapshot(root)).toEqual(before);
  });
});

// ---------------------------------------------------------------------------
describe("CAP-064 QE: releaseLock never removes a lock it cannot read as its own", () => {
  function taken(root: string) {
    const t = takeLock(root, HOST, process.pid);
    if (!t.ok) throw new Error("takeLock refused");
    return t.lock;
  }

  it("lock swapped for a link to an outside file holding our exact bytes: link and file kept", () => {
    const root = makeBook();
    const lock = taken(root);
    const outside = path.join(tempDir(), "copy-of-our-lock");
    writeFileSync(outside, lock.content);
    unlinkSync(lockPath(root));
    symlinkSync(outside, lockPath(root));
    releaseLock(lock);
    expect(lstatSync(lockPath(root)).isSymbolicLink()).toBe(true);
    expect(readFileSync(outside, "utf8")).toBe(lock.content);
  });

  it("whole .capdesk swapped for a link to an outside copy holding our lock: the outside lock is not removed (NFR-14)", () => {
    const root = makeBook();
    const lock = taken(root);
    const copy = path.join(tempDir(), "capdesk-copy");
    cpSync(path.join(root, ".capdesk"), copy, { recursive: true });
    rmSync(path.join(root, ".capdesk"), { recursive: true });
    symlinkSync(copy, path.join(root, ".capdesk"));
    const before = snapshot(copy);
    releaseLock(lock);
    expect(snapshot(copy)).toEqual(before);
    expect(readFileSync(path.join(copy, "lock"), "utf8")).toBe(lock.content);
  });

  it("lock swapped for a directory: kept", () => {
    const root = makeBook();
    const lock = taken(root);
    unlinkSync(lockPath(root));
    mkdirSync(lockPath(root));
    releaseLock(lock);
    expect(lstatSync(lockPath(root)).isDirectory()).toBe(true);
  });

  it("lock swapped for an oversized file that starts with our bytes: kept", () => {
    const root = makeBook();
    const lock = taken(root);
    const big = `${lock.content}${"x".repeat(5000)}`;
    writeFileSync(lockPath(root), big);
    releaseLock(lock);
    expect(readFileSync(lockPath(root), "utf8")).toBe(big);
  });

  it("our own regular lock is still removed (guard row)", () => {
    const root = makeBook();
    const lock = taken(root);
    releaseLock(lock);
    expect(existsSync(lockPath(root))).toBe(false);
  });
});

// ---------------------------------------------------------------------------
const WRITER = dist("core/book/writer.js");

function racer(root: string, i: number, at: number): Promise<string> {
  const source = [
    `import { applyChanges } from ${JSON.stringify(WRITER)};`,
    `while (Date.now() < ${String(at)}) {}`,
    `const r = applyChanges(${JSON.stringify(root)},`,
    `  { command: "race", profile: "interactive", run: null, now: ${JSON.stringify(NOW)}, pid: process.pid, host: ${JSON.stringify(HOST)} },`,
    `  () => new Map([[${JSON.stringify(`race/f${String(i)}`)}, new TextEncoder().encode("x")]]));`,
    `process.stdout.write(r.ok ? (r.warnings.length ? "ok+" + r.warnings.map((w) => w.code).join(",") : "ok") : r.errors.map((e) => e.code + ":" + e.file).join(","));`,
  ].join("\n");
  return new Promise((resolve) => {
    const child = spawn(
      process.execPath,
      ["--input-type=module", "-e", source],
      { stdio: ["ignore", "pipe", "pipe"] },
    );
    let out = "";
    child.stdout.on("data", (d: Buffer) => (out += d.toString()));
    child.stderr.on("data", (d: Buffer) => (out += d.toString()));
    child.on("close", () => {
      resolve(out);
    });
  });
}

function chainIntact(root: string, oks: number): boolean {
  const entries = ledger(root);
  return (
    entries.length === 1 + oks &&
    entries.every((e, i) => {
      const { hash, ...body } = e;
      return (
        bareSha256(canonicalJson(body)) === hash &&
        e.seq === i + 1 &&
        (i === 0 || e.prev === entries[i - 1]?.hash)
      );
    })
  );
}

describe("CAP-064 QE: concurrency on the new lock read (built writer in dist/)", () => {
  it("3 processes take a free lock at once, 12 rounds: only ok or LOCKED, chain intact, nothing left", async () => {
    const bad: string[] = [];
    for (let round = 0; round < 12; round++) {
      const root = makeBook();
      const at = Date.now() + 400;
      const outs = await Promise.all([0, 1, 2].map((i) => racer(root, i, at)));
      const unexpected = outs.filter(
        (o) => o !== "ok" && o !== "BOOK_LOCKED:.capdesk/lock",
      );
      const oks = outs.filter((o) => o === "ok").length;
      if (unexpected.length > 0)
        bad.push(`round ${String(round)}: ${unexpected.join("|")}`);
      if (oks < 1 || !chainIntact(root, oks))
        bad.push(`round ${String(round)}: chain`);
      if (existsSync(lockPath(root)) || existsSync(guardPath(root)))
        bad.push(`round ${String(round)}: left over`);
    }
    expect(bad).toEqual([]);
  }, 120_000);

  it("3 processes break one stale lock at once, 12 rounds: at most one LOCK_BROKEN per round, no GUARDED left over", async () => {
    const dead = deadPid();
    const bad: string[] = [];
    for (let round = 0; round < 12; round++) {
      const root = makeBook();
      writeFileSync(lockPath(root), staleText(dead));
      const at = Date.now() + 400;
      const outs = await Promise.all([0, 1, 2].map((i) => racer(root, i, at)));
      const allowed = new Set([
        "ok",
        "ok+LOCK_BROKEN",
        "BOOK_LOCKED:.capdesk/lock",
        "BOOK_LOCKED:.capdesk/lock.break",
      ]);
      const unexpected = outs.filter((o) => !allowed.has(o));
      const broke = outs.filter((o) => o === "ok+LOCK_BROKEN").length;
      const oks = outs.filter((o) => o.startsWith("ok")).length;
      if (unexpected.length > 0)
        bad.push(`round ${String(round)}: ${unexpected.join("|")}`);
      if (broke > 1)
        bad.push(`round ${String(round)}: ${String(broke)} breaks`);
      if (!chainIntact(root, oks)) bad.push(`round ${String(round)}: chain`);
      if (existsSync(lockPath(root)) || existsSync(guardPath(root)))
        bad.push(`round ${String(round)}: left over`);
    }
    expect(bad).toEqual([]);
  }, 120_000);
});
