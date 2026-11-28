// The CLI book gate (CAP-007, ADR-0026 refusal order): NOT_A_BOOK, then
// PROFILE_DENIED for a mutating command, then the config check for a read,
// all before any handler. Registry-driven, so later commands join automatically.
import { spawn } from "node:child_process";
import { rmSync, writeFileSync } from "node:fs";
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

/** argv for a spec: its words, `--<flag> x` per required flag, `x` per required positional. */
function argvFor(spec: CommandSpec, book: string): string[] {
  return [
    ...spec.name.split(" "),
    ...(spec.requiredFlags ?? []).flatMap((f) => [`--${f}`, "x"]),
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
    expect(
      DEFAULT_COMMANDS.map((s) => [s.name, s.opensBook, s.mutates]),
    ).toEqual([["init", false, true]]);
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
    expect(mutates.map((s) => s.name)).toEqual(["init", "test write"]);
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
  });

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
