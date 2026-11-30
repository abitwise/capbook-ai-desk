import { spawn, spawnSync } from "node:child_process";
import {
  chmodSync,
  existsSync,
  mkdirSync,
  readFileSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { configYaml } from "../../../src/core/book/config.js";
import { bareSha256 } from "../../../src/core/book/ledger.js";
import {
  applyChanges,
  type Build,
  type WriteContext,
} from "../../../src/core/book/writer.js";
import { stringifyBook } from "../../../src/core/model/yaml.js";
import {
  commitCount,
  git,
  HOST,
  ledger,
  makeBook,
  NOW,
  recordHandEdit,
  snapshot,
  tempDir,
} from "../../helpers/book.js";

const children: { kill(): void }[] = [];
afterEach(() => {
  for (const child of children.splice(0)) child.kill();
});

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

const IMMUTABLE = "positions/0001-0123456789abcdef.yaml";
const lockFile = (root: string) => path.join(root, ".capdesk/lock");

/** Holds the lock with a live process on this host. */
function holdLock(root: string): void {
  const child = spawn(process.execPath, ["-e", "setTimeout(() => {}, 60000)"]);
  children.push(child);
  writeFileSync(
    lockFile(root),
    `{"host":"${HOST}","pid":${String(child.pid)}}\n`,
  );
}

/** Rewrites the config by hand (an out-of-band edit, as before CAP-009). */
function editConfig(root: string, value: unknown): void {
  writeFileSync(path.join(root, ".capdesk/config.yaml"), stringifyBook(value));
}

const validConfig = {
  schema: 1,
  approval_mode: "chat",
  dispatch: "auto",
  git: { autocommit: true },
};

describe("guarded writer (ADR-0004 steps 1-6)", () => {
  it("criterion 3: a 2-file write gives 1 entry with both sha256 and 1 commit", () => {
    const root = makeBook();
    const result = applyChanges(
      root,
      ctx,
      changes({ "notes/b.yaml": "b\n", "a.yaml": "a\n" }),
    );
    expect(result).toMatchObject({ ok: true, warnings: [] });
    const entries = ledger(root);
    expect(entries).toHaveLength(2);
    expect(entries[1]).toMatchObject({
      seq: 2,
      command: "test write",
      prev: entries[0]?.hash,
      run: null,
      profile: "interactive",
      at: NOW,
      files: ["a.yaml", "notes/b.yaml"].map((p) => ({
        op: "write",
        path: p,
        sha256: bareSha256(readFileSync(path.join(root, p))),
      })),
    });
    expect(commitCount(root)).toBe(2);
    expect(git(root, "log", "-1", "--format=%s").trim()).toBe(
      "capdesk: test write",
    );
    expect(
      git(
        root,
        "log",
        "-1",
        "--format=%(trailers:key=Capdesk-Ledger-Seq,valueonly)",
      ).trim(),
    ).toBe("2");
    expect(existsSync(lockFile(root))).toBe(false);
  });

  it("criterion 4: one immutable file rewritten gives exit-2 FILE_IMMUTABLE naming it, book unchanged", () => {
    const root = makeBook();
    applyChanges(root, ctx, changes({ [IMMUTABLE]: "v1\n" }));
    const before = snapshot(root);
    const result = applyChanges(
      root,
      ctx,
      changes({ "ok.yaml": "x\n", [IMMUTABLE]: "v2\n" }),
    );
    expect(result).toEqual({
      ok: false,
      errors: [
        expect.objectContaining({ code: "FILE_IMMUTABLE", file: IMMUTABLE }),
      ],
      warnings: [],
    });
    expect(snapshot(root)).toEqual(before);
  });

  it("criterion 4: a path fault and an immutability fault are listed together, sorted by file", () => {
    const root = makeBook();
    applyChanges(root, ctx, changes({ [IMMUTABLE]: "v1\n" }));
    const before = snapshot(root);
    const result = applyChanges(
      root,
      ctx,
      changes({ [IMMUTABLE]: null, "../x": "y", "ok.yaml": "z" }),
    );
    expect(result.ok ? [] : result.errors.map((e) => [e.code, e.file])).toEqual(
      [
        ["PATH_REFUSED", "../x"],
        ["FILE_IMMUTABLE", IMMUTABLE],
      ],
    );
    expect(snapshot(root)).toEqual(before);
  });

  it("lets identical bytes pass for an immutable file", () => {
    const root = makeBook();
    applyChanges(root, ctx, changes({ [IMMUTABLE]: "v1\n" }));
    expect(applyChanges(root, ctx, changes({ [IMMUTABLE]: "v1\n" })).ok).toBe(
      true,
    );
  });

  it("criterion 5 (core): readonly gives PROFILE_DENIED, book unchanged", () => {
    const root = makeBook();
    const before = snapshot(root);
    expect(
      applyChanges(root, { ...ctx, profile: "readonly" }, changes({ a: "1" })),
    ).toMatchObject({ ok: false, errors: [{ code: "PROFILE_DENIED" }] });
    expect(snapshot(root)).toEqual(before);
  });

  it("criterion 6: a held lock gives exit-1 BOOK_LOCKED, book unchanged", () => {
    const root = makeBook();
    holdLock(root);
    const before = snapshot(root);
    expect(applyChanges(root, ctx, changes({ a: "1" }))).toMatchObject({
      ok: false,
      errors: [{ code: "BOOK_LOCKED" }],
    });
    expect(snapshot(root)).toEqual(before);
  });

  it("breaks a stale lock with LOCK_BROKEN and writes", () => {
    const root = makeBook();
    const dead = spawnSync(process.execPath, ["-e", ""]).pid;
    writeFileSync(lockFile(root), `{"host":"${HOST}","pid":${String(dead)}}\n`);
    expect(applyChanges(root, ctx, changes({ a: "1" }))).toMatchObject({
      ok: true,
      warnings: [{ code: "LOCK_BROKEN" }],
    });
    expect(existsSync(lockFile(root))).toBe(false);
  });

  it("criterion 7: a failing commit hook gives exit-1 GIT_FAILED, files and ledger consistent, next write commits both", () => {
    const root = makeBook();
    const hook = path.join(root, ".git/hooks/pre-commit");
    writeFileSync(hook, "#!/bin/sh\nexit 1\n");
    chmodSync(hook, 0o755);
    const failed = applyChanges(root, ctx, changes({ "first.yaml": "1\n" }));
    expect(failed).toMatchObject({
      ok: false,
      errors: [{ code: "GIT_FAILED" }],
    });
    expect(readFileSync(path.join(root, "first.yaml"), "utf8")).toBe("1\n");
    expect(ledger(root)).toHaveLength(2);
    expect(commitCount(root)).toBe(1);
    expect(existsSync(lockFile(root))).toBe(false);
    rmSync(hook);
    expect(applyChanges(root, ctx, changes({ "second.yaml": "2\n" })).ok).toBe(
      true,
    );
    expect(commitCount(root)).toBe(2);
    expect(
      git(root, "show", "--name-only", "--format=", "HEAD")
        .split("\n")
        .filter(Boolean),
    ).toEqual([".capdesk/ledger.jsonl", "first.yaml", "second.yaml"]);
  });

  it("criterion 8: a path with .. or through a symlink out of the book gives exit 2, nothing written", () => {
    const root = makeBook();
    const outside = tempDir();
    symlinkSync(outside, path.join(root, "out"));
    const before = snapshot(root);
    for (const bad of ["../escape", "a/../../escape", "out/x"]) {
      expect(
        applyChanges(root, ctx, changes({ "ok.yaml": "1", [bad]: "2" })),
      ).toMatchObject({
        ok: false,
        errors: [{ code: "PATH_REFUSED", file: bad }],
      });
    }
    expect(snapshot(root)).toEqual(before);
    expect(snapshot(outside).files).toEqual({});
  });

  it("criterion 14: an unknown config key under readonly gives PROFILE_DENIED; with a held lock BOOK_LOCKED", () => {
    const root = makeBook();
    editConfig(root, { ...validConfig, harness: "x" });
    let before = snapshot(root);
    expect(
      applyChanges(root, { ...ctx, profile: "readonly" }, changes({ a: "1" })),
    ).toMatchObject({ ok: false, errors: [{ code: "PROFILE_DENIED" }] });
    expect(snapshot(root)).toEqual(before);
    holdLock(root);
    before = snapshot(root);
    expect(applyChanges(root, ctx, changes({ a: "1" }))).toMatchObject({
      ok: false,
      errors: [{ code: "BOOK_LOCKED" }],
    });
    expect(snapshot(root)).toEqual(before);
  });

  it("refuses an invalid config with CONFIG_INVALID before the change set is built", () => {
    const root = makeBook();
    editConfig(root, { ...validConfig, harness: "x" });
    // CAP-009 class A: the hand edit is recorded, so step 2a passes and the
    // config check under test runs.
    recordHandEdit(root, ".capdesk/config.yaml");
    const before = snapshot(root);
    let built = false;
    const result = applyChanges(root, ctx, () => {
      built = true;
      return new Map();
    });
    expect(result).toMatchObject({
      ok: false,
      errors: [{ code: "CONFIG_INVALID", field: "harness" }],
    });
    expect(built).toBe(false);
    expect(snapshot(root)).toEqual(before);
  });

  it("refuses with the builder's own errors, book unchanged", () => {
    const root = makeBook();
    const before = snapshot(root);
    const result = applyChanges(root, ctx, () => ({
      errors: [{ code: "ROW_DUPLICATE", message: "dup", line: 3 }],
    }));
    expect(result).toMatchObject({
      ok: false,
      errors: [{ code: "ROW_DUPLICATE" }],
    });
    expect(snapshot(root)).toEqual(before);
  });

  it("with git.autocommit false adds 1 entry and 0 commits", () => {
    const root = makeBook();
    const off = stringifyBook({ ...validConfig, git: { autocommit: false } });
    expect(
      applyChanges(root, ctx, changes({ ".capdesk/config.yaml": off })).ok,
    ).toBe(true);
    const commits = commitCount(root);
    expect(applyChanges(root, ctx, changes({ a: "1" })).ok).toBe(true);
    expect(ledger(root)).toHaveLength(3);
    expect(commitCount(root)).toBe(commits);
  });

  it("records a delete with sha256 null, removes and commits it", () => {
    const root = makeBook();
    applyChanges(root, ctx, changes({ gone: "1" }));
    expect(applyChanges(root, ctx, changes({ gone: null })).ok).toBe(true);
    expect(ledger(root).at(-1)?.files).toEqual([
      { op: "delete", path: "gone", sha256: null },
    ]);
    expect(existsSync(path.join(root, "gone"))).toBe(false);
    expect(git(root, "ls-files", "gone").trim()).toBe("");
  });

  it("releases the lock when the builder throws", () => {
    const root = makeBook();
    expect(() =>
      applyChanges(root, ctx, () => {
        throw new Error("builder bug");
      }),
    ).toThrow("builder bug");
    expect(existsSync(lockFile(root))).toBe(false);
  });

  it("throws on a torn ledger before writing anything, and releases the lock", () => {
    const root = makeBook();
    // CAP-009 class A: step 2a refuses a ledger torn before the write, so the
    // tear lands after step 2a (in the build), where the writer's own ledger
    // read must still throw. Only the tear changes the book.
    const ledgerFile = path.join(root, ".capdesk/ledger.jsonl");
    const before = snapshot(root);
    expect(() =>
      applyChanges(root, ctx, (config) => {
        writeFileSync(ledgerFile, '{"seq":1', { flag: "a" });
        return changes({ a: "1" })(config);
      }),
    ).toThrow();
    expect(snapshot(root)).toEqual({
      ...before,
      files: {
        ...before.files,
        ".capdesk/ledger.jsonl": bareSha256(readFileSync(ledgerFile)),
      },
    });
    expect(readFileSync(ledgerFile, "utf8").endsWith('{"seq":1')).toBe(true);
    expect(existsSync(lockFile(root))).toBe(false);
  });

  // Planned contract change (re-plan F4): this test made step 4 fail with a
  // directory as target, which step 3 now refuses; a read-only directory
  // makes step 4 fail instead.
  it("throws when a step 4 write fails, leaving no temp file and releasing the lock", () => {
    const root = makeBook();
    applyChanges(root, ctx, changes({ "ro/a": "1" }));
    chmodSync(path.join(root, "ro"), 0o555);
    try {
      expect(() => applyChanges(root, ctx, changes({ "ro/b": "2" }))).toThrow();
    } finally {
      chmodSync(path.join(root, "ro"), 0o755);
    }
    expect(
      existsSync(path.join(root, `ro/.b.${String(process.pid)}.capdesk-tmp`)),
    ).toBe(false);
    expect(existsSync(lockFile(root))).toBe(false);
  });

  it("refuses a path under an existing file before writing anything (re-plan F4)", () => {
    const root = makeBook();
    applyChanges(root, ctx, changes({ f: "1" }));
    const before = snapshot(root);
    expect(applyChanges(root, ctx, changes({ a: "1", "f/x": "2" }))).toEqual({
      ok: false,
      errors: [expect.objectContaining({ code: "PATH_REFUSED", file: "f/x" })],
      warnings: [],
    });
    expect(snapshot(root)).toEqual(before);
  });

  it.each([
    ["a delete", null],
    ["a write", "x"],
  ])("refuses %s whose target is a directory (re-plan F4)", (_, text) => {
    const root = makeBook();
    applyChanges(root, ctx, changes({ "d/inner": "1" }));
    const before = snapshot(root);
    expect(applyChanges(root, ctx, changes({ d: text }))).toMatchObject({
      ok: false,
      errors: [{ code: "PATH_REFUSED", file: "d" }],
    });
    expect(snapshot(root)).toEqual(before);
  });

  it("refuses a parent and its child in one change set, nothing written (re-plan F4)", () => {
    const root = makeBook();
    const before = snapshot(root);
    expect(
      applyChanges(root, ctx, changes({ a: "1", "a/b": "2" })),
    ).toMatchObject({
      ok: false,
      errors: [{ code: "PATH_REFUSED", file: "a/b" }],
    });
    expect(snapshot(root)).toEqual(before);
  });

  it("criterion 19: refuses a delete of a path that does not exist, book unchanged", () => {
    const root = makeBook();
    const before = snapshot(root);
    expect(applyChanges(root, ctx, changes({ never: null }))).toMatchObject({
      ok: false,
      errors: [{ code: "PATH_REFUSED", file: "never" }],
    });
    expect(snapshot(root)).toEqual(before);
  });

  it("removes a leftover temp file with its own name and writes (re-plan F4)", () => {
    const root = makeBook();
    const temp = path.join(root, `.t.${String(process.pid)}.capdesk-tmp`);
    writeFileSync(temp, "left over");
    expect(applyChanges(root, ctx, changes({ t: "1" })).ok).toBe(true);
    expect(ledger(root)).toHaveLength(2);
    expect(existsSync(temp)).toBe(false);
    expect(readFileSync(path.join(root, "t"), "utf8")).toBe("1");
  });

  it.each(["in/x", ".capdesk/scratch/x", "sub/.git/config"])(
    "criterion 18: refuses %j, book unchanged",
    (p) => {
      const root = makeBook();
      mkdirSync(path.join(root, "data"));
      symlinkSync(path.join(root, "data"), path.join(root, "in"));
      const before = snapshot(root);
      expect(applyChanges(root, ctx, changes({ [p]: "x" }))).toMatchObject({
        ok: false,
        errors: [{ code: "PATH_REFUSED", file: p }],
      });
      expect(snapshot(root)).toEqual(before);
    },
  );

  it.each([
    ".git./config",
    ".git /config",
    "git~1/config",
    "GIT~1/config",
    ".git::$INDEX_ALLOCATION/config",
    ".git:x",
    ".git. ./x",
    "sub/.git./config",
    "sub/git~1/config",
    `.g${String.fromCodePoint(0x200c)}it/config`,
    `.git${String.fromCodePoint(0xfeff)}/config`,
    `.capde${String.fromCodePoint(0x17f)}k/ledger.jsonl`,
    ".capdesk/lock.break/x",
    ".capdesk/ledger.jsonl/x",
    ".capdesk/lock/x",
    ".capdesk/scratch",
  ])(
    "Security R2: refuses %j, book unchanged, and the next clean write commits with status clean",
    (p) => {
      const root = makeBook();
      rmSync(path.join(root, ".capdesk/scratch"), {
        recursive: true,
        force: true,
      });
      const before = snapshot(root);
      expect(applyChanges(root, ctx, changes({ [p]: "x" }))).toMatchObject({
        ok: false,
        errors: [{ code: "PATH_REFUSED", file: p }],
      });
      expect(snapshot(root)).toEqual(before);
      expect(applyChanges(root, ctx, changes({ "notes/a.txt": "1" })).ok).toBe(
        true,
      );
      expect(git(root, "status", "--porcelain")).toBe("");
    },
  );

  it("criterion 18: commits a path that .git/info/exclude ignores, status clean", () => {
    const root = makeBook();
    writeFileSync(path.join(root, ".git/info/exclude"), "prices/\n");
    expect(
      applyChanges(root, ctx, changes({ "prices/2026-01-02.yaml": "1" })).ok,
    ).toBe(true);
    expect(
      git(root, "show", "--name-only", "--format=", "HEAD")
        .split("\n")
        .filter(Boolean),
    ).toContain("prices/2026-01-02.yaml");
    expect(git(root, "status", "--porcelain")).toBe("");
  });

  it("criterion 20: a leftover lock.break with a stale lock gives exit-1 BOOK_LOCKED, book unchanged", () => {
    const root = makeBook();
    const dead = spawnSync(process.execPath, ["-e", ""]).pid;
    writeFileSync(lockFile(root), `{"host":"${HOST}","pid":${String(dead)}}\n`);
    writeFileSync(path.join(root, ".capdesk/lock.break"), "x\n");
    const before = snapshot(root);
    expect(applyChanges(root, ctx, changes({ a: "1" }))).toMatchObject({
      ok: false,
      errors: [{ code: "BOOK_LOCKED", file: ".capdesk/lock.break" }],
    });
    expect(snapshot(root)).toEqual(before);
  });

  it("writes the config file init wrote unchanged when rewritten with the same dispatch", () => {
    const root = makeBook();
    expect(readFileSync(path.join(root, ".capdesk/config.yaml"), "utf8")).toBe(
      configYaml("auto"),
    );
  });
});
