// QE/E2E break tests for the guarded writer (CAP-007, subtask cap-007-qe):
// real concurrent processes on one lock, the whole hash chain after mixed
// writes, the partial git identity fallback, hooks never bypassed, and .git
// case spellings refused at the writer.
import { spawn } from "node:child_process";
import {
  chmodSync,
  existsSync,
  readFileSync,
  rmSync,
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

/** Every line re-hashes to its `hash`, `seq` counts from 1 and `prev` links. */
function chainProblems(root: string): string[] {
  const problems: string[] = [];
  ledger(root).forEach((entry, i, all) => {
    const { hash, ...body } = entry;
    if (bareSha256(canonicalJson(body)) !== hash) problems.push(`hash ${i}`);
    if (entry.seq !== i + 1) problems.push(`seq ${i}`);
    const prev = i === 0 ? "0".repeat(64) : all[i - 1]?.hash;
    if (entry.prev !== prev) problems.push(`prev ${i}`);
  });
  return problems;
}

function failingHook(root: string, name: string): string {
  const hook = path.join(root, ".git/hooks", name);
  writeFileSync(hook, "#!/bin/sh\nexit 1\n");
  chmodSync(hook, 0o755);
  return hook;
}

// The built writer, so each child is a separate process with its own pid.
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

describe("guarded writer, QE break tests", () => {
  it("criterion 6 under real concurrency: 6 processes at once give BOOK_LOCKED or one write each, chain intact, lock released", async () => {
    const root = makeBook();
    const at = Date.now() + 1000;
    const outs = await Promise.all(
      Array.from({ length: 6 }, (_, i) => racer(root, i, at)),
    );
    const written = outs.filter((o) => o === "ok").length;
    expect(outs.filter((o) => o !== "ok" && o !== "BOOK_LOCKED")).toEqual([]);
    expect(written).toBeGreaterThanOrEqual(1);
    expect(ledger(root)).toHaveLength(1 + written);
    expect(commitCount(root)).toBe(1 + written);
    expect(chainProblems(root)).toEqual([]);
    expect(existsSync(lockFile(root))).toBe(false);
  }, 30000);

  it("keeps the whole hash chain intact across writes, a failed commit and a delete", () => {
    const root = makeBook();
    expect(applyChanges(root, ctx, changes({ a: "1", b: "2" })).ok).toBe(true);
    const hook = failingHook(root, "pre-commit");
    expect(applyChanges(root, ctx, changes({ c: "3" }))).toMatchObject({
      ok: false,
      errors: [{ code: "GIT_FAILED" }],
    });
    rmSync(hook);
    expect(applyChanges(root, ctx, changes({ b: null })).ok).toBe(true);
    expect(ledger(root).map((e) => e.seq)).toEqual([1, 2, 3, 4]);
    expect(chainProblems(root)).toEqual([]);
    expect(git(root, "status", "--porcelain")).toBe("");
  });

  it.each([
    ["user.name", "Owner Example", "Owner Example <capdesk@localhost.invalid>"],
    ["user.email", "owner@example.invalid", "capdesk <owner@example.invalid>"],
  ])(
    "falls back only for the missing identity key when only %s is set",
    (key, value, author) => {
      const root = makeBook();
      git(root, "config", key, value);
      expect(applyChanges(root, ctx, changes({ a: "1" })).ok).toBe(true);
      expect(git(root, "log", "-1", "--format=%an <%ae>").trim()).toBe(author);
    },
  );

  it("never bypasses hooks: a pre-commit hook runs on every write", () => {
    const root = makeBook();
    const hook = path.join(root, ".git/hooks/pre-commit");
    const marker = path.join(root, ".git/qe-hook-ran");
    writeFileSync(hook, `#!/bin/sh\necho ran >> '${marker}'\nexit 0\n`);
    chmodSync(hook, 0o755);
    expect(applyChanges(root, ctx, changes({ a: "1" })).ok).toBe(true);
    expect(readFileSync(marker, "utf8")).toBe("ran\n");
  });

  it("gives GIT_FAILED for a failing commit-msg hook, ledger kept, lock released", () => {
    const root = makeBook();
    failingHook(root, "commit-msg");
    expect(applyChanges(root, ctx, changes({ a: "1" }))).toMatchObject({
      ok: false,
      errors: [{ code: "GIT_FAILED" }],
    });
    expect(ledger(root)).toHaveLength(2);
    expect(commitCount(root)).toBe(1);
    expect(existsSync(lockFile(root))).toBe(false);
  });

  it.each([".git/hooks/pre-commit", ".Git/hooks/pre-commit", ".GIT/config"])(
    "refuses %j at the writer with PATH_REFUSED, nothing written into .git",
    (p) => {
      const root = makeBook();
      const before = snapshot(root);
      const target = path.join(root, ".git", p.split("/").slice(1).join("/"));
      const old = existsSync(target) ? readFileSync(target) : undefined;
      expect(
        applyChanges(root, ctx, changes({ "ok.yaml": "1", [p]: "x" })),
      ).toMatchObject({
        ok: false,
        errors: [{ code: "PATH_REFUSED", file: p }],
      });
      expect(snapshot(root)).toEqual(before);
      expect(existsSync(target) ? readFileSync(target) : undefined).toEqual(
        old,
      );
      expect(existsSync(lockFile(root))).toBe(false);
    },
  );
});
