// CAP-076: the ledger read and append never block on, or write to, a non-regular
// file (R-064-2, NFR-14, ADR-0004 gf-arch24). A FIFO, a socket or a link swapped
// in at `.capdesk/ledger.jsonl` after the book check must be a thrown error
// within 5 s, with no byte read from or written to it.
//
// Criteria 1 to 4 run in child Node processes against the built dist/ (built once
// by test/helpers/build-dist.ts). A blocking open of a FIFO stops the whole
// thread, so a vitest timeout in-process could never fire: the parent kills each
// child with SIGKILL after 10 s, waits for every child to close, and an afterEach
// kills any child still alive. The swap wraps fs.openSync in the child and calls
// syncBuiltinESMExports before dist is imported, as config-race.test.ts does.
// Every fixture is synthetic, built in a temp dir.
import { execFileSync, spawn, type ChildProcess } from "node:child_process";
import {
  existsSync,
  lstatSync,
  mkdirSync,
  readFileSync,
  readlinkSync,
  renameSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import net from "node:net";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { afterEach, describe, expect, it } from "vitest";
import {
  appendEntry,
  entryLine,
  makeEntry,
  parseLedger,
  readLedger,
  type LedgerEntry,
} from "../../../src/core/book/ledger.js";
import { applyChanges, type Build } from "../../../src/core/book/writer.js";
import {
  commitCount,
  HOST,
  makeBook,
  NOW,
  tempDir,
} from "../../helpers/book.js";

const dist = (rel: string) =>
  pathToFileURL(path.resolve(import.meta.dirname, "../../../dist", rel)).href;

const KILL_MS = 10_000;
const FAST_MS = 5000;
const SECRET = "ZZLEDGER";

const ledgerPath = (root: string) => path.join(root, ".capdesk/ledger.jsonl");
const lockPath = (root: string) => path.join(root, ".capdesk/lock");

/**
 * The act child. C76_MODE: "read" (readLedger), "append" (appendEntry of
 * C76_ENTRY) or "apply" (applyChanges writing a.txt). C76_SEAM, when set, wraps
 * fs.openSync: the first open of the ledger path with a matching access mode
 * ("read": not O_WRONLY, "append": O_WRONLY) renames the ledger to C76_SAVED and
 * C76_PREPARED over it, then makes the real open.
 */
const ACT = `
import fs from "node:fs";
import { syncBuiltinESMExports } from "node:module";
const env = process.env;
const root = env.C76_ROOT;
const ledgerPath = root + "/.capdesk/ledger.jsonl";
let seamFired = false;
// CAP-009 class A: matching opens let through first (step 2a's scan read).
let skip = Number(env.C76_SKIP || "0");
if (env.C76_SEAM) {
  const realOpen = fs.openSync;
  const wantWrite = env.C76_SEAM === "append";
  fs.openSync = (p, flags, ...rest) => {
    if (!seamFired && p === ledgerPath &&
        ((flags & fs.constants.O_WRONLY) !== 0) === wantWrite) {
      if (skip > 0) { skip -= 1; return realOpen(p, flags, ...rest); }
      seamFired = true;
      fs.renameSync(ledgerPath, env.C76_SAVED);
      fs.renameSync(env.C76_PREPARED, ledgerPath);
    }
    return realOpen(p, flags, ...rest);
  };
  syncBuiltinESMExports();
}
const ledger = await import(env.C76_LEDGER);
const writer = await import(env.C76_WRITER);
const started = performance.now();
let threw = false, message = "", stack = "";
try {
  if (env.C76_MODE === "read") ledger.readLedger(root);
  else if (env.C76_MODE === "append") ledger.appendEntry(root, JSON.parse(env.C76_ENTRY));
  else writer.applyChanges(root,
    { command: "cap076", profile: "interactive", run: null,
      now: env.C76_NOW, pid: process.pid, host: env.C76_HOST },
    () => new Map([["a.txt", new TextEncoder().encode("a\\n")]]));
} catch (err) {
  threw = true;
  message = String(err.message);
  stack = String(err.stack);
}
process.stdout.write(JSON.stringify({
  threw, message, stack, ms: performance.now() - started, seamFired }) + "\\n");
`;

/** The reader of case (iv): holds the FIFO open and counts what reaches it. */
const READER = `
import fs from "node:fs";
const [fifo, stop] = process.argv.slice(1);
const fd = fs.openSync(fifo, fs.constants.O_RDONLY | fs.constants.O_NONBLOCK);
process.stdout.write("ready\\n");
const buf = Buffer.alloc(4096);
let bytes = 0;
const drain = () => {
  for (;;) {
    let n;
    try { n = fs.readSync(fd, buf, 0, buf.length, null); } catch { return; }
    if (n === 0) return;
    bytes += n;
  }
};
for (let i = 0; i < 400 && !fs.existsSync(stop); i++) {
  drain();
  Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 20);
}
drain();
process.stdout.write(JSON.stringify({ bytes }) + "\\n");
`;

interface Run {
  timedOut: boolean;
  code: number | null;
  stdout: string;
  stderr: string;
}

interface Act {
  threw: boolean;
  message: string;
  stack: string;
  ms: number;
  seamFired: boolean;
}

const alive = new Set<ChildProcess>();

afterEach(() => {
  for (const child of alive) child.kill("SIGKILL");
  alive.clear();
});

/** Spawns a Node child under a SIGKILL timer; resolves on `close`, never earlier. */
function runNode(
  script: string,
  args: string[],
  env: Record<string, string>,
  killMs: number,
  onStdout?: (text: string) => void,
): Promise<Run> {
  return new Promise((resolve, reject) => {
    const full: Record<string, string> = { NODE_NO_WARNINGS: "1", ...env };
    if (process.env.PATH !== undefined) full.PATH = process.env.PATH;
    const child = spawn(
      process.execPath,
      ["--input-type=module", "-e", script, ...args],
      { env: full, stdio: ["ignore", "pipe", "pipe"] },
    );
    alive.add(child);
    let stdout = "";
    let stderr = "";
    let timedOut = false;
    child.stdout.setEncoding("utf8").on("data", (d: string) => {
      stdout += d;
      onStdout?.(stdout);
    });
    child.stderr.setEncoding("utf8").on("data", (d: string) => (stderr += d));
    const timer = setTimeout(() => {
      timedOut = true;
      child.kill("SIGKILL");
    }, killMs);
    child.on("error", (err) => {
      clearTimeout(timer);
      alive.delete(child);
      reject(err);
    });
    child.on("close", (code) => {
      clearTimeout(timer);
      alive.delete(child);
      resolve({ timedOut, code, stdout, stderr });
    });
  });
}

interface ActOptions {
  mode: "read" | "append" | "apply";
  root: string;
  seam?: {
    kind: "read" | "append";
    saved: string;
    prepared: string;
    skip?: number;
  };
  entry?: LedgerEntry;
}

/** Runs the act child; fails on a hang (killed) or a child that did not report. */
async function act(o: ActOptions): Promise<Act> {
  const ran = await runNode(
    ACT,
    [],
    {
      C76_MODE: o.mode,
      C76_ROOT: o.root,
      C76_SEAM: o.seam?.kind ?? "",
      C76_SAVED: o.seam?.saved ?? "",
      C76_PREPARED: o.seam?.prepared ?? "",
      C76_SKIP: String(o.seam?.skip ?? 0),
      C76_ENTRY: o.entry === undefined ? "" : JSON.stringify(o.entry),
      C76_NOW: NOW,
      C76_HOST: HOST,
      C76_LEDGER: dist("core/book/ledger.js"),
      C76_WRITER: dist("core/book/writer.js"),
    },
    KILL_MS,
  );
  expect(ran.timedOut, "the child hung and was killed").toBe(false);
  expect(ran.code, ran.stderr).toBe(0);
  return JSON.parse(ran.stdout) as Act;
}

interface Obj {
  name: string;
  /** Makes the object at `p`; `outside` is the file a link points at. */
  make: (p: string, outside: string) => Promise<() => Promise<void>>;
  kind: (p: string) => string;
}

const noop = () => Promise.resolve();

const OBJECTS: Obj[] = [
  {
    name: "a FIFO (i)",
    make: (p) => {
      execFileSync("mkfifo", [p]);
      return Promise.resolve(noop);
    },
    kind: (p) => (lstatSync(p).isFIFO() ? "fifo" : "other"),
  },
  {
    name: "a socket (ii)",
    // Bound here, at a short path (macOS sun_path is 104 bytes): a child cannot
    // bind synchronously inside openSync.
    make: async (p) => {
      const server = net.createServer();
      await new Promise<void>((resolve, reject) => {
        server.once("error", reject);
        server.listen(p, resolve);
      });
      return () =>
        new Promise<void>((resolve) => server.close(() => resolve()));
    },
    kind: (p) => (lstatSync(p).isSocket() ? "socket" : "other"),
  },
  {
    name: "a symlink to an outside file (iii)",
    make: (p, outside) => {
      symlinkSync(outside, p);
      return Promise.resolve(noop);
    },
    kind: (p) =>
      lstatSync(p).isSymbolicLink() ? `link:${readlinkSync(p)}` : "other",
  },
];

interface Fixture {
  root: string;
  /** `<prep>/o/s`, where the object is made. */
  prepared: string;
  /** Where the real ledger goes while the object stands in for it. */
  saved: string;
  /** The file the link points at, with one entry in it. */
  outside: string;
  outsideBytes: Buffer;
  /** Closes the object's server, when it has one. */
  release: () => Promise<void>;
}

async function fixture(obj: Obj, root = makeBook()): Promise<Fixture> {
  const prep = tempDir();
  const outside = path.join(prep, "outside-ledger.jsonl");
  writeFileSync(
    outside,
    entryLine(
      makeEntry(undefined, {
        at: NOW,
        command: SECRET,
        profile: "interactive",
        run: null,
        files: [],
      }),
    ),
  );
  mkdirSync(path.join(prep, "o"));
  const prepared = path.join(prep, "o", "s");
  const release = await obj.make(prepared, outside);
  return {
    root,
    prepared,
    saved: path.join(prep, "saved-ledger.jsonl"),
    outside,
    outsideBytes: readFileSync(outside),
    release,
  };
}

/** The swap: the real ledger out of the way, the object in its place. */
function place(f: Fixture): void {
  renameSync(ledgerPath(f.root), f.saved);
  renameSync(f.prepared, ledgerPath(f.root));
}

const writeB: Build = () =>
  new Map([["b.txt", new TextEncoder().encode("b\n")]]);

/** A book with two ledger entries (init and one write), committed. */
function twoEntryBook(): string {
  const root = makeBook();
  const result = applyChanges(
    root,
    {
      command: "cap076 setup",
      profile: "interactive",
      run: null,
      now: NOW,
      pid: process.pid,
      host: HOST,
    },
    writeB,
  );
  expect(result.ok).toBe(true);
  return root;
}

function quickRefusal(seen: Act): void {
  expect(seen.threw).toBe(true);
  expect(seen.ms).toBeLessThan(FAST_MS);
  expect(seen.message).not.toContain(SECRET);
  expect(seen.stack).not.toContain(SECRET);
}

describe("CAP-076 criterion 1: readLedger refuses a non-regular ledger", () => {
  it.each(OBJECTS)(
    "$name in place: it throws within 5 s, reads nothing and leaves the object",
    { timeout: 20_000 },
    async (obj) => {
      const f = await fixture(obj);
      try {
        place(f);
        const kind = obj.kind(ledgerPath(f.root));
        const seen = await act({ mode: "read", root: f.root });
        quickRefusal(seen);
        expect(readFileSync(f.outside).equals(f.outsideBytes)).toBe(true);
        expect(obj.kind(ledgerPath(f.root))).toBe(kind);
      } finally {
        await f.release();
      }
    },
  );
});

describe("CAP-076 criterion 2: appendEntry refuses a non-regular ledger", () => {
  const entryFor = (f: Fixture) =>
    makeEntry(parseLedger(readFileSync(f.saved, "utf8")).at(-1), {
      at: NOW,
      command: "ZZAPPEND",
      profile: "interactive",
      run: null,
      files: [],
    });

  it.each(OBJECTS)(
    "$name in place: it throws within 5 s, writes nothing and leaves the object",
    { timeout: 20_000 },
    async (obj) => {
      const f = await fixture(obj);
      try {
        place(f);
        const saved = readFileSync(f.saved);
        const kind = obj.kind(ledgerPath(f.root));
        const seen = await act({
          mode: "append",
          root: f.root,
          entry: entryFor(f),
        });
        quickRefusal(seen);
        expect(readFileSync(f.outside).equals(f.outsideBytes)).toBe(true);
        expect(readFileSync(f.outside, "utf8").split("\n")).toHaveLength(2);
        expect(readFileSync(f.saved).equals(saved)).toBe(true);
        expect(obj.kind(ledgerPath(f.root))).toBe(kind);
      } finally {
        await f.release();
      }
    },
  );

  it(
    "a FIFO with a reader (iv): it throws and 0 bytes reach the reader",
    { timeout: 30_000 },
    async () => {
      const [fifoObj] = OBJECTS;
      if (fifoObj === undefined) throw new Error("no FIFO object");
      const f = await fixture(fifoObj);
      const stop = path.join(path.dirname(f.prepared), "stop");
      let ready: () => void = () => undefined;
      const readyP = new Promise<void>((resolve) => (ready = resolve));
      const reader = runNode(READER, [f.prepared, stop], {}, 15_000, (text) => {
        if (text.includes("ready")) ready();
      });
      // A reader that dies before it says ready must not leave this waiting.
      await Promise.race([readyP, reader]);
      place(f);
      const saved = readFileSync(f.saved);
      const entry = entryFor(f);
      let seen: Act;
      try {
        seen = await act({ mode: "append", root: f.root, entry });
      } finally {
        writeFileSync(stop, "");
      }
      const read = await reader;
      expect(read.timedOut, "the reader was killed").toBe(false);
      const lines = read.stdout.trim().split("\n");
      expect(lines[0]).toBe("ready");
      expect(JSON.parse(lines[1] ?? "{}")).toEqual({ bytes: 0 });
      quickRefusal(seen);
      expect(readFileSync(f.saved).equals(saved)).toBe(true);
      expect(readFileSync(f.outside).equals(f.outsideBytes)).toBe(true);
      expect(fifoObj.kind(ledgerPath(f.root))).toBe("fifo");
    },
  );
});

describe.each(["read", "append"] as const)(
  "CAP-076 criteria 3 and 4: applyChanges with the swap at the ledger %s",
  (phase) => {
    it.each(OBJECTS)(
      "$name swapped in: it throws within 5 s, the book is unchanged and the lock is released",
      { timeout: 20_000 },
      async (obj) => {
        const root = twoEntryBook();
        const f = await fixture(obj, root);
        try {
          const ledgerBefore = readFileSync(ledgerPath(root));
          expect(ledgerBefore.toString("utf8").split("\n")).toHaveLength(3);
          const commits = commitCount(root);
          const seen = await act({
            mode: "apply",
            root,
            seam: {
              kind: phase,
              saved: f.saved,
              prepared: f.prepared,
              // CAP-009 class A: the swap lands at the writer's own ledger
              // read, after step 2a's scan read of the ledger.
              skip: phase === "read" ? 1 : 0,
            },
          });
          expect(seen.seamFired).toBe(true);
          quickRefusal(seen);
          // Criterion 3 only: nothing was written before the ledger read.
          if (phase === "read") {
            expect(existsSync(path.join(root, "a.txt"))).toBe(false);
          }
          expect(readFileSync(f.saved).equals(ledgerBefore)).toBe(true);
          expect(readFileSync(f.outside).equals(f.outsideBytes)).toBe(true);
          expect(commitCount(root)).toBe(commits);
          expect(existsSync(lockPath(root))).toBe(false);
          expect(obj.kind(ledgerPath(root))).not.toBe("other");
        } finally {
          await f.release();
        }
      },
    );
  },
);

describe("CAP-076 criterion 5: a regular ledger behaves as before", () => {
  const entry = () =>
    makeEntry(undefined, {
      at: NOW,
      command: "cap076",
      profile: "interactive",
      run: null,
      files: [],
    });

  it("a missing ledger reads as []", () => {
    const root = makeBook();
    renameSync(ledgerPath(root), path.join(tempDir(), "gone"));
    expect(readLedger(root)).toEqual([]);
  });

  it("appending to a missing ledger creates a regular file holding the line", () => {
    const root = makeBook();
    renameSync(ledgerPath(root), path.join(tempDir(), "gone"));
    const e = entry();
    appendEntry(root, e);
    expect(lstatSync(ledgerPath(root)).isFile()).toBe(true);
    expect(readFileSync(ledgerPath(root), "utf8")).toBe(entryLine(e));
    expect(readLedger(root)).toEqual([e]);
  });

  it("two appends to a regular ledger read back in order", () => {
    const root = makeBook();
    const before = readLedger(root);
    const first = makeEntry(before.at(-1), {
      at: NOW,
      command: "cap076 one",
      profile: "interactive",
      run: null,
      files: [],
    });
    const second = makeEntry(first, {
      at: NOW,
      command: "cap076 two",
      profile: "interactive",
      run: null,
      files: [],
    });
    appendEntry(root, first);
    appendEntry(root, second);
    expect(readLedger(root)).toEqual([...before, first, second]);
  });
});
