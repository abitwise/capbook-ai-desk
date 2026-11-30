// QE re-review of the CAP-007 hand-off fix (ff1d081..a6b8fff), the Tech Lead's
// "For QE" list in note 2f04ef20: the config-is-a-directory refusal at the CLI,
// the O_NOFOLLOW ledger (H3) giving INTERNAL_ERROR exit 1 in the K4 race window,
// and the R2 fold refusing nothing a real book needs. Non-ASCII characters are
// built with String.fromCodePoint.
import {
  existsSync,
  mkdirSync,
  readFileSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { DEFAULT_COMMANDS, type CommandSpec } from "../../src/cli/commands.js";
import { run, type Io } from "../../src/cli/main.js";
import { readLedger } from "../../src/core/book/ledger.js";
import {
  applyChanges,
  type Build,
  type WriteContext,
} from "../../src/core/book/writer.js";
import { stringifyBook } from "../../src/core/model/yaml.js";
import { fail, succeed } from "../../src/core/result.js";
import {
  git,
  HOST,
  ledger,
  makeBook,
  NOW,
  snapshot,
  tempDir,
} from "../helpers/book.js";

const cp = (...points: number[]) => String.fromCodePoint(...points);

const io: Io = {
  now: new Date(NOW),
  env: {},
  cwd: "/",
  host: HOST,
  pid: process.pid,
};

const ctx: WriteContext = {
  command: "test write",
  profile: "interactive",
  run: null,
  now: NOW,
  pid: process.pid,
  host: HOST,
};
const changes =
  (files: Record<string, string>): Build =>
  () =>
    new Map(
      Object.entries(files).map(([p, s]) => [p, new TextEncoder().encode(s)]),
    );

const LEDGER = ".capdesk/ledger.jsonl";
const CONFIG = ".capdesk/config.yaml";
const LOCK = ".capdesk/lock";

/** Puts a symlink to an outside copy of the ledger where the ledger was (the K4 swap). */
function swapLedgerForSymlink(book: string): string {
  const victim = path.join(tempDir(), "victim.jsonl");
  writeFileSync(victim, readFileSync(path.join(book, LEDGER)));
  rmSync(path.join(book, LEDGER));
  symlinkSync(victim, path.join(book, LEDGER));
  return victim;
}

/** The handler's envelope; the CLI checks that `command` is the spec's name. */
const outcome = (
  name: string,
  asOf: string,
  result: ReturnType<typeof applyChanges>,
) =>
  result.ok
    ? succeed(name, asOf, { seq: result.entry.seq })
    : fail(name, asOf, result.errors);

/** Write command whose change-set builder swaps the ledger after the gate passed. */
const raceWrite: CommandSpec = {
  name: "race write",
  summary: "Test command: ledger swapped for a symlink after the gate",
  takesAsOf: false,
  opensBook: true,
  mutates: true,
  options: {},
  positionals: { min: 0, max: 0 },
  run: (args) =>
    outcome(
      "race write",
      args.asOf,
      applyChanges(args.book, ctx, (config) => {
        swapLedgerForSymlink(args.book);
        return changes({ "notes/a.txt": "1" })(config);
      }),
    ),
  text: () => "written\n",
};

/** Read command that reads the ledger after the gate passed and it was swapped. */
const raceRead: CommandSpec = {
  name: "race read",
  summary: "Test command: ledger swapped for a symlink, then read",
  takesAsOf: true,
  opensBook: true,
  mutates: false,
  options: {},
  positionals: { min: 0, max: 0 },
  run: (args) => {
    swapLedgerForSymlink(args.book);
    return succeed("race read", args.asOf, {
      entries: readLedger(args.book).length,
    });
  },
  text: () => "read\n",
};

/** Plain write and read commands, as in book.test.ts. */
const plainWrite: CommandSpec = {
  name: "plain write",
  summary: "Test command: writes notes/a.txt",
  takesAsOf: false,
  opensBook: true,
  mutates: true,
  options: {},
  positionals: { min: 0, max: 0 },
  run: (args) =>
    outcome(
      "plain write",
      args.asOf,
      applyChanges(args.book, ctx, changes({ "notes/a.txt": "1" })),
    ),
  text: () => "written\n",
};
const plainRead: CommandSpec = {
  name: "plain read",
  summary: "Test command: reaches its handler only past the gate",
  takesAsOf: true,
  opensBook: true,
  mutates: false,
  options: {},
  positionals: { min: 0, max: 0 },
  run: (args) => succeed("plain read", args.asOf, { figures: 42 }),
  text: () => "read\n",
};

const REGISTRY = [
  ...DEFAULT_COMMANDS,
  raceWrite,
  raceRead,
  plainWrite,
  plainRead,
];

interface Envelope {
  ok: boolean;
  errors: { code: string; message: string; field?: string; file?: string }[];
}

async function runJson(argv: string[]) {
  const result = await run([...argv, "--json"], io, REGISTRY);
  return {
    code: result.code,
    out: result.stdout + result.stderr,
    body: JSON.parse(result.stdout) as Envelope,
  };
}

const validConfig = {
  schema: 1,
  approval_mode: "chat",
  dispatch: "auto",
  git: { autocommit: true },
};

describe("QE3: a config that is not a regular file, at the CLI (H2)", () => {
  const notRegular = {
    code: "CONFIG_INVALID",
    file: CONFIG,
    message: "the config file is not a regular file",
  };
  // CAP-009 class A: a write meets step 2a first, which refuses the
  // not-regular ledgered config under the lock (ADR-0011 gf-arch52 Q1). A
  // directory or a symlink cannot be recorded, so the write asserts that
  // refusal; the config check's own text stays pinned by the read above.
  const pending = {
    code: "FILE_MODIFIED",
    file: CONFIG,
    message: "the ledgered path is not a regular file",
  };

  it("read: a config path that is a directory gives exit 2 CONFIG_INVALID naming the file, no field, book unchanged", async () => {
    const root = makeBook();
    rmSync(path.join(root, CONFIG));
    mkdirSync(path.join(root, CONFIG));
    const before = snapshot(root);
    const { code, body, out } = await runJson([
      "plain",
      "read",
      "--book",
      root,
    ]);
    expect(code).toBe(2);
    expect(body.errors).toEqual([expect.objectContaining(notRegular)]);
    expect(body.errors[0]).not.toHaveProperty("field");
    expect(out).not.toContain("INTERNAL_ERROR");
    expect(snapshot(root)).toEqual(before);
  });

  it("write: a config path that is a directory gives exit 2 CONFIG_INVALID under the lock, lock released, book unchanged", async () => {
    const root = makeBook();
    rmSync(path.join(root, CONFIG));
    mkdirSync(path.join(root, CONFIG));
    const before = snapshot(root);
    const { code, body } = await runJson(["plain", "write", "--book", root]);
    expect(code).toBe(2);
    expect(body.errors).toEqual([expect.objectContaining(pending)]);
    expect(existsSync(path.join(root, LOCK))).toBe(false);
    expect(snapshot(root)).toEqual(before);
  });

  it("write: a config that is a symlink to an outside file gives exit 2 CONFIG_INVALID without its keys, book unchanged", async () => {
    const root = makeBook();
    const outside = path.join(tempDir(), "config.yaml");
    writeFileSync(outside, stringifyBook({ ...validConfig, qe3_key: "x" }));
    rmSync(path.join(root, CONFIG));
    symlinkSync(outside, path.join(root, CONFIG));
    const before = snapshot(root);
    const { code, body, out } = await runJson([
      "plain",
      "write",
      "--book",
      root,
    ]);
    expect(code).toBe(2);
    expect(body.errors).toEqual([expect.objectContaining(pending)]);
    expect(out).not.toContain("qe3_key");
    expect(existsSync(path.join(root, LOCK))).toBe(false);
    expect(snapshot(root)).toEqual(before);
  });
});

describe("QE3: ledger swapped for a symlink after the gate (H3, K4 window)", () => {
  it("write: INTERNAL_ERROR exit 1 naming ELOOP, no file written, lock released", async () => {
    const root = makeBook();
    const { code, body, out } = await runJson([
      "race",
      "write",
      "--book",
      root,
    ]);
    expect(code).toBe(1);
    expect(body.errors.map((e) => e.code)).toEqual(["INTERNAL_ERROR"]);
    expect(out).toContain("ELOOP");
    expect(existsSync(path.join(root, "notes/a.txt"))).toBe(false);
    expect(existsSync(path.join(root, LOCK))).toBe(false);
  });

  it("write: the outside ledger copy keeps its bytes, its path is not echoed, and the next write is ok", async () => {
    const root = makeBook();
    const original = readFileSync(path.join(root, LEDGER));
    let victim = "";
    const spec: CommandSpec = {
      ...raceWrite,
      name: "race write2",
      run: (args) =>
        outcome(
          "race write2",
          args.asOf,
          applyChanges(args.book, ctx, (config) => {
            victim = swapLedgerForSymlink(args.book);
            return changes({ "notes/a.txt": "1" })(config);
          }),
        ),
    };
    const result = await run(["race", "write2", "--book", root, "--json"], io, [
      ...REGISTRY,
      spec,
    ]);
    expect(result.code).toBe(1);
    expect(readFileSync(victim)).toEqual(original);
    expect(result.stdout + result.stderr).not.toContain(victim);
    // Put a real ledger back: the book is not jammed.
    rmSync(path.join(root, LEDGER));
    writeFileSync(path.join(root, LEDGER), original);
    const next = await runJson(["plain", "write", "--book", root]);
    expect(next.code).toBe(0);
    expect(ledger(root)).toHaveLength(2);
    expect(git(root, "status", "--porcelain")).toBe("");
  });

  it("read: a ledger read through a swapped symlink gives INTERNAL_ERROR exit 1", async () => {
    const root = makeBook();
    const { code, body } = await runJson(["race", "read", "--book", root]);
    expect(code).toBe(1);
    expect(body.errors.map((e) => e.code)).toEqual(["INTERNAL_ERROR"]);
  });
});

describe("QE3: the R2 fold refuses nothing a real book needs", () => {
  it.each([
    [".capdesk/lock:x", "an NTFS stream of the lock"],
    [".capdesk/scratch.", "a trailing-dot alias of scratch"],
    [".capdesk/ledger.jsonl.", "a trailing-dot alias of the ledger"],
    [".capdesk/lock. ", "a trailing dot-space alias of the lock"],
  ])("refuses %j (%s) as reserved, book unchanged", (p) => {
    const root = makeBook();
    const before = snapshot(root);
    expect(applyChanges(root, ctx, changes({ [p]: "x" }))).toMatchObject({
      ok: false,
      errors: [
        {
          code: "PATH_REFUSED",
          file: p,
          message: "path refused: path reserved for the writer",
        },
      ],
    });
    expect(snapshot(root)).toEqual(before);
  });

  it("refuses a dotless-i .git as inside .git, book unchanged", () => {
    const root = makeBook();
    const p = `.g${cp(0x131)}t/config`;
    const before = snapshot(root);
    expect(applyChanges(root, ctx, changes({ [p]: "x" }))).toMatchObject({
      ok: false,
      errors: [{ code: "PATH_REFUSED", file: p }],
    });
    expect(snapshot(root)).toEqual(before);
  });

  // Real names that hold a colon, a trailing dot, a dotless i, a ZWNJ, a ZWJ,
  // a bidi mark, a long s or a Kelvin sign, plus near misses of every reserved
  // name. Each is written under its own spelling, logged and committed.
  const allowed: [string, string][] = [
    ["notes/10:30.md", "colon in a note name"],
    ["notes/meeting 10:30:00.md", "two colons"],
    ["notes/v2.", "trailing dot outside .capdesk"],
    [`notes/k${cp(0x131)}rm${cp(0x131)}z${cp(0x131)}.md`, "Turkish dotless i"],
    [`notes/${cp(0x131)}git.md`, "dotless i near git"],
    [
      `notes/${cp(0x645, 0x6cc, 0x200c, 0x62e, 0x648, 0x627, 0x647, 0x645)}.md`,
      "Persian word with ZWNJ",
    ],
    [`notes/${cp(0x1f469, 0x200d, 0x1f4bb)}.md`, "emoji ZWJ sequence"],
    [`notes/${cp(0x5e9, 0x5dc, 0x5d5, 0x5dd, 0x200f)}.md`, "Hebrew with RLM"],
    [`notes/stra${cp(0xdf)}e.md`, "sharp s"],
    [`notes/${cp(0x17f)}ection.md`, "long s"],
    [`notes/${cp(0x212a)}elvin.md`, "Kelvin sign"],
    [".gitignore", ".gitignore at the root"],
    [".gitattributes", ".gitattributes at the root"],
    ["docs/.github/x.md", ".github"],
    ["a/.git~1/x", ".git~1 is not git~1"],
    ["a/.git.bak/x", ".git.bak"],
    ["a/git~1x/y", "git~1x"],
    [CONFIG, "the config file"],
    [".capdesk/state.yaml", "the state file"],
    [".capdesk/locks/x", "locks"],
    [".capdesk/lock.d/x", "lock.d"],
    [".capdesk/ledger.jsonl.bak", "a ledger backup name"],
    [".capdesk/scratch-notes.md", "scratch-notes"],
    ["capdesk/lock", "no leading dot"],
    ["notes/.capdesk/ledger.jsonl", "a nested .capdesk"],
    ["notes/.capdesk/lock/x", "a nested .capdesk lock"],
  ];

  it.each(allowed)(
    "allows %j (%s): written under its own spelling, logged, status clean",
    (p) => {
      const root = makeBook();
      const result = applyChanges(root, ctx, changes({ [p]: "qe3" }));
      expect(result.ok).toBe(true);
      expect(readFileSync(path.join(root, p), "utf8")).toBe("qe3");
      const files = (ledger(root).at(-1)?.files ?? []) as { path: string }[];
      expect(files.map((f) => f.path)).toEqual([p]);
      expect(git(root, "status", "--porcelain")).toBe("");
    },
  );
});
