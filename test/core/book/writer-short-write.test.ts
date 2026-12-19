// CAP-041 review findings F1 and F2 (note 9c40f68b): a write that takes only a
// part of the bytes is continued or fails with the old file intact, and a
// rewritten AGENTS.md or CLAUDE.md keeps its mode. node:fs is wrapped so that the
// writes of a file's bytes are cut; lock and ledger lines are strings and pass.
// Synthetic data only.
import {
  chmodSync,
  existsSync,
  lstatSync,
  readdirSync,
  readFileSync,
  writeFileSync,
} from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { beforeEach, describe, expect, it, vi } from "vitest";

type RealFs = typeof import("node:fs");

const disk = vi.hoisted(() => ({
  /** The book file whose writes are cut; the others are written whole. */
  file: "",
  /** The most bytes one write takes. */
  chunk: Infinity,
  /** The bytes the disk still takes; then `full` decides. */
  room: Infinity,
  /** A full disk throws ENOSPC, or takes 0 bytes. */
  full: "throw",
  /** The group statSync reports, when set. */
  gid: undefined as number | undefined,
  /** Each temp file's mode as it was opened and at each write. */
  modes: [] as { temp: string; mode: number }[],
}));

vi.mock("node:fs", async (importOriginal) => {
  const real = await importOriginal<RealFs>();
  const open = new Map<number, string>();
  const note = (fd: number) => {
    const temp = open.get(fd);
    if (temp !== undefined)
      disk.modes.push({ temp, mode: real.fstatSync(fd).mode & 0o7777 });
  };
  const wrapped = {
    ...real,
    openSync: ((p: string, ...rest: unknown[]) => {
      const fd = (real.openSync as (...a: unknown[]) => number)(p, ...rest);
      open.delete(fd);
      if (p.endsWith(".capdesk-tmp")) open.set(fd, path.basename(p));
      note(fd);
      return fd;
    }) as RealFs["openSync"],
    statSync: ((p: string, ...rest: unknown[]) => {
      const st = (real.statSync as (...a: unknown[]) => unknown)(p, ...rest);
      if (disk.gid !== undefined && st !== undefined)
        Object.assign(st as object, { gid: disk.gid });
      return st;
    }) as RealFs["statSync"],
    writeSync: ((fd: number, data: string | Uint8Array, from?: number) => {
      if (typeof data === "string") return real.writeSync(fd, data);
      const at = from ?? 0;
      note(fd);
      if (!open.get(fd)?.startsWith(`.${disk.file}.`))
        return real.writeSync(fd, data, at);
      const count = Math.min(data.length - at, disk.chunk, disk.room);
      if (count === 0 && disk.full === "throw")
        throw Object.assign(new Error("no space"), { code: "ENOSPC" });
      disk.room -= count;
      return real.writeSync(fd, data, at, count);
    }) as RealFs["writeSync"],
  };
  return { ...wrapped, default: wrapped };
});

const { adapterGenerate, readKit } =
  await import("../../../src/core/adapters/command.js");
const { applyChanges } = await import("../../../src/core/book/writer.js");
const { HOST, makeBook, NOW, snapshot } = await import("../../helpers/book.js");

const ctx = {
  command: "test write",
  profile: "interactive" as const,
  run: null,
  now: NOW,
  pid: process.pid,
  host: HOST,
};
const shipped = readKit(
  fileURLToPath(new URL("../../../kit/", import.meta.url)),
);
const OLD = "old\n".repeat(50);
const NEXT = "next line\n".repeat(50);
const OWNER = "owner line\n".repeat(200);

function write(root: string, text: string) {
  const bytes = new TextEncoder().encode(text);
  return applyChanges(root, ctx, () => new Map([["notes.txt", bytes]]));
}

function generate(root: string) {
  return adapterGenerate(
    root,
    "2026-11-28",
    { ...ctx, command: "adapter generate" },
    { harness: "claude-code", coreVersion: "1.0.0", kit: () => shipped },
  );
}

const text = (root: string, rel: string) =>
  readFileSync(path.join(root, rel), "utf8");
const mode = (root: string, rel: string) =>
  lstatSync(path.join(root, rel)).mode & 0o7777;
/** The modes the temp file of `rel` had, first to last. */
const tempModes = (rel: string) =>
  disk.modes.filter((m) => m.temp.startsWith(`.${rel}.`)).map((m) => m.mode);

function nothingLeft(root: string): void {
  const names = readdirSync(root, { recursive: true, encoding: "utf8" });
  expect(names.filter((n) => n.endsWith(".capdesk-tmp"))).toEqual([]);
  expect(existsSync(path.join(root, ".capdesk/lock"))).toBe(false);
}

beforeEach(() => {
  Object.assign(disk, {
    file: "",
    chunk: Infinity,
    room: Infinity,
    full: "throw",
    gid: undefined,
    modes: [],
  });
});

describe("F1: a write that takes only a part of the bytes", () => {
  it("is continued until the whole file is written", () => {
    const root = makeBook();
    Object.assign(disk, { file: "notes.txt", chunk: 7 });
    expect(write(root, NEXT).ok).toBe(true);
    expect(text(root, "notes.txt")).toBe(NEXT);
    nothingLeft(root);
  });

  it("is continued for the owner's AGENTS.md: no owner text is lost", () => {
    const root = makeBook();
    writeFileSync(path.join(root, "AGENTS.md"), OWNER);
    Object.assign(disk, { file: "AGENTS.md", chunk: 1000 });
    expect(generate(root).errors).toEqual([]);
    const after = text(root, "AGENTS.md");
    expect(after.startsWith(OWNER)).toBe(true);
    expect(after.endsWith("<!-- capdesk:end adapter -->\n")).toBe(true);
    nothingLeft(root);
  });

  it.each(["throw", "zero"] as const)(
    "that cannot finish (%s) throws, and the old file and the ledger stay",
    (full) => {
      const root = makeBook();
      expect(write(root, OLD).ok).toBe(true);
      const was = snapshot(root);
      Object.assign(disk, { file: "notes.txt", room: 100, full });
      expect(() => write(root, NEXT)).toThrow();
      expect(text(root, "notes.txt")).toBe(OLD);
      expect(snapshot(root)).toEqual(was);
      nothingLeft(root);
    },
  );

  it.each(["throw", "zero"] as const)(
    "that cannot finish the owner's AGENTS.md (%s) throws, the file stays, and the next run completes",
    (full) => {
      const root = makeBook();
      writeFileSync(path.join(root, "AGENTS.md"), OWNER);
      Object.assign(disk, { file: "AGENTS.md", room: 100, full });
      expect(() => generate(root)).toThrow();
      expect(text(root, "AGENTS.md")).toBe(OWNER);
      nothingLeft(root);
      disk.room = Infinity;
      expect(generate(root).errors).toEqual([]);
      expect(text(root, "AGENTS.md").startsWith(OWNER)).toBe(true);
    },
  );
});

describe("F2: a rewritten marker file keeps its mode", () => {
  it.each(["AGENTS.md", "CLAUDE.md"])(
    "%s at 0600 stays 0600, and its temp file is never wider",
    (rel) => {
      const root = makeBook();
      writeFileSync(path.join(root, rel), OWNER);
      chmodSync(path.join(root, rel), 0o600);
      expect(generate(root).errors).toEqual([]);
      expect(text(root, rel)).not.toBe(OWNER);
      expect(mode(root, rel)).toBe(0o600);
      const seen = tempModes(rel);
      expect(seen.length).toBeGreaterThan(1);
      expect(new Set(seen)).toEqual(new Set([0o600]));
    },
  );

  it("a mode the umask would cut is kept, from a temp file that starts private", () => {
    const root = makeBook();
    writeFileSync(path.join(root, "AGENTS.md"), OWNER);
    chmodSync(path.join(root, "AGENTS.md"), 0o666);
    expect(generate(root).errors).toEqual([]);
    expect(mode(root, "AGENTS.md")).toBe(0o666);
    expect(tempModes("AGENTS.md")[0]).toBe(0o600);
  });

  it("does not copy a set-user-ID bit, not even to the temp file (Security S-2)", () => {
    const root = makeBook();
    writeFileSync(path.join(root, "AGENTS.md"), OWNER);
    chmodSync(path.join(root, "AGENTS.md"), 0o4755);
    expect(mode(root, "AGENTS.md")).toBe(0o4755);
    expect(generate(root).errors).toEqual([]);
    expect(mode(root, "AGENTS.md")).toBe(0o755);
    expect(tempModes("AGENTS.md")).toContain(0o755);
    expect(disk.modes.filter((m) => (m.mode & 0o7000) !== 0)).toEqual([]);
  });

  it("drops the group bits when the file's group cannot be given", () => {
    const root = makeBook();
    writeFileSync(path.join(root, "AGENTS.md"), OWNER);
    chmodSync(path.join(root, "AGENTS.md"), 0o640);
    // A group this user is not in: the suite never runs as root (no-root.ts).
    disk.gid = Math.max(...(process.getgroups?.() ?? [0])) + 1;
    expect(generate(root).errors).toEqual([]);
    expect(mode(root, "AGENTS.md")).toBe(0o600);
  });

  it("a ledgered book file gets the default mode, as before", () => {
    const root = makeBook();
    expect(write(root, OLD).ok).toBe(true);
    const normal = mode(root, "notes.txt");
    chmodSync(path.join(root, "notes.txt"), 0o600);
    expect(write(root, NEXT).ok).toBe(true);
    expect(mode(root, "notes.txt")).toBe(normal);
  });
});
