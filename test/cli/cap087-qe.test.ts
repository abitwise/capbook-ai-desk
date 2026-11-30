// QE CAP-087 (subtask cap-087-qe; ADR-0026 gf-arch53, line B). Real-kernel
// cases the seam tests of cap087-book-check.test.ts do not hold:
// - chmod of a synthetic book's root and .capdesk to 0644, 000, 0600 (no search
//   bit: EACCES) and 0100 (search but no read: the book check passes), through
//   doctor, a read and a write in process, with no fs seam;
// - init into an existing book that cannot be searched (it is no book check);
// - the writer's own book check (writer.ts onLockedBook) behind the CLI gate;
// - an unsearchable ancestor, a root symlink into an unsearchable book, a path
//   over PATH_MAX, a dangling root link, a path through a file;
// - what `<dir>` is: a relative --book, `..` and a trailing slash, a newline,
//   ESC and U+202E in the name (JSON and the ADR-0007 text value escape);
// - the message is the fixed text, one errno code and `<dir>`, nothing else;
// - both forms give the same result per case (gf-arch26 as refined), with the
//   symlinked-.capdesk form difference pinned as today's behaviour.
// The chmod cases skip as root (mode bits do not bind root); every mode is
// restored in afterEach, before the temp books are removed.
import {
  chmodSync,
  existsSync,
  lstatSync,
  mkdirSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { DEFAULT_COMMANDS, type CommandSpec } from "../../src/cli/commands.js";
import { run } from "../../src/cli/main.js";
import { applyChanges } from "../../src/core/book/writer.js";
import { fail, succeed } from "../../src/core/result.js";
import { HOST, makeBook, NOW, tempDir } from "../helpers/book.js";
import { fullSnapshot } from "../helpers/doctor.js";

const isRoot = process.getuid?.() === 0;

const HINT_A = "run capdesk init there, or pass --book <dir>";
const HINT_B =
  "check that the directory and its .capdesk folder can be searched, then run the command again";

/** Directories whose mode a test changed, with the mode they had; last set first. */
const chmodded: [string, number][] = [];

function restore(): void {
  for (const [dir, mode] of chmodded.splice(0).reverse()) chmodSync(dir, mode);
}

// Registered after the helpers' afterEach, so it runs first and the temp books
// can be removed.
afterEach(restore);

function chmodDir(dir: string, mode: number): void {
  chmodded.push([dir, lstatSync(dir).mode & 0o7777]);
  chmodSync(dir, mode);
}

const testRead: CommandSpec = {
  name: "test read",
  summary: "Test command that reads the book",
  takesAsOf: true,
  opensBook: true,
  mutates: false,
  options: {},
  positionals: { min: 0, max: 0 },
  run: (args) => succeed("test read", args.asOf, {}),
  text: () => "read\n",
};

let writeBuilds = 0;

const testWrite: CommandSpec = {
  name: "test write",
  summary: "Test command that writes one file",
  takesAsOf: false,
  opensBook: true,
  mutates: true,
  options: {},
  positionals: { min: 1, max: 1 },
  run: (args) => {
    const [p = ""] = args.positionals;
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
      () => {
        writeBuilds += 1;
        return new Map([[p, new TextEncoder().encode("x")]]);
      },
    );
    return result.ok
      ? succeed("test write", args.asOf, {}, result.warnings)
      : fail("test write", args.asOf, result.errors);
  },
  text: () => "written\n",
};

const REGISTRY = [...DEFAULT_COMMANDS, testRead, testWrite];

interface Problem {
  code: string;
  message: string;
  hint?: string;
  file?: string;
}
interface Body {
  ok: boolean;
  errors: Problem[];
}
interface Ran {
  name: string;
  code: number;
  stdout: string;
  stderr: string;
  body: Body;
}

const ioAt = (cwd: string) => ({
  now: new Date(NOW),
  env: {},
  cwd,
  host: HOST,
  pid: process.pid,
});

const NAMES = ["doctor", "test read", "test write"] as const;

/** doctor, a read and a write, each in process with --json, real fs. */
async function three(book: string, cwd = "/"): Promise<Ran[]> {
  const argvs: [string, string[]][] = [
    ["doctor", ["doctor", "--book", book, "--json"]],
    ["test read", ["test", "read", "--book", book, "--json"]],
    ["test write", ["test", "write", "x.txt", "--book", book, "--json"]],
  ];
  const out: Ran[] = [];
  for (const [name, argv] of argvs) {
    const r = await run(argv, ioAt(cwd), REGISTRY);
    out.push({
      name,
      code: r.code,
      stdout: r.stdout,
      stderr: r.stderr,
      body: JSON.parse(r.stdout) as Body,
    });
  }
  return out;
}

const cannot = (errno: string, dir: string) =>
  `cannot check for a book (${errno}): ${dir}`;
const absent = (dir: string) => `not a book: ${dir}`;

function expectOnly(runs: Ran[], message: string, hint: string): void {
  expect(runs.map((r) => r.name)).toEqual([...NAMES]);
  for (const r of runs) {
    expect(r.code, r.name).toBe(2);
    expect(r.body.ok, r.name).toBe(false);
    expect(r.body.errors, r.name).toEqual([
      { code: "NOT_A_BOOK", message, hint },
    ]);
    expect(r.stderr, r.name).toBe("");
  }
}

/** The message is the fixed text, one errno code and `<dir>`; nothing else. */
function expectShape(message: string, dir: string): void {
  const m = /^cannot check for a book \(([A-Z][A-Z0-9_]*)\): /.exec(message);
  expect(m, message.slice(0, 80)).not.toBeNull();
  expect(message.slice((m as RegExpExecArray)[0].length)).toBe(dir);
}

function lockAbsent(root: string): void {
  expect(existsSync(path.join(root, ".capdesk/lock"))).toBe(false);
}

describe.skipIf(isRoot)(
  "QE CAP-087 real kernel: a root or .capdesk with no search bit",
  () => {
    it.each([
      ["root", "0644", "", 0o644],
      ["root", "000", "", 0o000],
      ["root", "0600", "", 0o600],
      [".capdesk", "0644", ".capdesk", 0o644],
      [".capdesk", "000", ".capdesk", 0o000],
      [".capdesk", "0600", ".capdesk", 0o600],
    ] as const)(
      "%s at mode %s: doctor, a read and a write give exactly 1 NOT_A_BOOK naming EACCES; 0 bytes, no lock, no commit",
      async (_label, _shown, target, mode) => {
        const root = makeBook();
        const before = fullSnapshot(root);
        writeBuilds = 0;
        chmodDir(path.join(root, target), mode);
        const runs = await three(root);
        restore();
        expectOnly(runs, cannot("EACCES", root), HINT_B);
        for (const r of runs) {
          expectShape(r.body.errors[0]?.message ?? "", root);
          expect(r.body.errors[0]?.hint, r.name).not.toContain("init");
        }
        expect(writeBuilds).toBe(0);
        expect(fullSnapshot(root)).toEqual(before);
        lockAbsent(root);
      },
    );

    it.each([
      ["root", ""],
      [".capdesk", ".capdesk"],
    ] as const)(
      "%s at mode 0100 (search but no read): the book check passes, so no command gives NOT_A_BOOK",
      async (_label, target) => {
        const root = makeBook();
        chmodDir(path.join(root, target), 0o100);
        const runs = await three(root);
        restore();
        for (const r of runs) {
          expect(
            r.body.errors.map((e) => e.code),
            r.name,
          ).not.toContain("NOT_A_BOOK");
          expect(r.stdout, r.name).not.toContain("cannot check for a book");
          expect(r.stdout, r.name).not.toContain("not a book");
        }
        // The lock is not asserted here: a write past the book check is out of
        // CAP-087's scope (see the QE note on a root at 0100).
      },
    );

    it.each([
      ["0644", 0o644],
      ["000", 0o000],
      ["0600", 0o600],
      ["0100", 0o100],
    ] as const)(
      "init into an existing book whose root is at mode %s: no book-check text, nothing written",
      async (_shown, mode) => {
        const root = makeBook();
        const before = fullSnapshot(root);
        chmodDir(root, mode);
        const r = await run(
          ["init", "--book", root, "--json"],
          ioAt("/"),
          REGISTRY,
        );
        restore();
        expect(r.code).not.toBe(0);
        expect(r.stdout).not.toContain("cannot check for a book");
        expect(r.stdout).not.toContain("NOT_A_BOOK");
        expect(fullSnapshot(root)).toEqual(before);
        lockAbsent(root);
      },
    );

    it.each([
      ["0644", 0o644],
      ["000", 0o000],
      ["0600", 0o600],
      ["0100", 0o100],
    ] as const)(
      "init into an empty directory at mode %s: no book-check text, nothing created",
      async (_shown, mode) => {
        const dir = path.join(tempDir(), "empty");
        mkdirSync(dir);
        chmodDir(dir, mode);
        const r = await run(
          ["init", "--book", dir, "--json"],
          ioAt("/"),
          REGISTRY,
        );
        restore();
        expect(r.code).not.toBe(0);
        expect(r.stdout).not.toContain("cannot check for a book");
        expect(fullSnapshot(dir)).toEqual({});
      },
    );

    it("the writer's own book check (behind the CLI gate) names EACCES, never builds, takes no lock", () => {
      const root = makeBook();
      const before = fullSnapshot(root);
      let built = 0;
      chmodDir(path.join(root, ".capdesk"), 0o000);
      const result = applyChanges(
        root,
        {
          command: "test write",
          profile: "interactive",
          run: null,
          now: NOW,
          pid: process.pid,
          host: HOST,
        },
        () => {
          built += 1;
          return new Map([["x.txt", new TextEncoder().encode("x")]]);
        },
      );
      restore();
      expect(result.ok).toBe(false);
      expect(result.ok ? [] : result.errors).toEqual([
        { code: "NOT_A_BOOK", message: cannot("EACCES", root), hint: HINT_B },
      ]);
      expect(built).toBe(0);
      expect(fullSnapshot(root)).toEqual(before);
      lockAbsent(root);
    });

    it("an unsearchable ancestor of --book gives EACCES naming the book dir as given", async () => {
      const parent = path.join(tempDir(), "parent");
      mkdirSync(parent);
      const dir = path.join(parent, "book");
      mkdirSync(dir);
      chmodDir(parent, 0o000);
      const runs = await three(dir);
      restore();
      expectOnly(runs, cannot("EACCES", dir), HINT_B);
    });

    it("a root that is a symlink into an unsearchable book names EACCES and the link path", async () => {
      const root = makeBook();
      const link = path.join(tempDir(), "link");
      symlinkSync(root, link);
      const before = fullSnapshot(root);
      chmodDir(root, 0o000);
      const runs = await three(link);
      restore();
      expectOnly(runs, cannot("EACCES", link), HINT_B);
      expect(fullSnapshot(root)).toEqual(before);
    });

    it("a name with LF, ESC and U+202E: JSON holds `<dir>` exactly; text mode gives one escaped line plus the hint", async () => {
      const tmp = tempDir();
      const dir = path.join(tmp, "a\nb\u001bc\u202ed");
      mkdirSync(dir);
      mkdirSync(path.join(dir, ".capdesk"));
      writeFileSync(path.join(dir, ".capdesk/ledger.jsonl"), "");
      chmodDir(dir, 0o000);
      const runs = await three(dir);
      const text = await run(["doctor", "--book", dir], ioAt("/"), REGISTRY);
      restore();
      expectOnly(runs, cannot("EACCES", dir), HINT_B);
      for (const r of runs) {
        // canonicalJson escapes the controls and U+202E: one line, no raw byte.
        expect(r.stdout.split("\n")).toHaveLength(2);
        expect(r.stdout).not.toContain("\u001b");
        expect(r.stdout).not.toContain("\u202e");
        expect(r.stdout).toContain("a\\nb\\u001bc\\u202ed");
      }
      expect(text.code).toBe(2);
      expect(text.stdout).toBe("");
      expect(text.stderr).toBe(
        `capdesk: NOT_A_BOOK: cannot check for a book (EACCES): ${tmp}/a\\x0ab\\x1bc\\u{202e}d\n` +
          `  hint: ${HINT_B}\n`,
      );
    });
  },
);

describe("QE CAP-087 real kernel: paths that cannot be resolved, and absences", () => {
  it("a path over PATH_MAX (5000+ characters, components of 250) gives ENAMETOOLONG with the whole dir last", async () => {
    const dir = path.join(
      tempDir(),
      ...Array.from({ length: 20 }, (_, i) => `${i}`.padEnd(250, "p")),
    );
    expect(dir.length).toBeGreaterThan(5000);
    const runs = await three(dir);
    expectOnly(runs, cannot("ENAMETOOLONG", dir), HINT_B);
    for (const r of runs) expectShape(r.body.errors[0]?.message ?? "", dir);
  });

  it("a symlink loop one level below --book (.capdesk -> .capdesk): H1 sees a wrong type, doctor ELOOP (gf-arch26 forms differ by design)", async () => {
    const dir = path.join(tempDir(), "loop");
    mkdirSync(dir);
    symlinkSync(".capdesk", path.join(dir, ".capdesk"));
    const [doctor, read, write] = await three(dir);
    for (const r of [read, write]) {
      expect(r?.body.errors, r?.name).toEqual([
        { code: "NOT_A_BOOK", message: absent(dir), hint: HINT_A },
      ]);
    }
    expect(doctor?.body.errors).toEqual([
      { code: "NOT_A_BOOK", message: cannot("ELOOP", dir), hint: HINT_B },
    ]);
  });

  it("a dangling root link, a root link to a file and a path through a file keep today's absence text", async () => {
    const tmp = tempDir();
    const file = path.join(tmp, "file");
    writeFileSync(file, "secret bytes\n");
    const dangling = path.join(tmp, "dangling");
    symlinkSync(path.join(tmp, "nowhere"), dangling);
    const toFile = path.join(tmp, "tofile");
    symlinkSync(file, toFile);
    for (const dir of [dangling, toFile, path.join(file, "sub")]) {
      const runs = await three(dir);
      expectOnly(runs, absent(dir), HINT_A);
      for (const r of runs) {
        expect(r.stdout).not.toContain("cannot check for a book");
        expect(r.stdout).not.toContain("secret");
      }
    }
  });

  it("a relative --book, `..` and a trailing slash: `<dir>` is path.resolve(cwd, --book), as today's absence text", async () => {
    const tmp = tempDir();
    mkdirSync(path.join(tmp, "sub"));
    for (const arg of ["missing", "./sub/../missing/", "sub/missing//"]) {
      const runs = await three(arg, tmp);
      expectOnly(runs, absent(path.resolve(tmp, arg)), HINT_A);
    }
    // A relative loop: the same resolution in the new text.
    symlinkSync("b", path.join(tmp, "a"));
    symlinkSync("a", path.join(tmp, "b"));
    const runs = await three("./a/", tmp);
    expectOnly(runs, cannot("ELOOP", path.join(tmp, "a")), HINT_B);
  });
});
