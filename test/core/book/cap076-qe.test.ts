// CAP-076 QE edge cases: non-regular ledgers beyond the ticket's (i) to (iv).
// A directory, a dangling link, a link to a FIFO and a FIFO that already holds
// bytes from a writer, read and appended directly; the reader FIFO (iv) and the
// writer FIFO through applyChanges at both swap points; and the fd count across
// repeated refusals. Same harness as ledger-nonregular.test.ts: every case that
// could block runs in a child Node process on dist/ with a 10 s SIGKILL timer, the
// test awaits every child's close, and an afterEach kills any child still alive.
// Every fixture is synthetic, built in a temp dir.
import { execFileSync, spawn, type ChildProcess } from "node:child_process";
import {
  existsSync,
  lstatSync,
  mkdirSync,
  readFileSync,
  readlinkSync,
  renameSync,
  statSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { afterEach, describe, expect, it } from "vitest";
import {
  makeEntry,
  parseLedger,
  type LedgerEntry,
} from "../../../src/core/book/ledger.js";
import { applyChanges } from "../../../src/core/book/writer.js";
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
const REPEAT = 20;
const FIXED = "ledger: the ledger is not a regular file";
const WRITER_BYTES = "QEWRITER\n";

const ledgerPath = (root: string) => path.join(root, ".capdesk/ledger.jsonl");

/**
 * The act child. Q_MODE "read" or "append" calls the ledger function Q_REPEAT
 * times on the object already in place; "apply" runs applyChanges once with the
 * Q_SEAM swap ("read" or "append"). It reports every throw and the open fds
 * (fd, dev, ino from /dev/fd, on Linux and macOS) before and after. Q_PLANT, when
 * set, opens that path and leaves it open (the test-only planted leak).
 */
const ACT = `
import fs from "node:fs";
import { syncBuiltinESMExports } from "node:module";
const env = process.env;
const root = env.Q_ROOT;
const ledgerPath = root + "/.capdesk/ledger.jsonl";
let seamFired = false;
// CAP-009 class A: matching opens let through first (step 2a's scan read).
let skip = Number(env.Q_SKIP || "0");
if (env.Q_SEAM) {
  const realOpen = fs.openSync;
  const wantWrite = env.Q_SEAM === "append";
  fs.openSync = (p, flags, ...rest) => {
    if (!seamFired && p === ledgerPath &&
        ((flags & fs.constants.O_WRONLY) !== 0) === wantWrite) {
      if (skip > 0) { skip -= 1; return realOpen(p, flags, ...rest); }
      seamFired = true;
      fs.renameSync(ledgerPath, env.Q_SAVED);
      fs.renameSync(env.Q_PREPARED, ledgerPath);
    }
    return realOpen(p, flags, ...rest);
  };
  syncBuiltinESMExports();
}
const ledger = await import(env.Q_LEDGER);
const writer = await import(env.Q_WRITER);
const fds = () => {
  const out = [];
  for (const name of fs.readdirSync("/dev/fd")) {
    try {
      const st = fs.fstatSync(Number(name), { bigint: true });
      out.push(name + " " + st.dev + " " + st.ino);
    } catch (err) {
      // EBADF: the readdir's own fd, already closed.
      if (err.code !== "EBADF") throw err;
    }
  }
  return out;
};
const fdsBefore = fds();
const started = performance.now();
const throws = [];
const n = env.Q_MODE === "apply" ? 1 : Number(env.Q_REPEAT);
for (let i = 0; i < n; i++) {
  try {
    if (env.Q_MODE === "read") ledger.readLedger(root);
    else if (env.Q_MODE === "append") ledger.appendEntry(root, JSON.parse(env.Q_ENTRY));
    else writer.applyChanges(root,
      { command: "cap076 qe", profile: "interactive", run: null,
        now: env.Q_NOW, pid: process.pid, host: env.Q_HOST },
      () => new Map([["a.txt", new TextEncoder().encode("a\\n")]]));
    throws.push(null);
  } catch (err) {
    throws.push(String(err.message) + "\\n" + String(err.stack));
  }
}
const ms = performance.now() - started;
if (env.Q_PLANT) fs.openSync(env.Q_PLANT, "r");
// Counted before process.stdout is first touched: making that stream opens an fd.
const fdsAfter = fds();
process.stdout.write(JSON.stringify({
  throws, ms, seamFired, fdsBefore, fdsAfter }) + "\\n");
`;

/**
 * A FIFO peer. "reader": holds it open for reading and counts what arrives.
 * "writer": opens a read end, then a write end, puts WRITER_BYTES in the pipe and
 * holds both. Each says "ready", waits for the stop file, drains the read end and
 * prints the byte count: 0 for the reader and 9 for the writer mean nothing was
 * written in and nothing read out.
 */
const PEER = `
import fs from "node:fs";
const [role, fifo, stop] = process.argv.slice(1);
const NB = fs.constants.O_NONBLOCK;
const rfd = fs.openSync(fifo, fs.constants.O_RDONLY | NB);
if (role === "writer") {
  const wfd = fs.openSync(fifo, fs.constants.O_WRONLY | NB);
  fs.writeSync(wfd, ${JSON.stringify(WRITER_BYTES)});
}
process.stdout.write("ready\\n");
for (let i = 0; i < 600 && !fs.existsSync(stop); i++) {
  Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 20);
}
const buf = Buffer.alloc(65536);
let bytes = 0;
for (;;) {
  let n;
  try { n = fs.readSync(rfd, buf, 0, buf.length, null); } catch { break; }
  if (n === 0) break;
  bytes += n;
}
process.stdout.write(JSON.stringify({ bytes }) + "\\n");
`;

interface Run {
  timedOut: boolean;
  code: number | null;
  stdout: string;
  stderr: string;
}

interface Act {
  throws: (string | null)[];
  ms: number;
  seamFired: boolean;
  fdsBefore: string[];
  fdsAfter: string[];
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
  plant?: string;
}

async function act(o: ActOptions): Promise<Act> {
  const ran = await runNode(
    ACT,
    [],
    {
      Q_MODE: o.mode,
      Q_ROOT: o.root,
      Q_SEAM: o.seam?.kind ?? "",
      Q_SAVED: o.seam?.saved ?? "",
      Q_PREPARED: o.seam?.prepared ?? "",
      Q_SKIP: String(o.seam?.skip ?? 0),
      Q_ENTRY: o.entry === undefined ? "" : JSON.stringify(o.entry),
      Q_PLANT: o.plant ?? "",
      Q_REPEAT: String(REPEAT),
      Q_NOW: NOW,
      Q_HOST: HOST,
      Q_LEDGER: dist("core/book/ledger.js"),
      Q_WRITER: dist("core/book/writer.js"),
    },
    KILL_MS,
  );
  expect(ran.timedOut, "the child hung and was killed").toBe(false);
  expect(ran.code, ran.stderr).toBe(0);
  return JSON.parse(ran.stdout) as Act;
}

interface Peer {
  done: Promise<Run>;
  stop: string;
}

async function startPeer(
  role: "reader" | "writer",
  fifo: string,
  dir: string,
): Promise<Peer> {
  const stop = path.join(dir, "stop");
  let ready: () => void = () => undefined;
  const readyP = new Promise<void>((resolve) => (ready = resolve));
  const done = runNode(PEER, [role, fifo, stop], {}, 20_000, (text) => {
    if (text.includes("ready")) ready();
  });
  // A peer that dies before it says ready must not leave this waiting.
  await Promise.race([readyP, done]);
  return { done, stop };
}

async function peerBytes(p: Peer): Promise<number> {
  writeFileSync(p.stop, "");
  const ran = await p.done;
  expect(ran.timedOut, "the peer was killed").toBe(false);
  const lines = ran.stdout.trim().split("\n");
  expect(lines[0]).toBe("ready");
  return (JSON.parse(lines[1] ?? "{}") as { bytes: number }).bytes;
}

const kindOf = (p: string): string => {
  const s = lstatSync(p, { throwIfNoEntry: false });
  if (s === undefined) return "missing";
  if (s.isSymbolicLink()) return `link:${readlinkSync(p)}`;
  if (s.isFIFO()) return "fifo";
  if (s.isDirectory()) return "dir";
  return s.isFile() ? "file" : "other";
};

interface Fixture {
  root: string;
  prep: string;
  prepared: string;
  saved: string;
  /** Where the dangling link points; must never be created. */
  nowhere: string;
}

type Make = (f: Fixture) => Promise<Peer | undefined>;

const mkfifo = (p: string) => execFileSync("mkfifo", [p]);

const OBJECTS: { name: string; make: Make; peer?: number }[] = [
  {
    name: "a directory",
    make: (f) => {
      mkdirSync(f.prepared);
      return Promise.resolve(undefined);
    },
  },
  {
    name: "a dangling symlink",
    make: (f) => {
      symlinkSync(f.nowhere, f.prepared);
      return Promise.resolve(undefined);
    },
  },
  {
    name: "a symlink to a FIFO",
    make: (f) => {
      const target = path.join(f.prep, "fifo-target");
      mkfifo(target);
      symlinkSync(target, f.prepared);
      return Promise.resolve(undefined);
    },
  },
  {
    name: "a FIFO a writer holds, with bytes in it",
    make: (f) => {
      mkfifo(f.prepared);
      return startPeer("writer", f.prepared, f.prep);
    },
    peer: WRITER_BYTES.length,
  },
  {
    name: "a FIFO a reader holds (iv)",
    make: (f) => {
      mkfifo(f.prepared);
      return startPeer("reader", f.prepared, f.prep);
    },
    peer: 0,
  },
];

function fixture(root: string): Fixture {
  const prep = tempDir();
  mkdirSync(path.join(prep, "o"));
  return {
    root,
    prep,
    prepared: path.join(prep, "o", "s"),
    saved: path.join(prep, "saved-ledger.jsonl"),
    nowhere: path.join(prep, "nowhere.jsonl"),
  };
}

/**
 * The fds open after the calls that were not open before and sit on the book's
 * filesystem or the fixture's. A file, directory or FIFO the code under test
 * opened is on one of them, even when its fd number is reused. Node's own
 * runtime fds (eventpoll, pipe, socket, eventfd) are on other filesystems.
 */
function leakedFds(seen: Act, dirs: string[]): string[] {
  const devs = new Set(
    dirs.map((d) => String(statSync(d, { bigint: true }).dev)),
  );
  const before = new Set(seen.fdsBefore);
  return seen.fdsAfter.filter(
    (e) => !before.has(e) && devs.has(e.split(" ")[1] ?? ""),
  );
}

/** Every call threw, quickly, with no fd left open and no ledger byte in the text. */
function refusedClean(
  seen: Act,
  root: string,
  calls: number,
  prep: string,
): void {
  expect(seen.throws).toHaveLength(calls);
  for (const t of seen.throws) {
    expect(t).not.toBeNull();
    expect(t).not.toContain("QEWRITER");
  }
  expect(seen.ms).toBeLessThan(FAST_MS);
  expect(leakedFds(seen, [root, prep])).toEqual([]);
  // The deliberate fstat refusal carries the fixed text and no path (ADR-0007).
  for (const t of seen.throws) {
    if (t?.startsWith(FIXED)) expect(t.split("\n")[0]).toBe(FIXED);
    if (t?.startsWith(FIXED)) expect(t).not.toContain(root);
  }
}

const twoEntryBook = (): string => {
  const root = makeBook();
  const result = applyChanges(
    root,
    {
      command: "cap076 qe setup",
      profile: "interactive",
      run: null,
      now: NOW,
      pid: process.pid,
      host: HOST,
    },
    () => new Map([["b.txt", new TextEncoder().encode("b\n")]]),
  );
  expect(result.ok).toBe(true);
  return root;
};

describe("CAP-076 QE: readLedger and appendEntry on more non-regular ledgers", () => {
  describe.each(["read", "append"] as const)("%s, called directly", (mode) => {
    it.each(OBJECTS)(
      `$name in place: ${String(REPEAT)} calls each throw within 5 s, no fd leaks, nothing passes through`,
      { timeout: 30_000 },
      async (obj) => {
        const root = makeBook();
        const f = fixture(root);
        const peer = await obj.make(f);
        let seen: Act;
        let bytes: number | undefined;
        try {
          renameSync(ledgerPath(root), f.saved);
          renameSync(f.prepared, ledgerPath(root));
          const saved = readFileSync(f.saved);
          const kind = kindOf(ledgerPath(root));
          const entry = makeEntry(parseLedger(saved.toString("utf8")).at(-1), {
            at: NOW,
            command: "cap076 qe",
            profile: "interactive",
            run: null,
            files: [],
          });
          seen = await act({ mode, root, entry });
          expect(readFileSync(f.saved).equals(saved)).toBe(true);
          expect(kindOf(ledgerPath(root))).toBe(kind);
        } finally {
          if (peer !== undefined) bytes = await peerBytes(peer);
        }
        refusedClean(seen, root, REPEAT, f.prep);
        expect(existsSync(f.nowhere)).toBe(false);
        expect(bytes).toBe(obj.peer);
      },
    );
  });

  it("the fd check catches a planted leak under the book and ignores a non-book fd", async () => {
    const plants = (f: Fixture) => [
      ledgerPath(f.root),
      path.join(f.root, ".capdesk/config.yaml"),
      f.saved,
    ];
    for (const index of [0, 1, 2]) {
      const root = makeBook();
      const f = fixture(root);
      mkdirSync(f.prepared);
      renameSync(ledgerPath(root), f.saved);
      renameSync(f.prepared, ledgerPath(root));
      const plant = plants(f)[index] as string;
      const seen = await act({ mode: "read", root, plant });
      expect(leakedFds(seen, [root, f.prep]), plant).toHaveLength(1);
      expect(() => refusedClean(seen, root, REPEAT, f.prep), plant).toThrow();
    }
    // A fd that is not on the book filesystem raises the raw count only.
    const root = makeBook();
    const f = fixture(root);
    mkdirSync(f.prepared);
    renameSync(ledgerPath(root), f.saved);
    renameSync(f.prepared, ledgerPath(root));
    const seen = await act({ mode: "read", root, plant: "/dev/null" });
    expect(seen.fdsAfter).toHaveLength(seen.fdsBefore.length + 1);
    expect(leakedFds(seen, [root, f.prep])).toEqual([]);
    expect(() => refusedClean(seen, root, REPEAT, f.prep)).not.toThrow();
  });

  // The directory takes the new fstat refusal on read (an O_RDONLY open of a
  // directory succeeds), and EISDIR at the open on append.
  it("a directory read gives exactly the fixed message", async () => {
    const root = makeBook();
    const f = fixture(root);
    mkdirSync(f.prepared);
    renameSync(ledgerPath(root), f.saved);
    renameSync(f.prepared, ledgerPath(root));
    const seen = await act({ mode: "read", root });
    expect(seen.throws[0]?.split("\n")[0]).toBe(FIXED);
  });
});

describe.each(["read", "append"] as const)(
  "CAP-076 QE: applyChanges with the swap at the ledger %s",
  (phase) => {
    it.each(OBJECTS)(
      "$name swapped in: it throws within 5 s, nothing passes through, the book, git and the lock are as before",
      { timeout: 30_000 },
      async (obj) => {
        const root = twoEntryBook();
        const f = fixture(root);
        const peer = await obj.make(f);
        const ledgerBefore = readFileSync(ledgerPath(root));
        const commits = commitCount(root);
        let seen: Act;
        let bytes: number | undefined;
        try {
          seen = await act({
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
        } finally {
          if (peer !== undefined) bytes = await peerBytes(peer);
        }
        expect(seen.seamFired).toBe(true);
        refusedClean(seen, root, 1, f.prep);
        expect(bytes).toBe(obj.peer);
        expect(readFileSync(f.saved).equals(ledgerBefore)).toBe(true);
        expect(commitCount(root)).toBe(commits);
        expect(existsSync(path.join(root, ".capdesk/lock"))).toBe(false);
        expect(existsSync(f.nowhere)).toBe(false);
        expect(kindOf(ledgerPath(root))).not.toBe("file");
        if (phase === "read") {
          expect(existsSync(path.join(root, "a.txt"))).toBe(false);
        }
      },
    );
  },
);
