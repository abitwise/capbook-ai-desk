// QE re-review tests for CAP-007 (subtask cap-007-qe2). They pin the parts of
// criteria 1, 15, 16 and 17 that the earlier tests left unasserted, and try to
// break the gf-arch21 path rules with case and Unicode spellings. Non-ASCII
// characters are built with String.fromCodePoint, never typed as escapes.
import { spawnSync } from "node:child_process";
import {
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  rmdirSync,
  statSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { run, type Io } from "../../../src/cli/main.js";
import { bareSha256 } from "../../../src/core/book/ledger.js";
import { pathProblems } from "../../../src/core/book/paths.js";
import {
  applyChanges,
  type Build,
  type WriteContext,
} from "../../../src/core/book/writer.js";
import { parseBook } from "../../../src/core/model/yaml.js";
import {
  commitCount,
  git,
  HOST,
  ledger,
  makeBook,
  NOW,
  snapshot,
  tempDir,
} from "../../helpers/book.js";

const io: Io = {
  now: new Date(NOW),
  env: {},
  cwd: "/",
  host: HOST,
  pid: process.pid,
};

interface Envelope {
  ok: boolean;
  data: Record<string, unknown>;
  errors: { code: string; message: string; field?: string }[];
}

async function init(dir: string, ...extra: string[]) {
  const result = await run(["init", "--book", dir, "--json", ...extra], io);
  return { code: result.code, body: JSON.parse(result.stdout) as Envelope };
}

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
const cp = (...points: number[]) => String.fromCodePoint(...points);

const LEDGERED = [
  ".capdesk/config.yaml",
  ".capdesk/state.yaml",
  ".gitattributes",
  ".gitignore",
  "instruments.yaml",
  "unknowns.yaml",
];
const EMPTY_DIRS = [
  "policy",
  "positions",
  "imports/mappings",
  "prices",
  "reports",
  "runs",
  ".capdesk/scratch",
];

/** Every criterion 1 assertion on a book made by init. */
function expectCriterion1Book(dir: string, dispatch = "auto"): void {
  for (const d of EMPTY_DIRS) {
    expect(statSync(path.join(dir, d)).isDirectory()).toBe(true);
    expect(readdirSync(path.join(dir, d))).toEqual([]);
  }
  for (const p of ["strategy.md", "policy.yaml", ".capdesk/install.json"]) {
    expect(existsSync(path.join(dir, p))).toBe(false);
  }
  const yaml = (p: string) =>
    parseBook(readFileSync(path.join(dir, p), "utf8"));
  expect(yaml("instruments.yaml")).toEqual({ ok: true, value: [] });
  expect(yaml("unknowns.yaml")).toEqual({ ok: true, value: [] });
  expect(yaml(".capdesk/state.yaml")).toEqual({
    ok: true,
    value: { policy: null, positions: null },
  });
  expect(yaml(".capdesk/config.yaml")).toEqual({
    ok: true,
    value: {
      schema: 1,
      approval_mode: "chat",
      dispatch,
      git: { autocommit: true },
    },
  });
  const entries = ledger(dir);
  expect(entries).toHaveLength(1);
  expect(entries[0]).toMatchObject({ seq: 1, prev: "0".repeat(64) });
  // The entry lists exactly the 6 files, each with the hash of its bytes on disk.
  expect(entries[0]?.files).toEqual(
    LEDGERED.map((p) => ({
      op: "write",
      path: p,
      sha256: bareSha256(readFileSync(path.join(dir, p))),
    })),
  );
  expect(commitCount(dir)).toBe(1);
  // The genesis commit holds the ledger and the 6 files, nothing else.
  expect(
    git(dir, "ls-tree", "-r", "--name-only", "HEAD")
      .split("\n")
      .filter(Boolean),
  ).toEqual([...LEDGERED, ".capdesk/ledger.jsonl"].sort());
}

describe("CAP-007 criteria, QE re-review", () => {
  it("criterion 1: the empty dirs are empty, the absent files are absent, the lists are empty and the entry hashes match", async () => {
    const dir = tempDir();
    expect((await init(dir)).code).toBe(0);
    expectCriterion1Book(dir);
  });

  it("criterion 15: an orphan HEAD gives exactly 1 error, entries [], and leaves HEAD and refs as they were", async () => {
    const dir = tempDir();
    git(dir, "init", "-q");
    git(
      dir,
      "-c",
      "user.name=t",
      "-c",
      "user.email=t@t.invalid",
      "commit",
      "-q",
      "--allow-empty",
      "-m",
      "owner",
    );
    git(dir, "checkout", "-q", "--orphan", "fresh");
    const refs = git(dir, "for-each-ref");
    const { code, body } = await init(dir);
    expect(code).toBe(2);
    expect(body.errors).toHaveLength(1);
    expect(body.errors[0]?.code).toBe("INIT_TARGET_NOT_EMPTY");
    expect(body.errors[0]?.message).toContain(dir);
    expect(body.data.entries).toEqual([]);
    expect(existsSync(path.join(dir, ".capdesk"))).toBe(false);
    expect(git(dir, "symbolic-ref", "HEAD").trim()).toBe("refs/heads/fresh");
    expect(git(dir, "for-each-ref")).toBe(refs);
  });

  it("criterion 15: a detached HEAD with no ref left is history (HEAD resolves)", async () => {
    const dir = tempDir();
    git(dir, "init", "-q", "-b", "main");
    git(
      dir,
      "-c",
      "user.name=t",
      "-c",
      "user.email=t@t.invalid",
      "commit",
      "-q",
      "--allow-empty",
      "-m",
      "owner",
    );
    const head = git(dir, "rev-parse", "HEAD");
    git(dir, "checkout", "-q", "--detach");
    git(dir, "update-ref", "-d", "refs/heads/main");
    expect(git(dir, "for-each-ref")).toBe("");
    const { code, body } = await init(dir);
    expect(code).toBe(2);
    expect(body.errors).toHaveLength(1);
    expect(body.errors[0]?.code).toBe("INIT_TARGET_NOT_EMPTY");
    expect(body.data.entries).toEqual([]);
    expect(existsSync(path.join(dir, ".capdesk"))).toBe(false);
    expect(git(dir, "rev-parse", "HEAD")).toBe(head);
  });

  it("criterion 15: a ref with no commit on HEAD's branch is history (a tag)", async () => {
    const dir = tempDir();
    git(dir, "init", "-q");
    const blob = spawnSync("git", ["-C", dir, "hash-object", "-w", "--stdin"], {
      input: "b",
      encoding: "utf8",
    }).stdout.trim();
    git(dir, "tag", "t", blob);
    const { code, body } = await init(dir);
    expect(code).toBe(2);
    expect(body.errors).toEqual([
      expect.objectContaining({ code: "INIT_TARGET_NOT_EMPTY" }),
    ]);
    expect(existsSync(path.join(dir, ".capdesk"))).toBe(false);
  });

  it("criterion 16: a missing target under a missing parent: exit 0, both dirs made, the book is as criterion 1 says", async () => {
    const parent = path.join(tempDir(), "missing-parent");
    const dir = path.join(parent, "book");
    const { code, body } = await init(dir);
    expect(code).toBe(0);
    expect(body.data).toEqual({ book: dir, dispatch: "auto" });
    expect(statSync(parent).isDirectory()).toBe(true);
    expect(statSync(dir).isDirectory()).toBe(true);
    expectCriterion1Book(dir);
  });

  it("criterion 16: a regular file as target: exactly 1 error naming the path, entries [], bytes identical", async () => {
    const file = path.join(tempDir(), "target.bin");
    const content = Buffer.from([0, 1, 2, 255, 10, 13]);
    writeFileSync(file, content);
    const { code, body } = await init(file);
    expect(code).toBe(2);
    expect(body.errors).toHaveLength(1);
    expect(body.errors[0]?.code).toBe("INIT_TARGET_NOT_EMPTY");
    expect(body.errors[0]?.message).toContain(file);
    expect(body.data.entries).toEqual([]);
    expect(Buffer.compare(readFileSync(file), content)).toBe(0);
    expect(existsSync(`${file}/.capdesk`)).toBe(false);
  });

  it("criterion 17: init --dispatch spawn in an existing book gives DISPATCH_SETTING_INVALID, not BOOK_EXISTS, book unchanged", async () => {
    const dir = makeBook();
    const before = snapshot(dir);
    const { code, body } = await init(dir, "--dispatch", "spawn");
    expect(code).toBe(2);
    expect(body.errors).toEqual([
      expect.objectContaining({
        code: "DISPATCH_SETTING_INVALID",
        field: "dispatch",
      }),
    ]);
    expect(snapshot(dir)).toEqual(before);
  });

  it("criterion 17: init --profile readonly --dispatch spawn in an empty dir gives PROFILE_DENIED, dir unchanged", async () => {
    const dir = tempDir();
    const { code, body } = await init(
      dir,
      "--profile",
      "readonly",
      "--dispatch",
      "spawn",
    );
    expect(code).toBe(2);
    expect(body.errors).toEqual([
      expect.objectContaining({ code: "PROFILE_DENIED" }),
    ]);
    expect(readdirSync(dir)).toEqual([]);
  });
});

describe("gf-arch21 path rules a-c, QE break attempts (all refused)", () => {
  it.each([
    // rule a, any segment, any letter case
    "SUB/.Git/HOOKS/pre-commit",
    "a/b/c/.gIT",
    "deep/.GIT/objects/x",
    // rule c and item 4, any letter case
    ".CAPDESK/Lock.Break",
    ".Capdesk/SCRATCH/x",
    ".capdesk/scratch/deeper/x",
    ".CapDesk/Ledger.JSONL",
    // KELVIN SIGN lower-cases to k: refused, the safe direction on a case-folding disk
    `.capdes${cp(0x212a)}/ledger.jsonl`,
  ])("refuses %j through the writer, book unchanged", (p) => {
    const root = makeBook();
    const before = snapshot(root);
    expect(applyChanges(root, ctx, changes({ [p]: "x" }))).toMatchObject({
      ok: false,
      errors: [{ code: "PATH_REFUSED", file: p }],
    });
    expect(snapshot(root)).toEqual(before);
  });

  it("rule b: refuses a symlink at the deepest existing ancestor with missing segments after it", () => {
    const root = makeBook();
    mkdirSync(path.join(root, "data"));
    symlinkSync(path.join(root, "data"), path.join(root, "in"));
    const before = snapshot(root);
    expect(
      applyChanges(root, ctx, changes({ "in/new/deeper/x": "x" })),
    ).toMatchObject({
      ok: false,
      errors: [{ code: "PATH_REFUSED", file: "in/new/deeper/x" }],
    });
    expect(existsSync(path.join(root, "data/new"))).toBe(false);
    expect(snapshot(root)).toEqual(before);
  });

  it("rule b: refuses a relative symlink to .git, and a delete through it, nothing touched in .git", () => {
    const root = makeBook();
    symlinkSync(".git", path.join(root, "g"));
    const config = readFileSync(path.join(root, ".git/config"));
    const before = snapshot(root);
    const result = applyChanges(
      root,
      ctx,
      changes({ "g/config": null, "g/hooks/post-commit": "#!/bin/sh\n" }),
    );
    expect(result).toMatchObject({
      ok: false,
      errors: [
        { code: "PATH_REFUSED", file: "g/config" },
        { code: "PATH_REFUSED", file: "g/hooks/post-commit" },
      ],
    });
    expect(
      Buffer.compare(readFileSync(path.join(root, ".git/config")), config),
    ).toBe(0);
    expect(existsSync(path.join(root, ".git/hooks/post-commit"))).toBe(false);
    expect(snapshot(root)).toEqual(before);
  });

  it("rule b: a symlinked .capdesk/scratch is refused by spelling first, and the target dir stays empty", () => {
    const root = makeBook();
    const outside = tempDir();
    const scratch = path.join(root, ".capdesk/scratch");
    rmdirSync(scratch);
    symlinkSync(outside, scratch);
    expect(pathProblems(root, [".capdesk/scratch/x"])).toEqual([
      expect.objectContaining({
        code: "PATH_REFUSED",
        message: "path refused: path reserved for the writer",
      }),
    ]);
    expect(readdirSync(outside)).toEqual([]);
  });

  it("allows names that only look like .git or the reserved paths (no false refusal)", () => {
    const root = makeBook();
    expect(
      pathProblems(root, [
        ".gitkeep",
        "a/.git-x/y",
        "a/x.git",
        ".capdesk/lock.breaker",
        ".capdesk/scratchpad/x",
        "capdesk/scratch/x",
      ]),
    ).toEqual([]);
  });
});
