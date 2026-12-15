// CAP-091 (ADR-0026 gf-arch55): init names the errno when the target directory
// cannot be searched or read. Step 4 is decided by lstat of <dir>/.capdesk (a
// book gives BOOK_EXISTS; ENOENT and ENOTDIR go on; any other errno refuses) and
// step 5's listing failing refuses, both as one INIT_TARGET_NOT_EMPTY, exit 2,
// with an empty data.entries. Git is never reached. Real kernel, through run().
// The suite refuses to run as root (test/helpers/no-root.ts), so the chmod cases
// always run, with no skip; every mode is restored in afterEach.
import {
  chmodSync,
  existsSync,
  lstatSync,
  mkdirSync,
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

const io: Io = {
  now: new Date(NOW),
  env: {},
  cwd: "/",
  host: HOST,
  pid: process.pid,
};

/** Directories whose mode a test changed, with the mode they had; last set first. */
const chmodded: [string, number][] = [];

function restore(): void {
  for (const [dir, mode] of chmodded.splice(0).reverse()) chmodSync(dir, mode);
}

// Registered after the helpers' afterEach, so it runs first and the temp dirs
// can be removed.
afterEach(restore);

function chmodDir(dir: string, mode: number): void {
  chmodded.push([dir, lstatSync(dir).mode & 0o7777]);
  chmodSync(dir, mode);
}

/** A new temp parent holding one empty directory `t`; the target is `t`. */
function emptyTarget(): { parent: string; dir: string } {
  const parent = tempDir();
  const dir = path.join(parent, "t");
  mkdirSync(dir);
  return { parent, dir };
}

/** A new temp parent holding a book made by init at `t`. */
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
  errors: { code: string; message: string; hint?: string }[];
  data: { entries?: string[] };
}

/** Sets `dir` to `mode`, runs both forms in process: asserts the c1 result and that nothing changed. */
async function expectRefused(
  { parent, dir }: { parent: string; dir: string },
  mode: number,
  errno = "EACCES",
): Promise<void> {
  const before = fullSnapshot(parent);
  chmodDir(dir, mode);
  const message = `cannot check the target directory (${errno}): ${dir}`;
  const json = await run(["init", "--book", dir, "--json"], io);
  const text = await run(["init", "--book", dir], io);
  restore();
  expect(json.code).toBe(2);
  const body = JSON.parse(json.stdout) as Envelope;
  expect(body.ok).toBe(false);
  expect(body.errors).toEqual([
    { code: "INIT_TARGET_NOT_EMPTY", message, hint: HINT },
  ]);
  expect(body.data.entries).toEqual([]);
  expect(text.code).toBe(2);
  expect(text.stderr).toContain(`capdesk: INIT_TARGET_NOT_EMPTY: ${message}`);
  expect(text.stderr).toContain(HINT);
  expect(text.stderr).not.toContain("  entry:");
  for (const out of [json.stdout, json.stderr, text.stdout, text.stderr]) {
    expect(out).not.toContain("  stack:");
    expect(out).not.toContain("scandir");
    expect(out).not.toContain("GIT_FAILED");
    expect(out).not.toContain("make .git a git repository");
    expect(out).not.toContain("INTERNAL_ERROR");
  }
  expect(fullSnapshot(parent)).toEqual(before);
}

describe("CAP-091 c1: a target that cannot be searched or read", () => {
  it.each([
    ["000", 0o000],
    ["0100", 0o100],
  ] as const)("an empty directory at %s", async (_shown, mode) => {
    await expectRefused(emptyTarget(), mode);
  });

  it("an existing book whose root is at 000", async () => {
    await expectRefused(bookTarget(), 0o000);
  });

  it("an empty directory at 0300 (search, no read) refuses at the listing", async () => {
    await expectRefused(emptyTarget(), 0o300);
  });
});

describe("CAP-091 c2: an unsearchable empty target is not a git fault", () => {
  it.each([
    ["0644", 0o644],
    ["0600", 0o600],
  ] as const)("an empty directory at %s", async (_shown, mode) => {
    await expectRefused(emptyTarget(), mode);
  });
});

describe("CAP-091 c3: the other targets keep today's result", () => {
  const ok = async (dir: string) => {
    const r = await run(["init", "--book", dir, "--json"], io);
    expect(r.code, r.stdout).toBe(0);
  };

  it("a missing target, an empty directory and an empty git repository get a book", async () => {
    const parent = tempDir();
    const missing = path.join(parent, "missing");
    const empty = path.join(parent, "empty");
    const repo = path.join(parent, "repo");
    mkdirSync(empty);
    mkdirSync(repo);
    git(repo, "init", "--quiet");
    for (const dir of [missing, empty, repo]) {
      await ok(dir);
      expect(existsSync(path.join(dir, ".capdesk/ledger.jsonl"))).toBe(true);
    }
  });

  it("a directory holding .capdesk/ is BOOK_EXISTS", async () => {
    const { dir } = bookTarget();
    const r = await run(["init", "--book", dir, "--json"], io);
    expect(r.code).toBe(2);
    const body = JSON.parse(r.stdout) as Envelope;
    expect(body.errors.map((e) => e.code)).toEqual(["BOOK_EXISTS"]);
  });

  it("a non-empty directory is INIT_TARGET_NOT_EMPTY with its entries", async () => {
    const { dir } = emptyTarget();
    writeFileSync(path.join(dir, "b.txt"), "x");
    writeFileSync(path.join(dir, "a.txt"), "x");
    const r = await run(["init", "--book", dir, "--json"], io);
    expect(r.code).toBe(2);
    const body = JSON.parse(r.stdout) as Envelope;
    expect(body.errors.map((e) => e.code)).toEqual(["INIT_TARGET_NOT_EMPTY"]);
    expect(body.data.entries).toEqual(["a.txt", "b.txt"]);
  });

  it("an existing book whose root is at 0100 is still BOOK_EXISTS, nothing written", async () => {
    const { parent, dir } = bookTarget();
    const before = fullSnapshot(parent);
    chmodDir(dir, 0o100);
    const r = await run(["init", "--book", dir, "--json"], io);
    restore();
    expect(r.code).toBe(2);
    const body = JSON.parse(r.stdout) as Envelope;
    expect(body.errors.map((e) => e.code)).toEqual(["BOOK_EXISTS"]);
    expect(fullSnapshot(parent)).toEqual(before);
  });
});
