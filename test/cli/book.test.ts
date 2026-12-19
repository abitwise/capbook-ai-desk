// The CLI book gate (CAP-007, ADR-0026 refusal order): NOT_A_BOOK, then
// PROFILE_DENIED for a mutating command, then the config check for a read,
// all before any handler. Registry-driven, so later commands join automatically.
import { spawn } from "node:child_process";
import {
  cpSync,
  mkdirSync,
  renameSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { DEFAULT_COMMANDS, type CommandSpec } from "../../src/cli/commands.js";
import { run, type Io } from "../../src/cli/main.js";
import { applyChanges } from "../../src/core/book/writer.js";
import { stringifyBook } from "../../src/core/model/yaml.js";
import { fail, succeed } from "../../src/core/result.js";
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
} from "../helpers/book.js";

const io: Io = {
  now: new Date(NOW),
  env: {},
  cwd: "/",
  host: HOST,
  pid: process.pid,
};

const children: { kill(): void }[] = [];
afterEach(() => {
  for (const child of children.splice(0)) child.kill();
});

/** Test-only write command: writes <path> and <path>.copy holding --content. */
const testWrite: CommandSpec = {
  name: "test write",
  summary: "Test command that writes 2 files",
  takesAsOf: false,
  opensBook: true,
  mutates: true,
  options: { content: { type: "string" } },
  requiredFlags: ["content"],
  positionals: { min: 1, max: 1 },
  run: (args) => {
    const [p = ""] = args.positionals;
    const bytes = new TextEncoder().encode(String(args.flags.content));
    const result = applyChanges(
      args.book,
      {
        command: "test write",
        profile: args.profile,
        run: null,
        now: args.now,
        pid: args.pid,
        host: args.host,
      },
      () =>
        new Map([
          [p, bytes],
          [`${p}.copy`, bytes],
        ]),
    );
    return result.ok
      ? succeed(
          "test write",
          args.asOf,
          { seq: result.entry.seq },
          result.warnings,
        )
      : {
          ...fail("test write", args.asOf, result.errors),
          warnings: result.warnings,
        };
  },
  text: () => "written\n",
};

/** Test-only read command: reaches its handler only past the gate. */
const testRead: CommandSpec = {
  name: "test read",
  summary: "Test command that reads the book",
  takesAsOf: true,
  opensBook: true,
  mutates: false,
  options: {},
  positionals: { min: 0, max: 0 },
  run: (args) => succeed("test read", args.asOf, { figures: 42 }),
  text: () => "read\n",
};

const REGISTRY = [...DEFAULT_COMMANDS, testWrite, testRead];

interface Envelope {
  ok: boolean;
  data: Record<string, unknown>;
  errors: { code: string; message: string; field?: string; file?: string }[];
}

async function runJson(argv: string[]) {
  const result = await run([...argv, "--json"], io, REGISTRY);
  return { code: result.code, body: JSON.parse(result.stdout) as Envelope };
}

/** A value the step 1 check of each required flag accepts (CAP-021: --date, --currency). */
const FLAG_VALUE: Record<string, string> = {
  date: "2026-11-27",
  currency: "EUR",
  workflow: "status",
  harness: "claude-code",
};

/** Flags a command requires on some forms only (CAP-017: --expect-head on the positions import apply). */
const FORM_FLAGS: Record<string, string[]> = {
  "positions import": ["--expect-head", "none"],
  context: ["--run", "0001-status"],
};

/** argv for a spec: its words, `--<flag> <valid value>` per required flag, its form flags, `x` per required positional. */
function argvFor(spec: CommandSpec, book: string): string[] {
  return [
    ...spec.name.split(" "),
    ...(spec.requiredFlags ?? []).flatMap((f) => [
      `--${f}`,
      FLAG_VALUE[f] ?? "x",
    ]),
    ...(FORM_FLAGS[spec.name] ?? []),
    ...Array<string>(spec.positionals.min).fill("x"),
    "--book",
    book,
  ];
}

const opensBook = REGISTRY.filter((s) => s.opensBook);
const mutates = REGISTRY.filter((s) => s.mutates);

function editConfig(root: string, text: string | null): void {
  const file = path.join(root, ".capdesk/config.yaml");
  if (text === null) rmSync(file);
  else writeFileSync(file, text);
}

const validConfig = {
  schema: 1,
  approval_mode: "chat",
  dispatch: "auto",
  git: { autocommit: true },
};

function holdLock(root: string): void {
  const child = spawn(process.execPath, ["-e", "setTimeout(() => {}, 60000)"]);
  children.push(child);
  writeFileSync(
    path.join(root, ".capdesk/lock"),
    `{"host":"${HOST}","pid":${String(child.pid)}}\n`,
  );
}

describe("book gate (ADR-0026 refusal order)", () => {
  it("registers init as mutating and not opening a book, and lists it in --help", async () => {
    // CAP-010: policy set's mutates is a predicate, true without --dry-run.
    expect(
      DEFAULT_COMMANDS.map((s) => [
        s.name,
        s.opensBook,
        typeof s.mutates === "function"
          ? [s.mutates({}), s.mutates({ "dry-run": true })]
          : s.mutates,
      ]),
    ).toEqual([
      ["init", false, true],
      ["doctor", true, false],
      ["positions diff", true, false],
      ["ledger adopt", true, true],
      ["policy validate", true, false],
      ["policy show", true, false],
      ["policy set", true, [true, false]],
      ["instruments set", true, [true, false]],
      ["prices set", true, true],
      ["positions import", true, [true, false]],
      ["compute", true, false],
      ["render weights", true, false],
      ["render drift", true, false],
      ["render cash-buckets", true, false],
      ["render caps", true, false],
      ["render concentration", true, false],
      ["render coverage", true, false],
      ["render unknowns", true, false],
      ["render changes", true, false],
      ["render stale", true, false],
      ["render inbox", true, false],
      ["run start", true, true],
      ["run finish", true, true],
      ["run abandon", true, true],
      ["run status", true, false],
      ["context", true, [false, false]],
      ["show", true, false],
      ["adapter generate", true, true],
    ]);
    expect((await run(["--help"], io)).stdout).toContain("init");
  });

  it("criterion 12: every opensBook command at a non-book dir and a missing path gives NOT_A_BOOK naming the dir", async () => {
    expect(opensBook.length).toBeGreaterThan(0);
    const nonBook = tempDir();
    const missing = path.join(tempDir(), "missing");
    for (const spec of opensBook) {
      for (const dir of [nonBook, missing]) {
        const { code, body } = await runJson(argvFor(spec, dir));
        expect({
          name: spec.name,
          code,
          codes: body.errors.map((e) => e.code),
        }).toEqual({ name: spec.name, code: 2, codes: ["NOT_A_BOOK"] });
        expect(body.errors[0]?.message).toContain(dir);
      }
    }
    expect(snapshot(nonBook).files).toEqual({});
  });

  it("criterion 12: --profile readonly on a mutating command at a non-book gives NOT_A_BOOK, not PROFILE_DENIED", async () => {
    const nonBook = tempDir();
    for (const spec of mutates.filter((s) => s.opensBook)) {
      const { body } = await runJson([
        ...argvFor(spec, nonBook),
        "--profile",
        "readonly",
      ]);
      expect(body.errors.map((e) => e.code)).toEqual(["NOT_A_BOOK"]);
    }
  });

  it("criterion 12: --version and --help at a non-book exit 0", async () => {
    const nonBook = tempDir();
    for (const flag of ["--version", "--help"]) {
      expect((await run([flag, "--book", nonBook], io, REGISTRY)).code).toBe(0);
    }
  });

  it("criterion 5: every mutating command with --profile readonly on a book gives PROFILE_DENIED, book unchanged", async () => {
    expect(mutates.map((s) => s.name)).toEqual([
      "init",
      "ledger adopt",
      "policy set",
      "instruments set",
      "prices set",
      "positions import",
      "run start",
      "run finish",
      "run abandon",
      "context",
      "adapter generate",
      "test write",
    ]);
    for (const spec of mutates) {
      const root = makeBook();
      const before = snapshot(root);
      const { code, body } = await runJson([
        ...argvFor(spec, root),
        "--profile",
        "readonly",
      ]);
      expect({
        name: spec.name,
        code,
        codes: body.errors.map((e) => e.code),
      }).toEqual({ name: spec.name, code: 2, codes: ["PROFILE_DENIED"] });
      expect(snapshot(root)).toEqual(before);
    }
  }, 15_000);

  it("keeps usage checks before NOT_A_BOOK", async () => {
    const { body } = await runJson(["test", "write", "x", "--book", tempDir()]);
    expect(body.errors.map((e) => e.code)).toEqual(["FLAG_MISSING"]);
  });

  it("criterion 3 (CLI): the test write command adds 1 entry listing both files and 1 commit", async () => {
    const root = makeBook();
    const { code, body } = await runJson([
      "test",
      "write",
      "notes/a.txt",
      "--content",
      "hello",
      "--book",
      root,
    ]);
    expect(code).toBe(0);
    expect(body.data).toEqual({ seq: 2 });
    expect(ledger(root)).toHaveLength(2);
    expect(
      (ledger(root)[1]?.files as { path: string }[]).map((f) => f.path),
    ).toEqual(["notes/a.txt", "notes/a.txt.copy"]);
    expect(commitCount(root)).toBe(2);
    expect(git(root, "log", "-1", "--format=%B")).toBe(
      "capdesk: test write\n\nCapdesk-Ledger-Seq: 2\n\n",
    );
  });

  it.each([
    ["an extra key harness", { ...validConfig, harness: "x" }, "harness"],
    [
      "no git key",
      { schema: 1, approval_mode: "chat", dispatch: "auto" },
      "git",
    ],
  ])(
    "criterion 10: a config with %s refuses a read and a write with CONFIG_INVALID naming the field",
    async (_, config, field) => {
      for (const argv of [
        (root: string) => ["test", "read", "--book", root],
        (root: string) => [
          "test",
          "write",
          "f",
          "--content",
          "x",
          "--book",
          root,
        ],
      ]) {
        const root = makeBook();
        editConfig(root, stringifyBook(config));
        // CAP-009 class A: the hand edit is recorded, so step 2a passes and
        // the config check under test runs.
        recordHandEdit(root, ".capdesk/config.yaml");
        const before = snapshot(root);
        const { code, body } = await runJson(argv(root));
        expect(code).toBe(2);
        expect(body.errors).toEqual([
          expect.objectContaining({
            code: "CONFIG_INVALID",
            file: ".capdesk/config.yaml",
            field,
          }),
        ]);
        expect(snapshot(root)).toEqual(before);
      }
    },
  );

  it.each([
    ["is not parseable YAML", "schema: [\n"],
    ["was deleted", null],
  ])(
    "criterion 13: a read on a book whose config %s gives exactly 1 CONFIG_INVALID with file, no field, no data",
    async (_, text) => {
      const root = makeBook();
      editConfig(root, text);
      const before = snapshot(root);
      const { code, body } = await runJson(["test", "read", "--book", root]);
      expect(code).toBe(2);
      expect(body.errors).toHaveLength(1);
      expect(body.errors[0]).toMatchObject({
        code: "CONFIG_INVALID",
        file: ".capdesk/config.yaml",
      });
      expect(body.errors[0]).not.toHaveProperty("field");
      expect(body.data).toEqual({});
      expect(snapshot(root)).toEqual(before);
    },
  );

  it("criterion 6 (CLI): a held lock gives exit 1 BOOK_LOCKED", async () => {
    const root = makeBook();
    holdLock(root);
    const { code, body } = await runJson([
      "test",
      "write",
      "f",
      "--content",
      "x",
      "--book",
      root,
    ]);
    expect(code).toBe(1);
    expect(body.errors.map((e) => e.code)).toEqual(["BOOK_LOCKED"]);
  });

  it("criterion 14: an unknown config key gives PROFILE_DENIED under readonly and BOOK_LOCKED under a held lock", async () => {
    const root = makeBook();
    editConfig(root, stringifyBook({ ...validConfig, harness: "x" }));
    const write = ["test", "write", "f", "--content", "x", "--book", root];
    const before = snapshot(root);
    const denied = await runJson([...write, "--profile", "readonly"]);
    expect([denied.code, denied.body.errors.map((e) => e.code)]).toEqual([
      2,
      ["PROFILE_DENIED"],
    ]);
    expect(snapshot(root)).toEqual(before);
    holdLock(root);
    const locked = await runJson(write);
    expect([locked.code, locked.body.errors.map((e) => e.code)]).toEqual([
      1,
      ["BOOK_LOCKED"],
    ]);
  });

  it("writes refusal lines only in text mode", async () => {
    const dir = tempDir();
    writeFileSync(path.join(dir, "x.txt"), "x");
    const json = await run(["init", "--book", dir, "--json"], io, REGISTRY);
    expect(json.stderr).toBe("");
    const text = await run(["init", "--book", dir], io, REGISTRY);
    expect(text.stderr.endsWith("x.txt\n")).toBe(true);
  });

  it("gives INTERNAL_ERROR when refusalText returns no string", async () => {
    const odd: CommandSpec = {
      ...testRead,
      name: "odd",
      opensBook: false,
      run: (args) =>
        fail("odd", args.asOf, [{ code: "ROW_DUPLICATE", message: "dup" }]),
      refusalText: (() => 7) as unknown as CommandSpec["text"],
    };
    const result = await run(["odd"], io, [odd]);
    expect(result.code).toBe(1);
    expect(result.stderr).toContain("INTERNAL_ERROR");
  });
});

// Security R1 (NFR-14, CAP-007 hand-off H1 and H2): the book gate reads
// `.capdesk` and the ledger with lstat, and the config is never followed
// through a symlink. The book root itself may be a symlink.
describe("book gate: symlinked fixed paths (NFR-14)", () => {
  const SMUGGLED = "smuggled_outside_key";
  const writeArgv = (book: string) => [
    "test",
    "write",
    "f",
    "--content",
    "x",
    "--book",
    book,
  ];
  const readArgv = (book: string) => ["test", "read", "--book", book];

  it("refuses a write when .capdesk is a symlink to a directory inside the book, book unchanged", async () => {
    const root = makeBook();
    renameSync(path.join(root, ".capdesk"), path.join(root, "real-capdesk"));
    symlinkSync("real-capdesk", path.join(root, ".capdesk"));
    const before = snapshot(root);
    const { code, body } = await runJson(writeArgv(root));
    expect(code).toBe(2);
    expect(body.errors).toEqual([
      expect.objectContaining({ code: "NOT_A_BOOK" }),
    ]);
    expect(snapshot(root)).toEqual(before);
  });

  it("allows a write through a --book path that is a symlink to a real book (no false refusal)", async () => {
    const root = makeBook();
    const link = path.join(tempDir(), "book");
    symlinkSync(root, link);
    const { code } = await runJson(writeArgv(link));
    expect(code).toBe(0);
    expect(ledger(root)).toHaveLength(2);
    expect(git(root, "status", "--porcelain")).toBe("");
  });

  it("refuses a read when .capdesk is a symlink to an outside book copy, nothing from its config in the output", async () => {
    const root = makeBook();
    const outside = tempDir();
    cpSync(path.join(root, ".capdesk"), outside, { recursive: true });
    writeFileSync(
      path.join(outside, "config.yaml"),
      stringifyBook({ ...validConfig, [SMUGGLED]: "x" }),
    );
    rmSync(path.join(root, ".capdesk"), { recursive: true });
    symlinkSync(outside, path.join(root, ".capdesk"));
    const result = await run([...readArgv(root), "--json"], io, REGISTRY);
    expect(result.code).toBe(2);
    const body = JSON.parse(result.stdout) as Envelope;
    expect(body.errors.map((e) => e.code)).toEqual(["NOT_A_BOOK"]);
    expect(result.stdout + result.stderr).not.toContain(SMUGGLED);
  });

  it.each([
    ["is a directory", (f: string) => mkdirSync(f)],
    ["is missing", () => undefined],
  ])(
    "gives NOT_A_BOOK for a read and a write when the ledger %s",
    async (_, replace) => {
      for (const argv of [readArgv, writeArgv]) {
        const root = makeBook();
        const file = path.join(root, ".capdesk/ledger.jsonl");
        rmSync(file);
        replace(file);
        const before = snapshot(root);
        const { code, body } = await runJson(argv(root));
        expect(code).toBe(2);
        expect(body.errors.map((e) => e.code)).toEqual(["NOT_A_BOOK"]);
        expect(snapshot(root)).toEqual(before);
      }
    },
  );

  it("refuses a read when .capdesk/config.yaml is a symlink to an outside file, without its keys", async () => {
    const root = makeBook();
    const outside = path.join(tempDir(), "config.yaml");
    writeFileSync(outside, stringifyBook({ ...validConfig, [SMUGGLED]: "x" }));
    rmSync(path.join(root, ".capdesk/config.yaml"));
    symlinkSync(outside, path.join(root, ".capdesk/config.yaml"));
    const before = snapshot(root);
    const result = await run([...readArgv(root), "--json"], io, REGISTRY);
    expect(result.code).toBe(2);
    const body = JSON.parse(result.stdout) as Envelope;
    expect(body.errors).toEqual([
      expect.objectContaining({
        code: "CONFIG_INVALID",
        file: ".capdesk/config.yaml",
        message: "the config file is not a regular file",
      }),
    ]);
    expect(body.errors[0]).not.toHaveProperty("field");
    expect(result.stdout + result.stderr).not.toContain(SMUGGLED);
    expect(snapshot(root)).toEqual(before);
  });
});
