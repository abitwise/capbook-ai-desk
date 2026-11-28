// QE/E2E failing cases for CAP-007 (subtask cap-007-qe). Each test is RED on
// 729369e for a product reason and stays red until the writer is fixed:
// criterion 7 for a delete, the .git and reserved-path rules through an
// in-book symlink, and the ADR-0004 step 2 lock while a stale lock is broken.
import { spawn, spawnSync } from "node:child_process";
import {
  chmodSync,
  existsSync,
  readFileSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { describe, expect, it } from "vitest";
import { bareSha256 } from "../../../src/core/book/ledger.js";
import {
  applyChanges,
  type Build,
  type WriteContext,
} from "../../../src/core/book/writer.js";
import { canonicalJson } from "../../../src/core/model/canonical.js";
import {
  commitCount,
  git,
  HOST,
  ledger,
  makeBook,
  NOW,
  snapshot,
} from "../../helpers/book.js";

const ctx: WriteContext = {
  command: "test write",
  profile: "interactive",
  run: null,
  now: NOW,
  pid: process.pid,
  host: HOST,
};
const bytes = (s: string) => new TextEncoder().encode(s);
const changes =
  (files: Record<string, string | null>): Build =>
  () =>
    new Map(
      Object.entries(files).map(([p, s]) => [p, s === null ? null : bytes(s)]),
    );
const lockFile = (root: string) => path.join(root, ".capdesk/lock");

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
    // A throw (INTERNAL_ERROR in the CLI) shows up as its first stderr line.
    child.stderr.on("data", (d: Buffer) => (out += d.toString()));
    child.on("close", () => {
      resolve(out);
    });
  });
}

describe("CAP-007 gaps found by QE (red until fixed)", () => {
  it("criterion 7 (a delete): a committed path deleted while the commit fails is committed by the next successful write", () => {
    const root = makeBook();
    expect(applyChanges(root, ctx, changes({ a: "1", b: "2" })).ok).toBe(true);
    const hook = path.join(root, ".git/hooks/pre-commit");
    writeFileSync(hook, "#!/bin/sh\nexit 1\n");
    chmodSync(hook, 0o755);
    expect(applyChanges(root, ctx, changes({ a: null }))).toMatchObject({
      ok: false,
      errors: [{ code: "GIT_FAILED" }],
    });
    rmSync(hook);
    expect(applyChanges(root, ctx, changes({ c: "3" })).ok).toBe(true);
    expect(commitCount(root)).toBe(3);
    expect(git(root, "ls-files").split("\n").filter(Boolean)).not.toContain(
      "a",
    );
    expect(git(root, "status", "--porcelain")).toBe("");
  });

  it("NFR-14 floor: a path through an in-book symlink to .git is refused, nothing written into .git", () => {
    const root = makeBook();
    symlinkSync(path.join(root, ".git"), path.join(root, "g"));
    const before = snapshot(root);
    expect(
      applyChanges(
        root,
        ctx,
        changes({ "g/hooks/pre-commit": "#!/bin/sh\nexit 0\n" }),
      ),
    ).toMatchObject({
      ok: false,
      errors: [{ code: "PATH_REFUSED", file: "g/hooks/pre-commit" }],
    });
    expect(existsSync(path.join(root, ".git/hooks/pre-commit"))).toBe(false);
    expect(snapshot(root)).toEqual(before);
  });

  it("reserved paths: the ledger reached through an in-book symlink to .capdesk is refused, ledger unchanged", () => {
    const root = makeBook();
    symlinkSync(path.join(root, ".capdesk"), path.join(root, "c"));
    const ledgerBytes = readFileSync(path.join(root, ".capdesk/ledger.jsonl"));
    expect(
      applyChanges(root, ctx, changes({ "c/ledger.jsonl": "junk\n" })),
    ).toMatchObject({
      ok: false,
      errors: [{ code: "PATH_REFUSED", file: "c/ledger.jsonl" }],
    });
    expect(readFileSync(path.join(root, ".capdesk/ledger.jsonl"))).toEqual(
      ledgerBytes,
    );
  });

  it("ADR-0004 step 2: 12 processes racing to break one stale lock never both write; the chain stays intact", async () => {
    const dead = spawnSync(process.execPath, ["-e", ""]).pid;
    for (let round = 0; round < 5; round++) {
      const root = makeBook();
      writeFileSync(
        lockFile(root),
        `{"host":"${HOST}","pid":${String(dead)}}\n`,
      );
      const at = Date.now() + 1500;
      const outs = await Promise.all(
        Array.from({ length: 12 }, (_, i) => racer(root, i, at)),
      );
      const written = outs.filter((o) => o === "ok").length;
      const entries = ledger(root);
      const chain = entries.map((e, i) => {
        const { hash, ...body } = e;
        return (
          bareSha256(canonicalJson(body)) === hash &&
          e.seq === i + 1 &&
          (i === 0 || e.prev === entries[i - 1]?.hash)
        );
      });
      expect({
        round,
        unexpected: outs.filter((o) => o !== "ok" && o !== "BOOK_LOCKED"),
        chain: chain.every(Boolean),
        entries: entries.length,
      }).toEqual({ round, unexpected: [], chain: true, entries: 1 + written });
      expect(existsSync(lockFile(root))).toBe(false);
    }
  }, 60000);
});
