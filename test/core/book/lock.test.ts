import { spawn, spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { releaseLock, takeLock } from "../../../src/core/book/lock.js";
import { tempDir } from "../../helpers/book.js";

const HOST = "test-host";
const children: { kill(): void }[] = [];
afterEach(() => {
  for (const child of children.splice(0)) child.kill();
});

function bookDir(): string {
  const root = tempDir();
  mkdirSync(path.join(root, ".capdesk"));
  return root;
}

const lockFile = (root: string) => path.join(root, ".capdesk/lock");

/** The pid of a child process that has exited. */
function deadPid(): number {
  const result = spawnSync(process.execPath, ["-e", ""]);
  expect(result.pid).toBeGreaterThan(0);
  return result.pid;
}

describe("book lock (ADR-0004 step 2)", () => {
  it("creates the lock with canonical {host, pid} and releases it", () => {
    const root = bookDir();
    const result = takeLock(root, HOST, 4242);
    expect(result.ok).toBe(true);
    expect(readFileSync(lockFile(root), "utf8")).toBe(
      '{"host":"test-host","pid":4242}\n',
    );
    if (result.ok) releaseLock(result.lock);
    expect(existsSync(lockFile(root))).toBe(false);
  });

  it("refuses with BOOK_LOCKED while a live process on this host holds it, bytes untouched", () => {
    const root = bookDir();
    const child = spawn(process.execPath, [
      "-e",
      "setTimeout(() => {}, 60000)",
    ]);
    children.push(child);
    const held = `{"host":"test-host","pid":${String(child.pid)}}\n`;
    writeFileSync(lockFile(root), held);
    expect(takeLock(root, HOST, 1)).toMatchObject({
      ok: false,
      errors: [{ code: "BOOK_LOCKED" }],
    });
    expect(readFileSync(lockFile(root), "utf8")).toBe(held);
  });

  it("breaks a lock whose pid is dead on this host, with LOCK_BROKEN", () => {
    const root = bookDir();
    writeFileSync(
      lockFile(root),
      `{"host":"test-host","pid":${String(deadPid())}}\n`,
    );
    const result = takeLock(root, HOST, 4242);
    expect(result).toMatchObject({
      ok: true,
      warnings: [{ code: "LOCK_BROKEN" }],
    });
    expect(readFileSync(lockFile(root), "utf8")).toContain('"pid":4242');
  });

  it.each([
    [
      "another host with a dead pid",
      () => `{"host":"other-host","pid":${String(deadPid())}}\n`,
    ],
    ["garbage content", () => "not json"],
    ["an empty file", () => ""],
    [
      "a pid that is not a positive integer",
      () => '{"host":"test-host","pid":-1}\n',
    ],
  ])("refuses with BOOK_LOCKED for %s", (_, content) => {
    const root = bookDir();
    const before = content();
    writeFileSync(lockFile(root), before);
    expect(takeLock(root, HOST, 4242)).toMatchObject({
      ok: false,
      errors: [{ code: "BOOK_LOCKED" }],
    });
    expect(readFileSync(lockFile(root), "utf8")).toBe(before);
  });

  it("never echoes the holder's host", () => {
    const root = bookDir();
    writeFileSync(lockFile(root), '{"host":"evil-host","pid":1}\n');
    expect(JSON.stringify(takeLock(root, HOST, 4242))).not.toContain("evil");
  });

  it("leaves a lock it does not own on release", () => {
    const root = bookDir();
    const result = takeLock(root, HOST, 4242);
    if (!result.ok) throw new Error("lock not taken");
    writeFileSync(lockFile(root), "someone else\n");
    releaseLock(result.lock);
    expect(readFileSync(lockFile(root), "utf8")).toBe("someone else\n");
  });
});
