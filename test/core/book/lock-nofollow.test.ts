// CAP-064 T2 (N1): the lock is read by the book read and never through a link
// (ADR-0004 step 2, NFR-14). A lock that is not a regular file, or is larger
// than the bound, is a lock that is held: it is never broken and never removed.
//
// C4, C5 and C7 run in a child Node process against the built dist/ (built once
// by test/helpers/build-dist.ts). A read of a FIFO blocks the whole thread on
// code that follows the link, so a vitest timeout in-process could never fire:
// the parent kills the child with SIGKILL after 5 s and fails the test.
import { execFileSync, spawn, spawnSync } from "node:child_process";
import {
  closeSync,
  existsSync,
  lstatSync,
  openSync,
  readFileSync,
  readlinkSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { describe, expect, it } from "vitest";
import {
  applyChanges,
  type Build,
  type WriteContext,
} from "../../../src/core/book/writer.js";
import { HOST, makeBook, NOW, tempDir } from "../../helpers/book.js";

const ctx: WriteContext = {
  command: "test lock",
  profile: "interactive",
  run: null,
  now: NOW,
  pid: process.pid,
  host: HOST,
};
const writeA: Build = () =>
  new Map([["a.txt", new TextEncoder().encode("a\n")]]);

const lockPath = (root: string) => path.join(root, ".capdesk/lock");
const ledgerPath = (root: string) => path.join(root, ".capdesk/ledger.jsonl");
const dist = (rel: string) =>
  pathToFileURL(fileURLToPath(new URL(`../../../dist/${rel}`, import.meta.url)))
    .href;

/** The exact LOCKED error (ADR-0004; criterion 4 fixes the text). */
const LOCKED = {
  code: "BOOK_LOCKED",
  message: "the book is locked by another capdesk process",
  hint: "wait for it to finish, then run the command again",
};

const CHILD = `
const fs = await import("node:fs");
const root = process.env.C64_ROOT;
const ctx = {
  command: "test lock", profile: "interactive", run: null,
  now: process.env.C64_NOW, pid: process.pid, host: process.env.C64_HOST,
};
if (process.env.C64_MODE === "apply") {
  const { applyChanges } = await import(process.env.C64_WRITER);
  const result = applyChanges(root, ctx, () =>
    new Map([["a.txt", new TextEncoder().encode("a\\n")]]));
  process.stdout.write(JSON.stringify(result));
} else {
  const { takeLock, releaseLock } = await import(process.env.C64_LOCK);
  const taken = takeLock(root, ctx.host, ctx.pid);
  if (!taken.ok) throw new Error("takeLock refused");
  const file = root + "/.capdesk/lock";
  fs.unlinkSync(file);
  fs.symlinkSync(process.env.C64_TARGET, file);
  releaseLock(taken.lock);
  process.stdout.write(JSON.stringify({ released: true }));
}
`;

interface Child {
  timedOut: boolean;
  code: number | null;
  stdout: string;
  stderr: string;
}

/** Runs CHILD with a 5 s SIGKILL timer; stdin is a pipe the parent never writes to. */
function runChild(
  mode: "apply" | "release",
  root: string,
  target = "",
  stdin: "pipe" | number = "pipe",
): Promise<Child> {
  return new Promise((resolve, reject) => {
    const env: Record<string, string> = {
      NODE_NO_WARNINGS: "1",
      C64_MODE: mode,
      C64_ROOT: root,
      C64_NOW: NOW,
      C64_HOST: HOST,
      C64_TARGET: target,
      C64_WRITER: dist("core/book/writer.js"),
      C64_LOCK: dist("core/book/lock.js"),
    };
    if (process.env.PATH !== undefined) env.PATH = process.env.PATH;
    const child = spawn(
      process.execPath,
      ["--input-type=module", "-e", CHILD],
      { env, stdio: [stdin, "pipe", "pipe"] },
    );
    let stdout = "";
    let stderr = "";
    let timedOut = false;
    if (child.stdout === null || child.stderr === null) {
      child.kill("SIGKILL");
      reject(new Error("the child has no stdout or stderr pipe"));
      return;
    }
    child.stdout.setEncoding("utf8").on("data", (d: string) => (stdout += d));
    child.stderr.setEncoding("utf8").on("data", (d: string) => (stderr += d));
    const timer = setTimeout(() => {
      timedOut = true;
      child.kill("SIGKILL");
    }, 5000);
    child.on("error", (err) => {
      clearTimeout(timer);
      reject(err);
    });
    child.on("close", (code) => {
      clearTimeout(timer);
      resolve({ timedOut, code, stdout, stderr });
    });
  });
}

function mkfifo(dir: string): string {
  const fifo = path.join(dir, "fifo");
  execFileSync("mkfifo", [fifo]);
  return fifo;
}

/** A link to `target` as the book's lock. */
function linkLock(root: string, target: string): void {
  symlinkSync(target, lockPath(root));
}

function expectLinkInPlace(root: string, target: string): void {
  expect(lstatSync(lockPath(root)).isSymbolicLink()).toBe(true);
  expect(readlinkSync(lockPath(root))).toBe(target);
}

function deadPid(): number {
  const pid = spawnSync(process.execPath, ["-e", ""]).pid;
  return pid;
}

const stale = (pid: number) => `{"host":"${HOST}","pid":${String(pid)}}`;

const CHILD_TIMEOUT_MS = 15_000;

describe("CAP-064 T2: the lock is never read through a link", () => {
  it(
    "C4: a lock linked to a FIFO is held; no hang, nothing written, link kept",
    { timeout: CHILD_TIMEOUT_MS },
    async () => {
      const root = makeBook();
      const fifo = mkfifo(tempDir());
      linkLock(root, fifo);
      const ledger = readFileSync(ledgerPath(root));
      const ran = await runChild("apply", root);
      expect(ran.timedOut, "timed out").toBe(false);
      expect(ran.code, ran.stderr).toBe(0);
      const result = JSON.parse(ran.stdout) as {
        ok: boolean;
        errors: unknown[];
        warnings: unknown[];
      };
      expect(result.ok).toBe(false);
      expect(result.errors).toHaveLength(1);
      expect(result.errors[0]).toMatchObject(LOCKED);
      expect(result.warnings).toEqual([]);
      expect(readFileSync(ledgerPath(root)).equals(ledger)).toBe(true);
      expect(existsSync(path.join(root, "a.txt"))).toBe(false);
      expectLinkInPlace(root, fifo);
    },
  );

  // On Linux a "pipe" stdin is a socket pair, which open() refuses (ENXIO), so
  // code that follows the link survives it. The second row hands the child a
  // real pipe end (a FIFO the parent holds open for writing and never writes),
  // which blocks a read that follows the link.
  describe.each(["pipe", "fifo"] as const)(
    "C5: a lock linked to /dev/stdin, stdin a %s",
    (kind) => {
      it(
        "is held; no hang, nothing written, link kept",
        { timeout: CHILD_TIMEOUT_MS },
        async () => {
          const root = makeBook();
          linkLock(root, "/dev/stdin");
          const ledger = readFileSync(ledgerPath(root));
          let held: number | undefined;
          let ran: Child;
          try {
            if (kind === "fifo") held = openSync(mkfifo(tempDir()), "r+");
            ran = await runChild("apply", root, "", held ?? "pipe");
          } finally {
            if (held !== undefined) closeSync(held);
          }
          expect(ran.timedOut, "timed out").toBe(false);
          expect(ran.code, ran.stderr).toBe(0);
          const result = JSON.parse(ran.stdout) as {
            ok: boolean;
            errors: unknown[];
          };
          expect(result.ok).toBe(false);
          expect(result.errors).toHaveLength(1);
          expect(result.errors[0]).toMatchObject(LOCKED);
          expect(readFileSync(ledgerPath(root)).equals(ledger)).toBe(true);
          expectLinkInPlace(root, "/dev/stdin");
        },
      );
    },
  );

  it("C6: a lock linked to a stale-looking file is held, never broken, and not echoed", () => {
    const root = makeBook();
    const fake = path.join(tempDir(), "fake-lock");
    const content = `${stale(deadPid())}\n`;
    writeFileSync(fake, content);
    linkLock(root, fake);
    const ledger = readFileSync(ledgerPath(root));
    const result = applyChanges(root, ctx, writeA);
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.errors).toHaveLength(1);
    expect(result.errors[0]).toMatchObject(LOCKED);
    expect(result.warnings.map((w) => w.code)).not.toContain("LOCK_BROKEN");
    expectLinkInPlace(root, fake);
    expect(readFileSync(fake, "utf8")).toBe(content);
    const shown = JSON.stringify(result);
    expect(shown).not.toContain(fake);
    expect(shown).not.toContain(content.trim());
    expect(shown).not.toContain("fake-lock");
    expect(existsSync(path.join(root, ".capdesk/lock.break"))).toBe(false);
    expect(readFileSync(ledgerPath(root)).equals(ledger)).toBe(true);
    expect(existsSync(path.join(root, "a.txt"))).toBe(false);
  });

  it(
    "C7: releaseLock does not read or remove a lock swapped for a link to a FIFO",
    { timeout: CHILD_TIMEOUT_MS },
    async () => {
      const root = makeBook();
      const fifo = mkfifo(tempDir());
      const ran = await runChild("release", root, fifo);
      expect(ran.timedOut, "timed out").toBe(false);
      expect(ran.code, ran.stderr).toBe(0);
      expect(JSON.parse(ran.stdout)).toEqual({ released: true });
      expectLinkInPlace(root, fifo);
    },
  );

  it("bound row: a regular lock of 4097 bytes is held, never broken, byte-identical", () => {
    const root = makeBook();
    const head = stale(deadPid());
    const content = `${head}${" ".repeat(4096 - head.length)}\n`;
    expect(Buffer.byteLength(content)).toBe(4097);
    writeFileSync(lockPath(root), content);
    const result = applyChanges(root, ctx, writeA);
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.errors).toHaveLength(1);
    expect(result.errors[0]).toMatchObject(LOCKED);
    expect(result.warnings.map((w) => w.code)).not.toContain("LOCK_BROKEN");
    expect(readFileSync(lockPath(root), "utf8")).toBe(content);
    expect(existsSync(path.join(root, "a.txt"))).toBe(false);
  });

  it("bound row: a stale lock of exactly 4096 bytes is still judged and broken", () => {
    const root = makeBook();
    const head = stale(deadPid());
    const content = `${head}${" ".repeat(4095 - head.length)}\n`;
    expect(Buffer.byteLength(content)).toBe(4096);
    writeFileSync(lockPath(root), content);
    const result = applyChanges(root, ctx, writeA);
    expect(result).toMatchObject({
      ok: true,
      warnings: [{ code: "LOCK_BROKEN" }],
    });
    expect(existsSync(lockPath(root))).toBe(false);
  });
});
