// CAP-168: a ledger line or a lock file that is only partly written is never taken
// as written. `prices set` through run() with node:fs wrapped, so the write to the
// ledger, `.capdesk/lock` or `.capdesk/lock.break` takes only part of its bytes or
// throws ENOSPC (criteria 1 to 3 and the autocommit-off limit); criterion 4 runs
// the built CLI under a real `ulimit -f`. The wrapper takes a string and bytes. A
// lock is any `wx` open of a name that starts with `lock`, `lock.break` apart.
// Synthetic data only.
import { spawnSync } from "node:child_process";
import {
  existsSync,
  readdirSync,
  readFileSync,
  rmSync,
  statSync,
  writeFileSync,
} from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { beforeEach, describe, expect, it, vi } from "vitest";

type RealFs = typeof import("node:fs");
type Step = "half" | "throw" | "zero";

const disk = vi.hoisted(() => ({
  /** Which file's writes follow `script`: the others are written whole. */
  target: "",
  /** One step for each write to the target; whole writes after the last. */
  script: [] as Step[],
  /** How many writes the script has taken. */
  hits: 0,
}));

vi.mock("node:fs", async (importOriginal) => {
  const real = await importOriginal<RealFs>();
  const kinds = new Map<number, string>();
  const kindOf = (p: string, flags: unknown): string => {
    const name = p.split("/").at(-1) ?? "";
    if (
      typeof flags === "number" &&
      flags & real.constants.O_APPEND &&
      name === "ledger.jsonl"
    )
      return "ledger";
    if (flags !== "wx") return "";
    if (name === "lock.break") return "break";
    return name === "lock" || name.startsWith("lock.") ? "lock" : "";
  };
  const wrapped = {
    ...real,
    openSync: ((p: string, flags: unknown, ...rest: unknown[]) => {
      const fd = (real.openSync as (...a: unknown[]) => number)(
        p,
        flags,
        ...rest,
      );
      kinds.set(fd, kindOf(String(p), flags));
      return fd;
    }) as RealFs["openSync"],
    closeSync: ((fd: number) => {
      kinds.delete(fd);
      real.closeSync(fd);
    }) as RealFs["closeSync"],
    writeSync: ((fd: number, data: string | Uint8Array, from?: number) => {
      const step = kinds.get(fd) === disk.target ? disk.script[0] : undefined;
      if (step === undefined)
        return (real.writeSync as (...a: unknown[]) => number)(fd, data, from);
      disk.script.shift();
      disk.hits += 1;
      if (step === "throw")
        throw Object.assign(new Error("no space"), { code: "ENOSPC" });
      if (step === "zero") return 0;
      const bytes = typeof data === "string" ? Buffer.from(data) : data;
      const at = typeof data === "string" ? 0 : (from ?? 0);
      return real.writeSync(fd, bytes, at, (bytes.length - at) >> 1);
    }) as RealFs["writeSync"],
  };
  return { ...wrapped, default: wrapped };
});

const { run } = await import("../../src/cli/main.js");
const { readLedger } = await import("../../src/core/book/ledger.js");
const { git, HOST, makeBook, NOW, snapshot } =
  await import("../helpers/book.js");
const { minimal, setList } = await import("../helpers/instruments.js");
const { testWrite } = await import("../helpers/doctor.js");

interface Problem {
  code: string;
  hint?: string;
  file?: string;
}
interface Envelope {
  ok: boolean;
  errors: Problem[];
  warnings: Problem[];
}

const io = {
  now: new Date(NOW),
  env: {},
  cwd: "/",
  host: HOST,
  pid: process.pid,
};
const LEDGER = ".capdesk/ledger.jsonl";
const LOCK = ".capdesk/lock";
const GUARD = ".capdesk/lock.break";
const FILE = "prices/2026-11-27.yaml";
const REPO = fileURLToPath(new URL("../../", import.meta.url));

beforeEach(() => {
  disk.target = "";
  disk.script = [];
  disk.hits = 0;
});

/** Plans the cut: the writes to `target` follow `script`. */
function fault(target: "ledger" | "lock" | "break", ...script: Step[]): void {
  Object.assign(disk, { target, script, hits: 0 });
}

/** The fault is over: writes work again. */
function healed(): void {
  disk.target = "";
}

async function runJson(...argv: string[]) {
  const r = await run([...argv, "--json"], io);
  return { code: r.code, body: JSON.parse(r.stdout) as Envelope };
}

const set = (
  root: string,
  value = "101.25",
  date = "2026-11-27",
  subject = "ETF-WORLD",
) =>
  runJson(
    ...["prices", "set", subject, value, "--date", date],
    ...["--currency", "EUR", "--book", root],
  );

/** A book of at least 2 ledger entries whose master holds ETF-WORLD and ETF-OTHER in EUR. */
function book(): string {
  const root = makeBook();
  const r = setList(root, [minimal("ETF-WORLD"), minimal("ETF-OTHER")]);
  if (!r.ok) throw new Error(JSON.stringify(r.errors));
  expect(readLedger(root).length).toBeGreaterThanOrEqual(2);
  return root;
}

const text = (root: string, rel: string) => readFileSync(path.join(root, rel));
const state = (root: string) => ({
  ...snapshot(root),
  ledger: readLedger(root).length,
});

async function doctorFindings(root: string): Promise<string[]> {
  const { body } = await runJson("doctor", "--book", root);
  return body.errors.map((e) => e.code);
}

function noLeftovers(root: string): void {
  expect(existsSync(path.join(root, LOCK))).toBe(false);
  expect(existsSync(path.join(root, GUARD))).toBe(false);
}

/** A pid that no process has: a child that has exited. */
function deadPid(): number {
  return spawnSync(process.execPath, ["-e", ""]).pid;
}

describe("criterion 1: the ledger write is short and can be finished", () => {
  it("exits 0 with 1 new whole line, HEAD equal to the disk, and doctor clean", async () => {
    const root = book();
    const before = readLedger(root).length;
    fault("ledger", "half");
    const r = await set(root);
    expect(disk.hits).toBe(1);
    expect(r.code).toBe(0);
    expect(r.body.errors).toEqual([]);
    expect(readLedger(root)).toHaveLength(before + 1);
    expect(git(root, "show", `HEAD:${LEDGER}`)).toBe(
      text(root, LEDGER).toString("utf8"),
    );
    expect(git(root, "status", "--porcelain")).toBe("");
    healed();
    expect(await doctorFindings(root)).toEqual([]);
  });
});

describe("criterion 2: the ledger line cannot be finished", () => {
  /** A prices file for the date already exists, so the command changes it. */
  async function changed(): Promise<string> {
    const root = book();
    expect((await set(root, "100.00")).code).toBe(0);
    return root;
  }

  /** Follows only the doctor hints: restore a tracked file, move a new one out. */
  async function follow(root: string): Promise<void> {
    const { body } = await runJson("doctor", "--book", root);
    expect(body.errors.length).toBeGreaterThan(0);
    for (const e of body.errors) {
      expect(e.file).toBeDefined();
      const tracked = git(root, "ls-files", e.file ?? "") !== "";
      if (tracked) git(root, "checkout", "HEAD", "--", e.file ?? "");
      else rmSync(path.join(root, e.file ?? ""));
    }
  }

  it.each<[string, Step[], "new" | "changed"]>([
    ["half, then ENOSPC: a new prices file", ["half", "throw"], "new"],
    ["half, then ENOSPC: a changed prices file", ["half", "throw"], "changed"],
    ["half, then 0 bytes: a new prices file", ["half", "zero"], "new"],
    ["half, then 0 bytes: a changed prices file", ["half", "zero"], "changed"],
  ])("%s", async (_, script, kind) => {
    const root = kind === "new" ? book() : await changed();
    const old = text(root, LEDGER);
    const head = git(root, "rev-parse", "HEAD");
    fault("ledger", ...script);
    const r = await set(root, "101.25", "2026-11-27", "ETF-OTHER");
    expect(disk.hits).toBe(2);
    expect(r.code).toBe(1);
    expect(r.body.errors).toHaveLength(1);
    expect(git(root, "rev-parse", "HEAD")).toBe(head);
    expect(text(root, LEDGER).equals(old)).toBe(true);
    healed();
    await follow(root);
    expect(await doctorFindings(root)).toEqual([]);
    expect((await set(root, "101.25", "2026-11-27", "ETF-OTHER")).code).toBe(0);
  });

  it("with git.autocommit off: exit 1 and the ledger byte-identical", async () => {
    const root = book();
    const config = ".capdesk/config.yaml";
    const on = text(root, config).toString("utf8");
    const off = on.replace('"autocommit": true', '"autocommit": false');
    expect(off).not.toBe(on);
    testWrite(root, { [config]: off });
    expect(git(root, "status", "--porcelain")).toBe("");
    const old = text(root, LEDGER);
    fault("ledger", "half", "throw");
    const r = await set(root);
    expect(r.code).toBe(1);
    expect(text(root, LEDGER).equals(old)).toBe(true);
  });
});

describe("criterion 3: the lock write fails", () => {
  it.each<[string, Step[]]>([
    ["half, then ENOSPC", ["half", "throw"]],
    ["half, then 0 bytes", ["half", "zero"]],
    ["ENOSPC at once", ["throw"]],
  ])(".capdesk/lock: %s", async (_, script) => {
    const root = book();
    const before = state(root);
    fault("lock", ...script);
    const r = await set(root);
    expect(disk.hits).toBe(script.length);
    expect(r.code).toBe(1);
    expect(r.body.errors).toHaveLength(1);
    expect(state(root)).toEqual(before);
    noLeftovers(root);
    healed();
    const next = await set(root);
    expect(next.code).toBe(0);
    expect(next.body.warnings).toEqual([]);
  });

  /** The lock of a process that is gone, on this host. */
  function stale(root: string): Buffer {
    const bytes = Buffer.from(`{"host":"${HOST}","pid":${deadPid()}}\n`);
    writeFileSync(path.join(root, LOCK), bytes);
    return bytes;
  }

  it.each<[string, Step[]]>([
    ["half, then ENOSPC", ["half", "throw"]],
    ["ENOSPC at once", ["throw"]],
  ])(
    ".capdesk/lock.break while a stale lock is broken: %s",
    async (_, script) => {
      const root = book();
      const old = stale(root);
      const before = state(root);
      fault("break", ...script);
      const r = await set(root);
      expect(disk.hits).toBe(script.length);
      expect(r.code).toBe(1);
      expect(r.body.errors).toHaveLength(1);
      expect(state(root)).toEqual(before);
      expect(text(root, LOCK).equals(old)).toBe(true);
      expect(existsSync(path.join(root, GUARD))).toBe(false);
      healed();
      const next = await set(root);
      expect(next.code).toBe(0);
      expect(next.body.warnings.map((w) => w.code)).toEqual(["LOCK_BROKEN"]);
    },
  );

  it.each<[string, Step[]]>([
    ["half, then ENOSPC", ["half", "throw"]],
    ["ENOSPC at once", ["throw"]],
  ])(
    ".capdesk/lock again, after the stale lock was removed: %s",
    async (_, script) => {
      const root = book();
      stale(root);
      const ledger = text(root, LEDGER);
      fault("lock", ...script);
      const r = await set(root);
      expect(disk.hits).toBe(script.length);
      expect(r.code).toBe(1);
      expect(r.body.errors).toHaveLength(1);
      expect(text(root, LEDGER).equals(ledger)).toBe(true);
      noLeftovers(root);
      healed();
      const next = await set(root);
      expect(next.code).toBe(0);
      expect(next.body.warnings).toEqual([]);
    },
  );
});

describe("criterion 4: a real file size limit, no mock, the built CLI", () => {
  it("does not exit 0, and the ledger and HEAD are as before", async () => {
    const root = book();
    // Grow the ledger until the next line crosses a multiple of 1024 bytes.
    const size = () => statSync(path.join(root, LEDGER)).size;
    const line = () => text(root, LEDGER).toString("utf8").split("\n").at(-2);
    // The last line is a prices line, so it is as long as the next one will be.
    for (let day = 1; ; day += 1) {
      const date = `2026-10-${String(day).padStart(2, "0")}`;
      expect((await set(root, "100.00", date)).code).toBe(0);
      const room = Math.ceil(size() / 1024) * 1024 - size();
      if (room > 0 && room < (line()?.length ?? 0) - 40) break;
    }
    const limit = Math.ceil(size() / 1024); // in 1024-byte blocks, for bash
    const old = text(root, LEDGER);
    const head = git(root, "rev-parse", "HEAD");
    const bin = path.join(REPO, "dist/cli/index.js");
    const child = spawnSync(
      "bash",
      [
        ...["-c", 'ulimit -f "$1"; shift; exec "$@"', "bash", String(limit)],
        ...[process.execPath, bin, "prices", "set", "ETF-WORLD", "101.25"],
        ...["--date", "2026-11-27", "--currency", "EUR", "--book", root],
        "--json",
      ],
      { encoding: "utf8", timeout: 60_000 },
    );
    expect(child.error).toBeUndefined();
    expect(child.status).not.toBe(0);
    expect(text(root, LEDGER).equals(old)).toBe(true);
    expect(git(root, "rev-parse", "HEAD")).toBe(head);
    // The prices file is on disk: the ledger write was the one that failed.
    expect(existsSync(path.join(root, FILE))).toBe(true);
    expect(readdirSync(path.join(root, ".capdesk"))).not.toContain("lock");
  });
});
