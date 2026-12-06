import { spawn, spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { afterEach, describe, expect, it } from "vitest";
import { bareSha256 } from "../../../src/core/book/ledger.js";
import { releaseLock, takeLock } from "../../../src/core/book/lock.js";
import { canonicalJson } from "../../../src/core/model/canonical.js";
import { ledger, makeBook, NOW, tempDir } from "../../helpers/book.js";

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
const guardFile = (root: string) => path.join(root, ".capdesk/lock.break");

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

  it("removes the break guard after breaking a stale lock", () => {
    const root = bookDir();
    writeFileSync(
      lockFile(root),
      `{"host":"test-host","pid":${String(deadPid())}}\n`,
    );
    expect(takeLock(root, HOST, 4242).ok).toBe(true);
    expect(existsSync(guardFile(root))).toBe(false);
  });

  it("criterion 20: a leftover break guard and a stale lock give BOOK_LOCKED naming the guard, both untouched", () => {
    const root = bookDir();
    const stale = `{"host":"test-host","pid":${String(deadPid())}}\n`;
    writeFileSync(lockFile(root), stale);
    writeFileSync(guardFile(root), "left by a crash\n");
    const result = takeLock(root, HOST, 4242);
    expect(result).toMatchObject({
      ok: false,
      errors: [{ code: "BOOK_LOCKED", file: ".capdesk/lock.break" }],
    });
    expect(result.ok ? "" : result.errors[0].hint).toContain(
      ".capdesk/lock.break",
    );
    expect(readFileSync(lockFile(root), "utf8")).toBe(stale);
    expect(readFileSync(guardFile(root), "utf8")).toBe("left by a crash\n");
  });

  it("takes a free lock even while a break guard is left over (one O_EXCL holder still)", () => {
    const root = bookDir();
    writeFileSync(guardFile(root), "left by a crash\n");
    expect(takeLock(root, HOST, 4242)).toMatchObject({
      ok: true,
      warnings: [],
    });
  });
});

const WRITER = pathToFileURL(path.resolve("dist/core/book/writer.js")).href;

/** One child process that waits until `at`, then writes race/f<i>; prints "ok" or the codes. */
function racer(root: string, i: number, at: number): Promise<string> {
  const source = [
    `import { applyChanges } from ${JSON.stringify(WRITER)};`,
    `while (Date.now() < ${String(at)}) {}`,
    `const r = applyChanges(${JSON.stringify(root)},`,
    `  { command: "race", profile: "interactive", run: null, now: ${JSON.stringify(NOW)}, pid: process.pid, host: ${JSON.stringify(HOST)} },`,
    `  () => new Map([[${JSON.stringify(`race/f${String(i)}`)}, new TextEncoder().encode("x")]]));`,
    `process.stdout.write(r.ok ? "ok" : r.errors.map((e) => e.code).join(","));`,
  ].join("\n");
  return new Promise((resolve) => {
    const child = spawn(
      process.execPath,
      ["--input-type=module", "-e", source],
      {
        stdio: ["ignore", "pipe", "pipe"],
      },
    );
    let out = "";
    child.stdout.on("data", (d: Buffer) => (out += d.toString()));
    child.stderr.on("data", (d: Buffer) => (out += d.toString()));
    child.on("close", () => {
      resolve(out);
    });
  });
}

describe("stale-lock break race (re-plan F3, built writer in dist/)", () => {
  it("2 processes breaking one stale lock, 30 rounds: 0 forks, 0 unexpected results", async () => {
    const dead = deadPid();
    const forks: number[] = [];
    const unexpected: string[] = [];
    for (let round = 0; round < 30; round++) {
      const root = makeBook();
      writeFileSync(
        lockFile(root),
        `{"host":"${HOST}","pid":${String(dead)}}\n`,
      );
      const at = Date.now() + 400;
      const outs = await Promise.all([racer(root, 0, at), racer(root, 1, at)]);
      unexpected.push(...outs.filter((o) => o !== "ok" && o !== "BOOK_LOCKED"));
      const entries = ledger(root);
      const intact = entries.every((e, i) => {
        const { hash, ...body } = e;
        return (
          bareSha256(canonicalJson(body)) === hash &&
          e.seq === i + 1 &&
          (i === 0 || e.prev === entries[i - 1]?.hash)
        );
      });
      const written = outs.filter((o) => o === "ok").length;
      if (!intact || entries.length !== 1 + written) forks.push(round);
      expect(existsSync(lockFile(root))).toBe(false);
      expect(existsSync(guardFile(root))).toBe(false);
    }
    expect({ forks, unexpected }).toEqual({ forks: [], unexpected: [] });
  }, 120000);
});
