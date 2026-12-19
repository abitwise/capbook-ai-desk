// CAP-168: `appendEntry` cuts its own unfinished line back, and nothing else. node:fs
// is wrapped, so the write takes half the line and then fails, as a nearly full disk
// would. The cut runs only when the file size shows that nothing but this call's own
// bytes was added (ADR-0004; D-168-1), and never after a whole line. Synthetic data only.
import { readFileSync, statSync } from "node:fs";
import path from "node:path";
import { beforeEach, describe, expect, it, vi } from "vitest";

type RealFs = typeof import("node:fs");

const disk = vi.hoisted(() => ({
  /** What the ledger write does after its half: fail, or add another writer's bytes first. */
  after: "",
  /** The next ftruncateSync throws EIO. */
  truncateFails: false,
  /** The next fsyncSync throws EIO, after the bytes are written. */
  fsyncFails: false,
  truncates: 0,
  /** Writes to the ledger so far. */
  writes: 0,
}));

vi.mock("node:fs", async (importOriginal) => {
  const real = await importOriginal<RealFs>();
  const wrapped = {
    ...real,
    writeSync: ((fd: number, data: string | Uint8Array, from?: number) => {
      if (disk.after === "")
        return (real.writeSync as (...a: unknown[]) => number)(fd, data, from);
      const bytes = typeof data === "string" ? Buffer.from(data) : data;
      const at = typeof data === "string" ? 0 : (from ?? 0);
      disk.writes += 1;
      if (disk.writes === 1)
        return real.writeSync(fd, bytes, at, (bytes.length - at) >> 1);
      if (disk.after === "intrude") real.writeSync(fd, "other writer\n");
      throw Object.assign(new Error("no space"), { code: "ENOSPC" });
    }) as RealFs["writeSync"],
    ftruncateSync: ((fd: number, len?: number) => {
      disk.truncates += 1;
      if (disk.truncateFails)
        throw Object.assign(new Error("io"), { code: "EIO" });
      real.ftruncateSync(fd, len);
    }) as RealFs["ftruncateSync"],
    fsyncSync: ((fd: number) => {
      if (disk.fsyncFails)
        throw Object.assign(new Error("io"), { code: "EIO" });
      real.fsyncSync(fd);
    }) as RealFs["fsyncSync"],
  };
  return { ...wrapped, default: wrapped };
});

const { run } = await import("../../../src/cli/main.js");
const { appendEntry, entryLine, makeEntry, readLedger } =
  await import("../../../src/core/book/ledger.js");
const { HOST, makeBook, NOW } = await import("../../helpers/book.js");

const LEDGER = ".capdesk/ledger.jsonl";

beforeEach(() => {
  Object.assign(disk, {
    after: "",
    truncateFails: false,
    fsyncFails: false,
    truncates: 0,
    writes: 0,
  });
});

/** A book and the next entry after its last. */
function setup() {
  const root = makeBook();
  const entry = makeEntry(readLedger(root).at(-1), {
    at: NOW,
    command: "test write",
    profile: "interactive",
    run: null,
    files: [],
  });
  const file = path.join(root, LEDGER);
  return { root, entry, file, old: readFileSync(file), line: entryLine(entry) };
}

/** The first error `appendEntry` throws, with its code. */
function thrown(root: string, entry: ReturnType<typeof makeEntry>): unknown {
  try {
    appendEntry(root, entry);
  } catch (err) {
    return (err as { code?: unknown }).code;
  }
  return "no error";
}

async function doctorCodes(root: string): Promise<string[]> {
  const r = await run(["doctor", "--book", root, "--json"], {
    now: new Date(NOW),
    env: {},
    cwd: "/",
    host: HOST,
    pid: process.pid,
  });
  const body = JSON.parse(r.stdout) as { errors: { code: string }[] };
  return body.errors.map((e) => e.code);
}

describe("appendEntry, a line that cannot be finished", () => {
  it("cuts its own half back to the old size and throws the first error", () => {
    const { root, entry, file, old } = setup();
    disk.after = "fail";
    expect(thrown(root, entry)).toBe("ENOSPC");
    expect(disk.truncates).toBe(1);
    expect(readFileSync(file).equals(old)).toBe(true);
  });

  it("cuts nothing when other bytes were added meanwhile", () => {
    const { root, entry, file, old, line } = setup();
    disk.after = "intrude";
    expect(thrown(root, entry)).toBe("ENOSPC");
    expect(disk.truncates).toBe(0);
    const half = Buffer.from(line).subarray(0, Buffer.byteLength(line) >> 1);
    const now = readFileSync(file);
    expect(
      now.equals(Buffer.concat([old, half, Buffer.from("other writer\n")])),
    ).toBe(true);
  });

  it("throws the first error, not the cut's, and doctor gives CHAIN_BROKEN", async () => {
    const { root, entry } = setup();
    disk.after = "fail";
    disk.truncateFails = true;
    expect(thrown(root, entry)).toBe("ENOSPC");
    expect(disk.truncates).toBe(1);
    disk.after = "";
    expect(await doctorCodes(root)).toContain("CHAIN_BROKEN");
  });
});

describe("appendEntry, a whole line", () => {
  it("stays when only the fsync fails, and nothing is cut", () => {
    const { root, entry, file, old, line } = setup();
    disk.fsyncFails = true;
    expect(thrown(root, entry)).toBe("EIO");
    expect(disk.truncates).toBe(0);
    expect(
      readFileSync(file).equals(Buffer.concat([old, Buffer.from(line)])),
    ).toBe(true);
    expect(statSync(file).size).toBe(old.length + Buffer.byteLength(line));
  });
});
