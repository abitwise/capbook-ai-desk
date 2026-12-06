import {
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  statSync,
  writeFileSync,
} from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { run, type Io } from "../../../src/cli/main.js";
import { initBook } from "../../../src/core/book/init.js";
import { parseBook, stringifyBook } from "../../../src/core/model/yaml.js";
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

const LEDGERED = [
  ".capdesk/config.yaml",
  ".capdesk/state.yaml",
  ".gitattributes",
  ".gitignore",
  "instruments.yaml",
  "unknowns.yaml",
];
const DIRS = [
  ".capdesk/scratch",
  "imports/mappings",
  "policy",
  "positions",
  "prices",
  "reports",
  "runs",
];

describe("capdesk init (ADR-0006 layout, ADR-0020 config)", () => {
  it("criterion 1: creates every M0 path, the 4-key config, 1 ledger entry and 1 commit, exit 0", async () => {
    const dir = tempDir();
    const { code, body } = await init(dir);
    expect(code).toBe(0);
    expect(body.data).toEqual({ book: dir, dispatch: "auto" });
    for (const p of [...LEDGERED, ".capdesk/ledger.jsonl"]) {
      expect(statSync(path.join(dir, p)).isFile()).toBe(true);
    }
    for (const d of DIRS) {
      expect(statSync(path.join(dir, d)).isDirectory()).toBe(true);
    }
    expect(readFileSync(path.join(dir, ".gitattributes"), "utf8")).toBe(
      "* -text\n",
    );
    expect(readFileSync(path.join(dir, ".gitignore"), "utf8")).toBe(
      ".capdesk/scratch/\n.capdesk/lock\n",
    );
    const expected = {
      schema: 1,
      approval_mode: "chat",
      dispatch: "auto",
      git: { autocommit: true },
    };
    const config = readFileSync(path.join(dir, ".capdesk/config.yaml"), "utf8");
    expect(config).toBe(stringifyBook(expected));
    expect(parseBook(config)).toEqual({ ok: true, value: expected });
    expect(readFileSync(path.join(dir, ".capdesk/state.yaml"), "utf8")).toBe(
      stringifyBook({ policy: null, positions: null }),
    );
    const entries = ledger(dir);
    expect(entries).toHaveLength(1);
    expect(entries[0]).toMatchObject({
      seq: 1,
      prev: "0".repeat(64),
      command: "init",
      run: null,
      profile: "interactive",
      at: NOW,
    });
    expect(
      (entries[0]?.files as { path: string }[]).map((f) => f.path),
    ).toEqual(LEDGERED);
    expect(commitCount(dir)).toBe(1);
    expect(git(dir, "status", "--porcelain").trim()).toBe("");
    expect(existsSync(path.join(dir, ".capdesk/lock"))).toBe(false);
  });

  it("criterion 2: a non-empty dir gives INIT_TARGET_NOT_EMPTY with the sorted names in data only", async () => {
    const dir = tempDir();
    writeFileSync(path.join(dir, "notes.txt"), "n");
    writeFileSync(path.join(dir, "a.csv"), "a");
    mkdirSync(path.join(dir, ".git"));
    const before = snapshot(dir);
    const { code, body } = await init(dir);
    expect(code).toBe(2);
    expect(body.errors).toHaveLength(1);
    const [error] = body.errors;
    expect(error?.code).toBe("INIT_TARGET_NOT_EMPTY");
    expect(error?.message).toContain(dir);
    expect(error?.message).toContain("2");
    expect(error?.message).not.toContain("notes.txt");
    expect(error?.message).not.toContain("a.csv");
    expect(body.data.entries).toEqual(["a.csv", "notes.txt"]);
    expect(snapshot(dir)).toEqual(before);
    expect(readdirSync(path.join(dir, ".git"))).toEqual([]);

    const text = await run(["init", "--book", dir], io);
    expect(text.code).toBe(2);
    const lines = text.stderr.split("\n");
    const at = lines.findIndex((l) => l.includes("INIT_TARGET_NOT_EMPTY"));
    expect(lines.slice(at + 1).filter((l) => !l.startsWith("  hint:"))).toEqual(
      ["  entry: a.csv", "  entry: notes.txt", ""],
    );
    expect(text.stdout).toBe("");
  });

  it("criterion 9: --dispatch role-load is stored; --dispatch spawn refuses with the dir unchanged", async () => {
    const dir = tempDir();
    expect((await init(dir, "--dispatch", "role-load")).code).toBe(0);
    expect(
      parseBook(readFileSync(path.join(dir, ".capdesk/config.yaml"), "utf8")),
    ).toMatchObject({ value: { dispatch: "role-load" } });

    const other = tempDir();
    const { code, body } = await init(other, "--dispatch", "spawn");
    expect(code).toBe(2);
    expect(body.errors).toEqual([
      expect.objectContaining({
        code: "DISPATCH_SETTING_INVALID",
        field: "dispatch",
      }),
    ]);
    expect(readdirSync(other)).toEqual([]);
  });

  it("criterion 11: init in an existing book gives BOOK_EXISTS naming the dir, book unchanged", async () => {
    const dir = makeBook();
    const before = snapshot(dir);
    const { code, body } = await init(dir);
    expect(code).toBe(2);
    expect(body.errors).toEqual([
      expect.objectContaining({ code: "BOOK_EXISTS" }),
    ]);
    expect(body.errors[0]?.message).toContain(dir);
    expect(snapshot(dir)).toEqual(before);
  });

  it("accepts a dir holding only an empty git repository: exit 0, exactly 1 commit", async () => {
    const dir = tempDir();
    git(dir, "init", "-q");
    expect((await init(dir)).code).toBe(0);
    expect(commitCount(dir)).toBe(1);
  });

  it("gives byte-identical trees outside .git for the same now (NFR-01)", async () => {
    const a = tempDir();
    const b = tempDir();
    await init(a);
    await init(b);
    expect(snapshot(a).files).toEqual(snapshot(b).files);
  });

  it("criterion 5 (init): --profile readonly gives PROFILE_DENIED, the dir unchanged", async () => {
    const dir = tempDir();
    const { code, body } = await init(dir, "--profile", "readonly");
    expect(code).toBe(2);
    expect(body.errors).toEqual([
      expect.objectContaining({ code: "PROFILE_DENIED" }),
    ]);
    expect(readdirSync(dir)).toEqual([]);
  });

  it("checks in plan Q4 order: profile, dispatch, book exists, not empty", () => {
    const dir = makeBook();
    const base = {
      book: dir,
      now: NOW,
      pid: process.pid,
      host: HOST,
    };
    const code = (r: ReturnType<typeof initBook>) =>
      r.ok ? "ok" : r.errors[0].code;
    expect(
      code(initBook({ ...base, profile: "readonly", dispatch: "spawn" })),
    ).toBe("PROFILE_DENIED");
    expect(
      code(initBook({ ...base, profile: "interactive", dispatch: "spawn" })),
    ).toBe("DISPATCH_SETTING_INVALID");
    expect(
      code(initBook({ ...base, profile: "interactive", dispatch: undefined })),
    ).toBe("BOOK_EXISTS");
  });

  it("creates a missing target (plan Q5)", async () => {
    const dir = path.join(tempDir(), "new", "book");
    expect((await init(dir)).code).toBe(0);
    expect(ledger(dir)).toHaveLength(1);
  });

  it("refuses a target that is a file with INIT_TARGET_NOT_EMPTY and empty entries (plan Q5)", async () => {
    const file = path.join(tempDir(), "file");
    writeFileSync(file, "x");
    const { code, body } = await init(file);
    expect(code).toBe(2);
    expect(body.errors[0]?.code).toBe("INIT_TARGET_NOT_EMPTY");
    expect(body.data.entries).toEqual([]);
    expect(readFileSync(file, "utf8")).toBe("x");
  });
});

describe("capdesk init and a .git that is not a repository (re-plan F5)", () => {
  it("makes a repository inside an empty .git directory: exit 0, 1 commit, 1 entry", async () => {
    const dir = tempDir();
    mkdirSync(path.join(dir, ".git"));
    expect((await init(dir)).code).toBe(0);
    expect(git(dir, "rev-parse", "--is-inside-work-tree").trim()).toBe("true");
    expect(commitCount(dir)).toBe(1);
    expect(ledger(dir)).toHaveLength(1);
  });

  it("gives exit-1 GIT_FAILED for a .git file of garbage, no .capdesk/, and the same on a re-run", async () => {
    const dir = tempDir();
    writeFileSync(path.join(dir, ".git"), "garbage\n");
    for (let i = 0; i < 2; i++) {
      const { code, body } = await init(dir);
      expect(code).toBe(1);
      expect(body.errors).toEqual([
        expect.objectContaining({ code: "GIT_FAILED" }),
      ]);
      expect(existsSync(path.join(dir, ".capdesk"))).toBe(false);
    }
    expect(readFileSync(path.join(dir, ".git"), "utf8")).toBe("garbage\n");
  });
});

// QE gap 7 (ADR-0026 gf-arch21), pending the BA/PM scope reading. To accept a
// repository with history, drop this block and the history check in init.ts.
describe("criterion 15: init refuses a repository with history", () => {
  function repoWithCommit(): string {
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
    return dir;
  }

  const refs = (dir: string) => git(dir, "for-each-ref");

  it("refuses a repository with 1 commit: exit 2, INIT_TARGET_NOT_EMPTY, entries [], HEAD and refs unchanged", async () => {
    const dir = repoWithCommit();
    const head = git(dir, "rev-parse", "HEAD");
    const before = refs(dir);
    const { code, body } = await init(dir);
    expect(code).toBe(2);
    expect(body.errors).toEqual([
      expect.objectContaining({ code: "INIT_TARGET_NOT_EMPTY" }),
    ]);
    expect(body.errors[0]?.message).toContain(dir);
    expect(body.errors[0]?.message).toContain(
      "the git repository already has commits",
    );
    expect(body.data.entries).toEqual([]);
    expect(existsSync(path.join(dir, ".capdesk"))).toBe(false);
    expect(git(dir, "rev-parse", "HEAD")).toBe(head);
    expect(refs(dir)).toBe(before);
  });

  it("refuses an unborn orphan HEAD while another branch has a commit", async () => {
    const dir = repoWithCommit();
    git(dir, "checkout", "-q", "--orphan", "fresh");
    const before = refs(dir);
    const { code, body } = await init(dir);
    expect(code).toBe(2);
    expect(body.errors[0]?.code).toBe("INIT_TARGET_NOT_EMPTY");
    expect(existsSync(path.join(dir, ".capdesk"))).toBe(false);
    expect(refs(dir)).toBe(before);
  });

  it("gives one error naming both the entries and the history", async () => {
    const dir = repoWithCommit();
    writeFileSync(path.join(dir, "a.csv"), "x");
    const { body } = await init(dir);
    expect(body.errors).toHaveLength(1);
    expect(body.errors[0]?.message).toContain("1 entries found");
    expect(body.errors[0]?.message).toContain("already has commits");
    expect(body.data.entries).toEqual(["a.csv"]);
  });
});
