// CAP-091 QE (ADR-0026 gf-arch55): edges of init's "cannot check the target
// directory" refusal that the dev file does not reach. Each case is red at the
// base (f77493e4) or on a named mutant of the change:
// - an errno other than EACCES (ENAMETOOLONG) is named and still refuses;
// - <dir> is the resolved --book path (relative, unnormalised, default);
// - text mode prints exactly one error and its hint, nothing else;
// - a non-empty target that cannot be checked lists no entries;
// - a target holding only .git, or a .git with history, never reaches git;
// - step 4 is lstat, not stat (a dangling .capdesk symlink is BOOK_EXISTS);
// - a book root that can be searched and written but not listed is BOOK_EXISTS;
// - DISPATCH_SETTING_INVALID still comes before the target check.
// Real kernel, through run(). The suite refuses to run as root
// (test/helpers/no-root.ts), so no skip; every mode is restored in afterEach.
import {
  chmodSync,
  lstatSync,
  mkdirSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { run, type Io } from "../../src/cli/main.js";
import { initBook } from "../../src/core/book/init.js";
import { git, HOST, NOW, tempDir } from "../helpers/book.js";
import { fullSnapshot } from "../helpers/doctor.js";

const HINT =
  "check that the directory can be read and searched, then run the command again";

function ioAt(cwd: string): Io {
  return { now: new Date(NOW), env: {}, cwd, host: HOST, pid: process.pid };
}

const chmodded: [string, number][] = [];

function restore(): void {
  for (const [dir, mode] of chmodded.splice(0).reverse()) chmodSync(dir, mode);
}

// Registered after the helpers' afterEach, so it runs first.
afterEach(restore);

function chmodDir(dir: string, mode: number): void {
  chmodded.push([dir, lstatSync(dir).mode & 0o7777]);
  chmodSync(dir, mode);
}

function emptyTarget(): { parent: string; dir: string } {
  const parent = tempDir();
  const dir = path.join(parent, "t");
  mkdirSync(dir);
  return { parent, dir };
}

function bookTarget(): { parent: string; dir: string } {
  const parent = tempDir();
  const dir = path.join(parent, "t");
  const made = initBook({
    book: dir,
    dispatch: undefined,
    profile: "interactive",
    now: NOW,
    pid: process.pid,
    host: HOST,
  });
  if (!made.ok) throw new Error(`initBook: ${made.errors[0].code}`);
  return { parent, dir };
}

interface Envelope {
  ok: boolean;
  command: string;
  errors: { code: string; message: string; hint?: string }[];
  warnings: unknown[];
  data: { entries?: string[] };
}

/**
 * Runs init in both forms with `args` from `cwd`, and asserts the gf-arch55
 * refusal for `dir` and `errno` exactly: JSON envelope, and text stderr as the
 * one error line plus its hint line, nothing else on either stream.
 */
async function expectCannotCheck(
  args: string[],
  cwd: string,
  dir: string,
  errno: string,
): Promise<void> {
  const message = `cannot check the target directory (${errno}): ${dir}`;
  const json = await run(["init", ...args, "--json"], ioAt(cwd));
  const text = await run(["init", ...args], ioAt(cwd));
  expect(json.code).toBe(2);
  const body = JSON.parse(json.stdout) as Envelope;
  expect(body.ok).toBe(false);
  expect(body.command).toBe("init");
  expect(body.errors).toEqual([
    { code: "INIT_TARGET_NOT_EMPTY", message, hint: HINT },
  ]);
  expect(body.warnings).toEqual([]);
  expect(body.data).toEqual({ entries: [] });
  expect(json.stderr).toBe("");
  expect(text.code).toBe(2);
  expect(text.stdout).toBe("");
  expect(text.stderr).toBe(
    `capdesk: INIT_TARGET_NOT_EMPTY: ${message}\n  hint: ${HINT}\n`,
  );
}

/**
 * A target under a new parent whose own path still stats as a directory, but
 * whose `<dir>/.capdesk` is longer than the platform's path limit, so lstat of it
 * fails with ENAMETOOLONG. Built by probing, not by a fixed PATH_MAX.
 */
function longTarget(): { parent: string; dir: string } {
  const parent = tempDir();
  let dir = parent;
  for (let step = 0; step < 200; step++) {
    try {
      lstatSync(path.join(dir, ".capdesk"));
    } catch (err) {
      if ((err as { code?: unknown }).code === "ENAMETOOLONG")
        return { parent, dir };
    }
    let n = 200;
    let made = false;
    while (n >= 1 && !made) {
      const child = path.join(dir, "d".repeat(n));
      try {
        mkdirSync(child);
        dir = child;
        made = true;
      } catch (err) {
        if ((err as { code?: unknown }).code !== "ENAMETOOLONG") throw err;
        n = Math.floor(n / 2);
      }
    }
    if (!made) break;
  }
  throw new Error("longTarget: no ENAMETOOLONG on <dir>/.capdesk");
}

describe("CAP-091 QE: the errno is the one the kernel gave", () => {
  it("a target whose .capdesk path is too long refuses with ENAMETOOLONG, nothing written", async () => {
    const { parent, dir } = longTarget();
    const before = fullSnapshot(parent);
    await expectCannotCheck(["--book", dir], "/", dir, "ENAMETOOLONG");
    expect(fullSnapshot(parent)).toEqual(before);
  });
});

describe("CAP-091 QE: <dir> is the resolved --book path", () => {
  it("a relative, an unnormalised and the default --book all name the resolved target", async () => {
    const { parent, dir } = emptyTarget();
    mkdirSync(path.join(parent, "x"));
    const before = fullSnapshot(parent);
    chmodDir(dir, 0o000);
    await expectCannotCheck(["--book", "t"], parent, dir, "EACCES");
    await expectCannotCheck(["--book", "./x/../t/"], parent, dir, "EACCES");
    await expectCannotCheck([], dir, dir, "EACCES");
    restore();
    expect(fullSnapshot(parent)).toEqual(before);
  });
});

describe("CAP-091 QE: a non-empty target that cannot be checked lists nothing", () => {
  it.each([
    ["000", 0o000],
    ["0100", 0o100],
    ["0300", 0o300],
    ["0600", 0o600],
    ["0644", 0o644],
  ] as const)("a non-empty directory at %s", async (_shown, mode) => {
    const { parent, dir } = emptyTarget();
    writeFileSync(path.join(dir, "a.txt"), "x");
    mkdirSync(path.join(dir, "sub"));
    const before = fullSnapshot(parent);
    chmodDir(dir, mode);
    await expectCannotCheck(["--book", dir], "/", dir, "EACCES");
    restore();
    expect(fullSnapshot(parent)).toEqual(before);
  });
});

describe("CAP-091 QE: git is never reached on the refusal", () => {
  it.each([
    ["0600", 0o600],
    ["0644", 0o644],
  ] as const)(
    "a target at %s holding only an empty .git/ is not GIT_FAILED",
    async (_shown, mode) => {
      const { parent, dir } = emptyTarget();
      mkdirSync(path.join(dir, ".git"));
      const before = fullSnapshot(parent);
      chmodDir(dir, mode);
      await expectCannotCheck(["--book", dir], "/", dir, "EACCES");
      restore();
      expect(fullSnapshot(parent)).toEqual(before);
    },
  );

  it("a target at 0100 holding a .git with history refuses at the listing, before the history check", async () => {
    const { parent, dir } = emptyTarget();
    git(dir, "init", "--quiet");
    git(
      dir,
      "-c",
      "user.name=qe",
      "-c",
      "user.email=qe@example.invalid",
      "-c",
      "commit.gpgsign=false",
      "commit",
      "--allow-empty",
      "--quiet",
      "-m",
      "x",
    );
    const before = fullSnapshot(parent);
    chmodDir(dir, 0o100);
    await expectCannotCheck(["--book", dir], "/", dir, "EACCES");
    restore();
    expect(fullSnapshot(parent)).toEqual(before);
  });
});

describe("CAP-091 QE: step 4 keeps BOOK_EXISTS where lstat of .capdesk succeeds", () => {
  it("a dangling .capdesk symlink is BOOK_EXISTS (lstat, not stat)", async () => {
    const { parent, dir } = emptyTarget();
    symlinkSync("missing", path.join(dir, ".capdesk"));
    const before = fullSnapshot(parent);
    const r = await run(["init", "--book", dir, "--json"], ioAt("/"));
    expect(r.code).toBe(2);
    const body = JSON.parse(r.stdout) as Envelope;
    expect(body.errors.map((e) => e.code)).toEqual(["BOOK_EXISTS"]);
    expect(fullSnapshot(parent)).toEqual(before);
  });

  it("a book root at 0300 (search and write, no read) is BOOK_EXISTS, nothing written", async () => {
    const { parent, dir } = bookTarget();
    const before = fullSnapshot(parent);
    chmodDir(dir, 0o300);
    const json = await run(["init", "--book", dir, "--json"], ioAt("/"));
    const text = await run(["init", "--book", dir], ioAt("/"));
    restore();
    expect(json.code).toBe(2);
    const body = JSON.parse(json.stdout) as Envelope;
    expect(body.errors.map((e) => e.code)).toEqual(["BOOK_EXISTS"]);
    expect(text.code).toBe(2);
    expect(text.stderr).toContain("capdesk: BOOK_EXISTS: ");
    expect(text.stderr).not.toContain("cannot check the target directory");
    expect(fullSnapshot(parent)).toEqual(before);
  });
});

describe("CAP-091 QE: the refusal order before the target check is kept", () => {
  it("--dispatch spawn on a target at 000 is DISPATCH_SETTING_INVALID", async () => {
    const { parent, dir } = emptyTarget();
    const before = fullSnapshot(parent);
    chmodDir(dir, 0o000);
    const r = await run(
      ["init", "--book", dir, "--dispatch", "spawn", "--json"],
      ioAt("/"),
    );
    restore();
    expect(r.code).toBe(2);
    const body = JSON.parse(r.stdout) as Envelope;
    expect(body.errors.map((e) => e.code)).toEqual([
      "DISPATCH_SETTING_INVALID",
    ]);
    expect(fullSnapshot(parent)).toEqual(before);
  });
});
