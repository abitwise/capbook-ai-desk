// CAP-008 criteria 1 to 29 at the CLI (ADR-0004 gf-arch24): every run goes
// through the dist bin with the test timeout, and the full snapshot of the book,
// .git included, is asserted equal before and after each run (criterion 25).
// Fixtures are synthetic: books made by init, the CAP-007 test command (the
// guarded writer) and hand edits, in temp dirs.
import { spawn } from "node:child_process";
import {
  chmodSync,
  cpSync,
  existsSync,
  lstatSync,
  mkdirSync,
  readFileSync,
  renameSync,
  rmSync,
  symlinkSync,
  truncateSync,
  writeFileSync,
} from "node:fs";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { configYaml } from "../../src/core/book/config.js";
import { git, HOST, makeBook, tempDir } from "../helpers/book.js";
import {
  bookA,
  bookB,
  brief,
  type Problem,
  doctorJson,
  failingHook,
  installFixture,
  installJson,
  ledgerLine,
  mkfifo,
  padInstall,
  replaceLine,
  rewriteLine,
  runDoctor,
  socketAt,
  testWrite,
} from "../helpers/doctor.js";
import {
  createNonUtf8Names,
  entriesStartingWithF,
  fakeNamesEnv,
  FE,
  FF,
} from "../helpers/non-utf8.js";

const LF = "\n";
const LEDGER = ".capdesk/ledger.jsonl";
const CONFIG = ".capdesk/config.yaml";
const INSTALL = ".capdesk/install.json";
const FORGED = `a${LF}capdesk: OK: forged`;
const TIMEOUT = 30_000;

const GIT_FAILED = {
  code: "GIT_FAILED",
  message: "git could not read the book's repository",
  hint: "check that git is installed and that .git is a git repository; the git checks were skipped",
};
const LOCK_HINT =
  ".capdesk/lock is not a regular file: if no capdesk process is running, remove it";
const GUARD_HINT =
  "if no capdesk process is running, remove .capdesk/lock.break and run the command again";

const children: { kill(): void }[] = [];
afterEach(() => {
  for (const child of children.splice(0)) child.kill();
});

function edit(root: string, rel: string, text = "edited\n"): void {
  writeFileSync(path.join(root, rel), text);
}

function addHarness(root: string): void {
  writeFileSync(path.join(root, CONFIG), `${configYaml("auto")}harness: x\n`);
}

/** The ledger cut in the middle of line `k`, with no final LF. */
function tearLine(root: string, k: number): void {
  const file = path.join(root, LEDGER);
  const text = readFileSync(file, "utf8");
  const lines = text.split("\n");
  const before = lines.slice(0, k - 1).join("\n");
  const cut = (lines[k - 1] as string).slice(0, 40);
  writeFileSync(file, `${before}${k > 1 ? "\n" : ""}${cut}`);
}

/** Ledger lines `from` (1-based) to the end removed. */
function cutFrom(root: string, from: number): void {
  const file = path.join(root, LEDGER);
  const lines = readFileSync(file, "utf8")
    .split("\n")
    .slice(0, from - 1);
  writeFileSync(file, `${lines.join("\n")}\n`);
}

function freshRepo(root: string): void {
  rmSync(path.join(root, ".git"), { recursive: true, force: true });
  git(root, "init", "-q");
}

/** The `capdesk:` lines of a text-mode stderr. */
const problemLines = (stderr: string) =>
  stderr.split("\n").filter((l) => l.startsWith("capdesk:"));

describe("CAP-008 doctor: clean and basic findings (criteria 1, 2, 4 to 7)", () => {
  it(
    "criterion 1: a fresh book exits 0 with 0 findings, and text mode says so",
    () => {
      const root = makeBook();
      const r = doctorJson(root);
      expect([r.code, r.ok, r.errors, r.warnings]).toEqual([0, true, [], []]);
      expect(r.data).toEqual({ entries: 1, paths: 6 });
      const text = runDoctor(root, []);
      expect(text.code).toBe(0);
      expect(text.stdout).toBe(
        "no findings (1 ledger entries, 6 ledgered paths)\n",
      );
      expect(text.stderr).toBe("");
    },
    TIMEOUT,
  );

  it("criterion 2: an edited ledgered file is FILE_MODIFIED", () => {
    const root = makeBook();
    edit(root, "instruments.yaml");
    const r = doctorJson(root);
    expect([r.code, brief(r.errors)]).toEqual([
      2,
      ["FILE_MODIFIED instruments.yaml"],
    ]);
    expect(r.data).toEqual({ entries: 1, paths: 6 });
  });

  it(
    "criterion 4: one fixture per remaining code gives exactly that code and path",
    () => {
      const missing = makeBook();
      rmSync(path.join(missing, "instruments.yaml"));
      const untracked = makeBook();
      edit(untracked, "x.txt");
      const owner = makeBook();
      testWrite(owner, { "strategy.md": "# s\n" });
      edit(owner, "strategy.md");
      const uncommitted = bookB();
      const drift = makeBook();
      testWrite(drift, { [INSTALL]: installJson({ "AGENTS.md": "# a\n" }) });
      for (const [root, want] of [
        [missing, "FILE_MISSING instruments.yaml"],
        [untracked, "FILE_UNTRACKED x.txt"],
        [owner, "OWNER_EDIT strategy.md"],
        [uncommitted, "UNCOMMITTED b.txt"],
        [drift, "INSTALL_DRIFT AGENTS.md"],
      ] as const) {
        const r = doctorJson(root);
        expect([r.code, brief(r.errors)]).toEqual([2, [want]]);
      }
    },
    TIMEOUT,
  );

  it("an install file whose bytes changed is INSTALL_DRIFT and, no longer ignored, FILE_UNTRACKED", () => {
    const root = makeBook();
    installFixture(root);
    expect(doctorJson(root).code).toBe(0);
    edit(root, "AGENTS.md");
    expect(brief(doctorJson(root).errors)).toEqual([
      "FILE_UNTRACKED AGENTS.md",
      "INSTALL_DRIFT AGENTS.md",
    ]);
  });

  it("criterion 5: a file under .capdesk/scratch is not reported", () => {
    const root = makeBook();
    edit(root, ".capdesk/scratch/draft.md");
    expect(doctorJson(root).code).toBe(0);
  });

  it("criterion 6: an unknown config key and an edited file are both reported", () => {
    const root = makeBook();
    addHarness(root);
    edit(root, "instruments.yaml");
    const r = doctorJson(root);
    expect(r.code).toBe(2);
    expect(r.errors[0]).toEqual({
      code: "CONFIG_INVALID",
      message: "unknown key",
      file: CONFIG,
      field: "harness",
    });
    expect(brief(r.errors)).toContain("FILE_MODIFIED instruments.yaml");
  });

  it("criterion 7: a leftover .capdesk/lock.break is exactly 1 FILE_UNTRACKED and stays byte-identical", () => {
    const root = makeBook();
    edit(root, ".capdesk/lock.break", "guard\n");
    const r = doctorJson(root);
    expect([r.code, brief(r.errors)]).toEqual([
      2,
      ["FILE_UNTRACKED .capdesk/lock.break"],
    ]);
    expect(r.errors[0]?.hint).toBe(GUARD_HINT);
    expect(readFileSync(path.join(root, ".capdesk/lock.break"), "utf8")).toBe(
      "guard\n",
    );
  });
});

describe("CAP-008 doctor: the chain (criteria 3, 8 to 13)", () => {
  it(
    "criterion 3: one changed character in line k gives exactly CHAIN_BROKEN line k",
    () => {
      for (const k of [1, 2, 3]) {
        const root = bookA();
        replaceLine(root, k, ledgerLine(root, k).replace("2026", "2027"));
        const r = doctorJson(root);
        expect([r.code, r.errors]).toEqual([
          2,
          [
            {
              code: "CHAIN_BROKEN",
              message: "the ledger chain is broken at this line",
              file: LEDGER,
              line: k,
              hint: "copy .capdesk/ledger.jsonl out of the book first, as it may hold entries that git lacks; then restore it from git and run capdesk doctor again",
            },
          ],
        ]);
        expect(r.data).toEqual({ entries: null, paths: null });
      }
    },
    TIMEOUT,
  );

  it("criterion 8: a changed last hex digit of line 3's hash gives CHAIN_BROKEN line 3", () => {
    const root = bookA();
    const line = ledgerLine(root, 3);
    const at = line.indexOf('"hash":"') + 8 + 63;
    const digit = line[at] === "0" ? "1" : "0";
    replaceLine(root, 3, `${line.slice(0, at)}${digit}${line.slice(at + 1)}`);
    expect(brief(doctorJson(root).errors)).toEqual([
      `CHAIN_BROKEN ${LEDGER}:3`,
    ]);
  });

  it(
    "criterion 9: a cut tail is CHAIN_BROKEN at lines on disk plus 1; on book B it is only FILE_UNTRACKED b.txt",
    () => {
      const a = bookA();
      cutFrom(a, 3);
      expect(brief(doctorJson(a).errors)).toEqual([`CHAIN_BROKEN ${LEDGER}:3`]);
      const b = bookB();
      cutFrom(b, 3);
      const r = doctorJson(b);
      expect([r.code, brief(r.errors)]).toEqual([2, ["FILE_UNTRACKED b.txt"]]);
    },
    TIMEOUT,
  );

  it(
    "criterion 10: a 0-byte ledger is CHAIN_BROKEN line 1, with or without history",
    () => {
      const a = bookA();
      truncateSync(path.join(a, LEDGER), 0);
      const r = doctorJson(a);
      expect([r.code, brief(r.errors)]).toEqual([
        2,
        [`CHAIN_BROKEN ${LEDGER}:1`],
      ]);
      const fresh = makeBook();
      freshRepo(fresh);
      truncateSync(path.join(fresh, LEDGER), 0);
      const f = doctorJson(fresh);
      expect([f.code, brief(f.errors)]).toEqual([
        2,
        [`CHAIN_BROKEN ${LEDGER}:1`],
      ]);
    },
    TIMEOUT,
  );

  it("criterion 11: a torn line 3 is CHAIN_BROKEN line 3 exit 2; a blank line before line 2 is line 2", () => {
    const torn = bookA();
    tearLine(torn, 3);
    const r = doctorJson(torn);
    expect([r.code, brief(r.errors)]).toEqual([
      2,
      [`CHAIN_BROKEN ${LEDGER}:3`],
    ]);
    const blank = bookA();
    replaceLine(blank, 2, `${LF}${ledgerLine(blank, 2)}`);
    expect(brief(doctorJson(blank).errors)).toEqual([
      `CHAIN_BROKEN ${LEDGER}:2`,
    ]);
  });

  it(
    "criterion 12: book B line 3 with an added key, reordered keys or an extra space gives CHAIN_BROKEN line 3",
    () => {
      const added = bookB();
      rewriteLine(added, 3, (e) => ({ ...e, x: 1 }));
      const reordered = bookB();
      const entry = JSON.parse(ledgerLine(reordered, 3)) as Record<
        string,
        unknown
      >;
      replaceLine(
        reordered,
        3,
        JSON.stringify(Object.fromEntries(Object.entries(entry).reverse())),
      );
      const spaced = bookB();
      replaceLine(
        spaced,
        3,
        ledgerLine(spaced, 3).replace('"command":', '"command": '),
      );
      for (const root of [added, reordered, spaced]) {
        expect(brief(doctorJson(root).errors)).toEqual([
          `CHAIN_BROKEN ${LEDGER}:3`,
        ]);
      }
    },
    TIMEOUT,
  );

  it(
    "criterion 13: forged entry paths on book B line 3 each give exactly CHAIN_BROKEN line 3",
    () => {
      const outsideDir = tempDir();
      writeFileSync(path.join(outsideDir, "abs.txt"), "x");
      for (const forged of [
        "../outside.txt",
        path.join(outsideDir, "abs.txt"),
        ".GIT/config",
        "a/./b.txt",
        ".capdesk/lock.break",
        `a${String.fromCharCode(0xd800)}`,
      ]) {
        const root = bookB();
        writeFileSync(path.join(path.dirname(root), "outside.txt"), "x");
        rewriteLine(root, 3, (e) => ({
          ...e,
          files: [{ op: "write", path: forged, sha256: "a".repeat(64) }],
        }));
        const r = doctorJson(root);
        expect([r.code, brief(r.errors)]).toEqual([
          2,
          [`CHAIN_BROKEN ${LEDGER}:3`],
        ]);
      }
    },
    TIMEOUT,
  );
});

describe("CAP-008 doctor: entries that are not regular files (criteria 14 to 18)", () => {
  it("criterion 14: a symlinked ledger is CHAIN_BROKEN with no line; a symlinked .capdesk adds CONFIG_INVALID", () => {
    const root = makeBook();
    const copy = path.join(tempDir(), "ledger.jsonl");
    cpSync(path.join(root, LEDGER), copy);
    rmSync(path.join(root, LEDGER));
    symlinkSync(copy, path.join(root, LEDGER));
    const r = doctorJson(root);
    expect([r.code, r.errors]).toEqual([
      2,
      [
        {
          code: "CHAIN_BROKEN",
          message:
            "the ledger is not a regular file in a real .capdesk directory",
          file: LEDGER,
          hint: "copy .capdesk/ledger.jsonl out of the book first, as it may hold entries that git lacks; then restore it from git and run capdesk doctor again",
        },
      ],
    ]);
    const dir = makeBook();
    const capdesk = path.join(tempDir(), "capdesk");
    cpSync(path.join(dir, ".capdesk"), capdesk, { recursive: true });
    rmSync(path.join(dir, ".capdesk"), { recursive: true });
    symlinkSync(capdesk, path.join(dir, ".capdesk"));
    const d = doctorJson(dir);
    expect([d.code, d.errors]).toEqual([
      2,
      [
        r.errors[0],
        {
          code: "CONFIG_INVALID",
          message: "the config file is missing",
          file: CONFIG,
        },
      ],
    ]);
  });

  it(
    "criterion 15: a symlink at instruments.yaml or strategy.md, and a socket, are FILE_MODIFIED",
    async () => {
      const outside = path.join(tempDir(), "outside.yaml");
      writeFileSync(outside, "[]\n");
      const link = makeBook();
      rmSync(path.join(link, "instruments.yaml"));
      symlinkSync(outside, path.join(link, "instruments.yaml"));
      const strategy = makeBook();
      testWrite(strategy, { "strategy.md": "# s\n" });
      const s = path.join(tempDir(), "s.md");
      writeFileSync(s, "# s\n");
      rmSync(path.join(strategy, "strategy.md"));
      symlinkSync(s, path.join(strategy, "strategy.md"));
      const sock = makeBook();
      rmSync(path.join(sock, "instruments.yaml"));
      await socketAt(path.join(sock, "instruments.yaml"));
      for (const [root, want] of [
        [link, "FILE_MODIFIED instruments.yaml"],
        [strategy, "FILE_MODIFIED strategy.md"],
        [sock, "FILE_MODIFIED instruments.yaml"],
      ] as const) {
        const r = doctorJson(root);
        expect([r.code, brief(r.errors)]).toEqual([2, [want]]);
      }
    },
    TIMEOUT,
  );

  it("criterion 16: a FIFO at unknowns.yaml returns in time, is FILE_MODIFIED and still exists", () => {
    const root = makeBook();
    rmSync(path.join(root, "unknowns.yaml"));
    mkfifo(path.join(root, "unknowns.yaml"));
    const r = doctorJson(root);
    expect([r.code, brief(r.errors)]).toEqual([
      2,
      ["FILE_MODIFIED unknowns.yaml"],
    ]);
    expect(lstatSync(path.join(root, "unknowns.yaml")).isFIFO()).toBe(true);
  });

  it("criterion 17: a directory at a ledgered path, and a symlinked parent directory", () => {
    const dir = makeBook();
    rmSync(path.join(dir, "unknowns.yaml"));
    mkdirSync(path.join(dir, "unknowns.yaml"));
    edit(dir, "unknowns.yaml/a.txt");
    expect(brief(doctorJson(dir).errors)).toEqual([
      "FILE_MODIFIED unknowns.yaml",
      "FILE_UNTRACKED unknowns.yaml/a.txt",
    ]);
    const linked = makeBook();
    testWrite(linked, { "prices/2026-01-02.yaml": "[]\n" });
    const copy = path.join(tempDir(), "prices");
    cpSync(path.join(linked, "prices"), copy, { recursive: true });
    rmSync(path.join(linked, "prices"), { recursive: true });
    symlinkSync(copy, path.join(linked, "prices"));
    const r = doctorJson(linked);
    expect([r.code, brief(r.errors)]).toEqual([
      2,
      ["FILE_UNTRACKED prices", "FILE_MISSING prices/2026-01-02.yaml"],
    ]);
  });

  it(
    "criterion 18: a root FIFO, a FIFO guard and a nested .git are each exactly 1 FILE_UNTRACKED",
    () => {
      const fifo = makeBook();
      mkfifo(path.join(fifo, "drop.fifo"));
      const guard = makeBook();
      mkfifo(path.join(guard, ".capdesk/lock.break"));
      const nested = makeBook();
      mkdirSync(path.join(nested, "sub/.git"), { recursive: true });
      edit(nested, "sub/.git/HEAD");
      edit(nested, "sub/.git/config");
      for (const [root, want] of [
        [fifo, "FILE_UNTRACKED drop.fifo"],
        [guard, "FILE_UNTRACKED .capdesk/lock.break"],
        [nested, "FILE_UNTRACKED sub/.git"],
      ] as const) {
        const r = doctorJson(root);
        expect([r.code, brief(r.errors)]).toEqual([2, [want]]);
      }
    },
    TIMEOUT,
  );

  it("criterion 18: a mode-000 directory is FILE_UNTRACKED with EACCES; a mode-000 ledgered file is FILE_MODIFIED with EACCES", () => {
    const dir = makeBook();
    mkdirSync(path.join(dir, "locked"));
    edit(dir, "locked/f.txt");
    chmodSync(path.join(dir, "locked"), 0o000);
    const file = makeBook();
    chmodSync(path.join(file, "instruments.yaml"), 0o000);
    try {
      const d = doctorJson(dir);
      expect([d.code, brief(d.errors)]).toEqual([2, ["FILE_UNTRACKED locked"]]);
      expect(d.errors[0]?.message).toBe(
        "the directory cannot be listed (EACCES)",
      );
      const f = doctorJson(file);
      expect([f.code, brief(f.errors)]).toEqual([
        2,
        ["FILE_MODIFIED instruments.yaml"],
      ]);
      expect(f.errors[0]?.message).toBe(
        "the ledgered file cannot be read (EACCES)",
      );
    } finally {
      chmodSync(path.join(dir, "locked"), 0o700);
    }
  });
});

describe("CAP-008 doctor: git (criteria 19, 20, 24)", () => {
  /** A book whose config sets autocommit false (committed), then a.txt (not committed). */
  function autocommitOff(): string {
    const root = makeBook();
    testWrite(root, {
      [CONFIG]: configYaml("auto").replace(
        '"autocommit": true',
        '"autocommit": false',
      ),
    });
    testWrite(root, { "a.txt": "a\n" });
    return root;
  }

  it(
    "criterion 19: git.autocommit false skips UNCOMMITTED and keeps every other check",
    () => {
      const clean = autocommitOff();
      expect(doctorJson(clean).code).toBe(0);
      const edited = autocommitOff();
      edit(edited, "instruments.yaml");
      expect(brief(doctorJson(edited).errors)).toEqual([
        "FILE_MODIFIED instruments.yaml",
      ]);
      const cut = autocommitOff();
      cutFrom(cut, 2);
      expect(brief(doctorJson(cut).errors)).toEqual([
        `CHAIN_BROKEN ${LEDGER}:2`,
      ]);
      const no = autocommitOff();
      const config = path.join(no, CONFIG);
      writeFileSync(
        config,
        readFileSync(config, "utf8").replace(
          '"autocommit": false',
          '"autocommit": "no"',
        ),
      );
      const r = doctorJson(no);
      expect([r.code, brief(r.errors)]).toEqual([
        2,
        [
          `CONFIG_INVALID ${CONFIG}`,
          `FILE_MODIFIED ${CONFIG}`,
          "UNCOMMITTED a.txt",
        ],
      ]);
      expect(r.errors[0]?.field).toBe("git.autocommit");
    },
    TIMEOUT,
  );

  it(
    "criterion 20: git cannot read the repository: exit 1, GIT_FAILED first, no UNCOMMITTED, no git output",
    () => {
      const gone = makeBook();
      edit(gone, "instruments.yaml");
      rmSync(path.join(gone, ".git"), { recursive: true });
      const off = autocommitOff();
      edit(off, "instruments.yaml");
      rmSync(path.join(off, ".git"), { recursive: true });
      const noGit = makeBook();
      edit(noGit, "instruments.yaml");
      const emptyPath = tempDir();
      for (const [root, env] of [
        [gone, {}],
        [off, {}],
        [noGit, { PATH: emptyPath }],
      ] as const) {
        const r = doctorJson(root, env);
        expect([r.code, r.ok]).toEqual([1, false]);
        expect(r.errors).toEqual([
          GIT_FAILED,
          {
            code: "FILE_MODIFIED",
            message: "the file differs from its ledger entry",
            file: "instruments.yaml",
            hint: "restore it from git; ledger adopt cannot record a change to this file",
          },
        ]);
        expect(r.stderr).toBe("");
        expect(r.stdout).not.toMatch(/fatal|not a git repository/);
        const text = runDoctor(root, [], env);
        expect(text.code).toBe(1);
        expect(text.stderr).not.toMatch(/fatal|not a git repository/);
      }
    },
    TIMEOUT,
  );

  it("criterion 20: a repository with no commit lists every ledgered file UNCOMMITTED", () => {
    const root = makeBook();
    freshRepo(root);
    const r = doctorJson(root);
    expect([r.code, brief(r.errors)]).toEqual([
      2,
      [
        "UNCOMMITTED .capdesk/config.yaml",
        "UNCOMMITTED .capdesk/state.yaml",
        "UNCOMMITTED .gitattributes",
        "UNCOMMITTED .gitignore",
        "UNCOMMITTED instruments.yaml",
        "UNCOMMITTED unknowns.yaml",
      ],
    ]);
  });

  it(
    "criterion 24: UNCOMMITTED is one finding per path, and HEAD's blob content decides",
    () => {
      const b = bookB();
      const r = doctorJson(b);
      expect([r.code, brief(r.errors)]).toEqual([2, ["UNCOMMITTED b.txt"]]);
      edit(b, "b.txt");
      expect(brief(doctorJson(b).errors)).toEqual([
        "FILE_MODIFIED b.txt",
        "UNCOMMITTED b.txt",
      ]);
      const hand = bookB();
      rmSync(failingHook(hand));
      git(hand, "add", "b.txt", LEDGER);
      git(
        hand,
        "-c",
        "user.name=o",
        "-c",
        "user.email=o@o",
        "commit",
        "-qm",
        "by hand",
      );
      expect(doctorJson(hand).code).toBe(0);
    },
    TIMEOUT,
  );
});

describe("CAP-008 doctor: the result (criteria 21 to 23)", () => {
  it("criterion 21: GIT_FAILED, CHAIN_BROKEN, the config finding and INSTALL_DRIFT, nothing derived from the ledger", () => {
    const root = bookA();
    installFixture(root);
    edit(root, "AGENTS.md");
    addHarness(root);
    tearLine(root, 3);
    rmSync(path.join(root, ".git"), { recursive: true });
    const r = doctorJson(root);
    expect(r.code).toBe(1);
    expect(brief(r.errors)).toEqual([
      "GIT_FAILED ",
      `CHAIN_BROKEN ${LEDGER}:3`,
      `CONFIG_INVALID ${CONFIG}`,
      "INSTALL_DRIFT AGENTS.md",
    ]);
    expect(r.errors[2]?.field).toBe("harness");
  });

  it(
    "criterion 22: 253 findings in order, no cap, exact keys, all printed, byte-identical reruns",
    () => {
      const root = makeBook();
      addHarness(root);
      edit(root, "instruments.yaml");
      const names = Array.from(
        { length: 250 },
        (_, i) => `u${String(i).padStart(3, "0")}.txt`,
      );
      for (const n of names) edit(root, n, "u\n");
      const r = doctorJson(root);
      expect(r.code).toBe(2);
      expect(brief(r.errors)).toEqual([
        `CONFIG_INVALID ${CONFIG}`,
        `FILE_MODIFIED ${CONFIG}`,
        "FILE_MODIFIED instruments.yaml",
        ...names.map((n) => `FILE_UNTRACKED ${n}`),
      ]);
      expect(r.data).not.toHaveProperty("errors_total");
      expect(r.warnings).toEqual([]);
      expect(Object.keys(r.errors[0] ?? {}).sort()).toEqual([
        "code",
        "field",
        "file",
        "message",
      ]);
      for (const e of r.errors.slice(1)) {
        expect(Object.keys(e).sort()).toEqual([
          "code",
          "file",
          "hint",
          "message",
        ]);
      }
      expect(runDoctor(root).stdout).toBe(r.stdout);
      const text = runDoctor(root, []);
      expect(problemLines(text.stderr)).toHaveLength(253);
      expect(text.stderr).not.toMatch(/errors shown/);
    },
    TIMEOUT,
  );

  it(
    "criterion 23: names that are not UTF-8 are FILE_UNTRACKED with U+FFFD, one error per name",
    () => {
      const root = makeBook();
      const outcome = createNonUtf8Names(root);
      // CAP-099: on every leg, the same claim through the fake-names seam, where a fresh
      // book lists 66 FF then 66 FE with no such file on disk.
      const seam = makeBook();
      const s = doctorJson(seam, fakeNamesEnv(seam, [FF, FE]));
      const fffd = `f${String.fromCodePoint(0xfffd)}`;
      expect(s.errors.map((e) => [e.code, e.file])).toEqual([
        ["FILE_UNTRACKED", fffd],
        ["FILE_UNTRACKED", fffd],
      ]);
      for (const e of s.errors) {
        expect(e.message).toBe(
          "the entry is not in the ledger; its name is not valid UTF-8",
        );
      }
      expect(doctorJson(seam, fakeNamesEnv(seam, [FE])).errors).toEqual([
        s.errors[0],
      ]);
      if (outcome === "refused") {
        expect(entriesStartingWithF(root)).toEqual([]);
        return;
      }
      const r = doctorJson(root);
      const shown = `f${String.fromCodePoint(0xfffd)}`;
      expect(r.errors.map((e) => [e.code, e.file])).toEqual([
        ["FILE_UNTRACKED", shown],
        ["FILE_UNTRACKED", shown],
      ]);
      for (const e of r.errors) {
        expect(e.message).toBe(
          "the entry is not in the ledger; its name is not valid UTF-8",
        );
      }
      // With only 66 FE left, doctor reports one error, equal to one of the two above; the two are identical, so the order is not observable here (read-walk.test.ts proves it).
      rmSync(
        Buffer.concat([Buffer.from(`${root}/`), Buffer.from([0x66, 0xff])]),
      );
      expect(doctorJson(root).errors).toEqual([r.errors[0]]);
      // On a volume that accepts the names, the seam gives exactly the real findings.
      expect(s.errors).toEqual(r.errors);
    },
    TIMEOUT,
  );

  it("criterion 23: the name is only in file, and the three untracked hints differ", () => {
    const root = makeBook();
    const rlo = `x${String.fromCodePoint(0x202e)}y.txt`;
    edit(root, rlo);
    edit(root, "x.txt");
    edit(root, "prices/x.yaml");
    edit(root, ".capdesk/lock.break");
    const r = doctorJson(root);
    const by: Record<string, Problem | undefined> = Object.fromEntries(
      r.errors.map((e) => [e.file ?? "", e]),
    );
    expect(by[rlo]?.message).toBe(by["x.txt"]?.message);
    expect(by[rlo]?.hint).toBe(by["x.txt"]?.hint);
    const hints = new Set(
      ["prices/x.yaml", "x.txt", ".capdesk/lock.break"].map((f) => by[f]?.hint),
    );
    expect(hints.size).toBe(3);
    expect(by[".capdesk/lock.break"]?.hint).toBe(GUARD_HINT);
    expect(by[".capdesk/lock.break"]?.hint).toContain(".capdesk/lock.break");
  });
});

describe("CAP-008 doctor: no lock, no write, core files, the lock (criteria 25, 26, 28, 29)", () => {
  it("criterion 25: a lock held by a live process gives 0 findings and no BOOK_LOCKED", () => {
    const root = makeBook();
    const child = spawn(process.execPath, [
      "-e",
      "setTimeout(() => {}, 60000)",
    ]);
    children.push(child);
    writeFileSync(
      path.join(root, ".capdesk/lock"),
      `{"host":"${HOST}","pid":${String(child.pid)}}\n`,
    );
    const r = doctorJson(root);
    expect([r.code, r.errors]).toEqual([0, []]);
  });

  it(
    "criterion 26: a FIFO config, a symlinked install.json, and an install list naming ../outside.txt",
    () => {
      const fifo = makeBook();
      rmSync(path.join(fifo, CONFIG));
      mkfifo(path.join(fifo, CONFIG));
      const r = doctorJson(fifo);
      expect([r.code, r.errors]).toEqual([
        2,
        [
          {
            code: "CONFIG_INVALID",
            message: "the config file is not a regular file",
            file: CONFIG,
          },
          {
            code: "FILE_MODIFIED",
            message: "the ledgered path is not a regular file",
            file: CONFIG,
            hint: "restore it from git, or fix any fault listed for the file, then record it with capdesk ledger adopt",
          },
        ],
      ]);
      const link = makeBook();
      const outside = path.join(tempDir(), "install.json");
      writeFileSync(outside, installJson({}));
      symlinkSync(outside, path.join(link, INSTALL));
      expect(brief(doctorJson(link).errors)).toContain(
        `INSTALL_DRIFT ${INSTALL}`,
      );
      const listed = makeBook();
      writeFileSync(path.join(path.dirname(listed), "outside.txt"), "x");
      testWrite(listed, { [INSTALL]: installJson({ "../outside.txt": "x" }) });
      expect(brief(doctorJson(listed).errors)).toEqual([
        `INSTALL_DRIFT ${INSTALL}`,
      ]);
    },
    TIMEOUT,
  );

  it(
    "criterion 28: a symlink, FIFO or directory lock is exactly 1 FILE_UNTRACKED with the lock hint; a symlinked guard has the guard hint",
    () => {
      const outside = path.join(tempDir(), "marker.txt");
      writeFileSync(outside, "marker_from_outside");
      const makers: ((p: string) => void)[] = [
        (p) => symlinkSync(outside, p),
        (p) => mkfifo(p),
        (p) => {
          mkdirSync(p);
          writeFileSync(path.join(p, "x"), "x");
        },
      ];
      for (const make of makers) {
        const root = makeBook();
        make(path.join(root, ".capdesk/lock"));
        for (const r of [doctorJson(root), runDoctor(root, [])]) {
          expect(r.stdout + r.stderr).not.toContain("marker_from_outside");
        }
        const r = doctorJson(root);
        expect([r.code, r.errors]).toEqual([
          2,
          [
            {
              code: "FILE_UNTRACKED",
              message: "the entry is not in the ledger",
              file: ".capdesk/lock",
              hint: LOCK_HINT,
            },
          ],
        ]);
      }
      expect(readFileSync(outside, "utf8")).toBe("marker_from_outside");
      const guard = makeBook();
      symlinkSync(outside, path.join(guard, ".capdesk/lock.break"));
      const g = doctorJson(guard);
      expect([g.code, brief(g.errors), g.errors[0]?.hint]).toEqual([
        2,
        ["FILE_UNTRACKED .capdesk/lock.break"],
        GUARD_HINT,
      ]);
    },
    TIMEOUT,
  );

  it("criterion 29: a 65537-byte install.json is 1 INSTALL_DRIFT with the bound message, and AGENTS.md is untracked", () => {
    const root = makeBook();
    writeFileSync(path.join(root, "AGENTS.md"), "# a\n");
    testWrite(root, {
      [INSTALL]: padInstall(installJson({ "AGENTS.md": "# a\n" }), 65537),
    });
    const r = doctorJson(root);
    expect(r.code).toBe(2);
    expect(r.errors).toEqual([
      {
        code: "INSTALL_DRIFT",
        message: "the install file is larger than 65536 bytes",
        file: INSTALL,
        hint: "restore the file from git, or generate the harness adapter again",
      },
      {
        code: "FILE_UNTRACKED",
        message: "the entry is not in the ledger",
        file: "AGENTS.md",
        hint: "the core never reads this path: move it out of the book, or leave it",
      },
    ]);
  });

  it("criterion 29: a 65536-byte install.json is checked as usual", () => {
    const root = makeBook();
    writeFileSync(path.join(root, "AGENTS.md"), "# a\n");
    testWrite(root, {
      [INSTALL]: padInstall(installJson({ "AGENTS.md": "# a\n" }), 65536),
    });
    const r = doctorJson(root);
    expect([r.code, r.errors]).toEqual([0, []]);
  });
});

describe("CAP-008 doctor: the install list shape (R2, gf-arch37)", () => {
  const H = "a".repeat(64);
  const BS = String.fromCharCode(92);

  it(
    "an unsorted list, a duplicate path, a listed .capdesk/lock and a lone surrogate escape each give INSTALL_DRIFT naming install.json only",
    { timeout: 10_000 },
    () => {
      const lists = [
        `{"files":[{"path":"b.txt","sha256":"${H}"},{"path":"a.txt","sha256":"${H}"}]}`,
        `{"files":[{"path":"AGENTS.md","sha256":"${H}"},{"path":"AGENTS.md","sha256":"${H}"}]}`,
        `{"files":[{"path":".capdesk/lock","sha256":"${H}"}]}`,
        `{"files":[{"path":"AGENTS${BS}ud800.md","sha256":"${H}"}]}`,
        `{"files":[{"path":"AGENTS.md","sha256":"sha256:${H}"}]}`,
        `{"files":{}}`,
        "not json",
      ];
      for (const list of lists) {
        const root = makeBook();
        testWrite(root, { [INSTALL]: list });
        const r = doctorJson(root);
        expect([r.code, brief(r.errors)]).toEqual([
          2,
          [`INSTALL_DRIFT ${INSTALL}`],
        ]);
      }
    },
  );

  it("a listed path that is not a regular file is INSTALL_DRIFT naming it", () => {
    const root = makeBook();
    installFixture(root);
    rmSync(path.join(root, "AGENTS.md"));
    mkfifo(path.join(root, "AGENTS.md"));
    expect(brief(doctorJson(root).errors)).toEqual([
      "FILE_UNTRACKED AGENTS.md",
      "INSTALL_DRIFT AGENTS.md",
    ]);
  });
});

describe("CAP-008 doctor: the gate and containment", () => {
  it("a fresh book whose ledger is a FIFO gives exactly CHAIN_BROKEN with no line, in time, and the FIFO stays", () => {
    const root = makeBook();
    rmSync(path.join(root, LEDGER));
    mkfifo(path.join(root, LEDGER));
    const r = doctorJson(root);
    expect([r.code, brief(r.errors)]).toEqual([2, [`CHAIN_BROKEN ${LEDGER}`]]);
    expect(lstatSync(path.join(root, LEDGER)).isFIFO()).toBe(true);
  });

  it("--book at a directory without a ledger gives NOT_A_BOOK; --profile readonly runs; --approval is not applicable", () => {
    const dir = tempDir();
    const nb = runDoctor(dir);
    expect(nb.code).toBe(2);
    expect(
      (JSON.parse(nb.stdout) as { errors: { code: string }[] }).errors.map(
        (e) => e.code,
      ),
    ).toEqual(["NOT_A_BOOK"]);
    const root = makeBook();
    expect(runDoctor(root, ["--json", "--profile", "readonly"]).code).toBe(0);
    const ap = runDoctor(root, ["--json", "--approval", "x"]);
    expect(ap.code).toBe(2);
    expect(
      (JSON.parse(ap.stdout) as { errors: { code: string }[] }).errors.map(
        (e) => e.code,
      ),
    ).toEqual(["APPROVAL_NOT_APPLICABLE"]);
  });

  it("a dangling symlink ledger passes the existence check and is CHAIN_BROKEN", () => {
    const root = makeBook();
    rmSync(path.join(root, LEDGER));
    symlinkSync("nowhere", path.join(root, LEDGER));
    expect(brief(doctorJson(root).errors)).toEqual([`CHAIN_BROKEN ${LEDGER}`]);
  });

  it("S1 trigger 4: a forged ledger path holding LF is escaped, one capdesk: line per error, none forged", () => {
    const root = bookB();
    rewriteLine(root, 3, (e) => ({
      ...e,
      files: [{ op: "write", path: FORGED, sha256: "a".repeat(64) }],
    }));
    const json = doctorJson(root);
    expect(brief(json.errors)).toEqual([
      `FILE_MISSING ${FORGED}`,
      `UNCOMMITTED ${FORGED}`,
      "FILE_UNTRACKED b.txt",
    ]);
    const text = runDoctor(root, []);
    const lines = text.stderr.split("\n");
    expect(problemLines(text.stderr)).toHaveLength(json.errors.length);
    expect(lines.some((l) => l.startsWith("capdesk: OK: forged"))).toBe(false);
  });

  it("S1 trigger 4: a mode-000 directory whose name holds LF is escaped the same way", () => {
    const root = makeBook();
    mkdirSync(path.join(root, FORGED));
    chmodSync(path.join(root, FORGED), 0o000);
    try {
      const json = doctorJson(root);
      expect(brief(json.errors)).toEqual([`FILE_UNTRACKED ${FORGED}`]);
      const text = runDoctor(root, []);
      expect(problemLines(text.stderr)).toHaveLength(1);
      expect(
        text.stderr
          .split("\n")
          .some((l) => l.startsWith("capdesk: OK: forged")),
      ).toBe(false);
    } finally {
      chmodSync(path.join(root, FORGED), 0o700);
    }
  });

  it("doctor never creates or removes the lock or the guard", () => {
    const root = makeBook();
    runDoctor(root);
    expect(existsSync(path.join(root, ".capdesk/lock"))).toBe(false);
    expect(existsSync(path.join(root, ".capdesk/lock.break"))).toBe(false);
    renameSync(path.join(root, "unknowns.yaml"), path.join(root, "u.yaml"));
    expect(brief(doctorJson(root).errors)).toEqual([
      "FILE_UNTRACKED u.yaml",
      "FILE_MISSING unknowns.yaml",
    ]);
  });
});
