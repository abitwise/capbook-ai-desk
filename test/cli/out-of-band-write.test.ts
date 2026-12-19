// CAP-009 step 2a (ADR-0011, gf-arch24 and gf-arch52 Q1): every guarded write
// runs the doctor scan after the lock and is refused while a blocking finding is
// pending. errors[] holds exactly the blocking findings as doctor gives them;
// warnings[] holds the lock's warnings, then one OUT_OF_BAND_PENDING. Criteria
// 4, 5, 12 (write halves), 13 to 17, R-078-2, the garbage-ref pin, the registry
// and NFR-14. Synthetic temp books only.
import { spawnSync } from "node:child_process";
import {
  closeSync,
  constants,
  copyFileSync,
  existsSync,
  lstatSync,
  mkdirSync,
  openSync,
  readFileSync,
  rmSync,
  symlinkSync,
  unlinkSync,
  writeFileSync,
} from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, describe, expect, it } from "vitest";
import { DEFAULT_COMMANDS, type CommandSpec } from "../../src/cli/commands.js";
import { run, type Io } from "../../src/cli/main.js";
import { doctor } from "../../src/core/book/doctor.js";
import {
  bareSha256,
  entryLine,
  makeEntry,
  readLedger,
} from "../../src/core/book/ledger.js";
import { applyChanges } from "../../src/core/book/writer.js";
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
import {
  bookA,
  brief,
  failingHook,
  installFixture,
  mkfifo,
  testWrite as coreWrite,
  type Problem,
} from "../helpers/doctor.js";

const io: Io = {
  now: new Date(NOW),
  env: {},
  cwd: "/",
  host: HOST,
  pid: process.pid,
};

const LEDGER = ".capdesk/ledger.jsonl";
const OOB = {
  code: "OUT_OF_BAND_PENDING",
  message: "nothing was written: changes made outside capdesk are pending",
  hint: "run capdesk doctor and follow the hint of each listed path: record an allowed edit with capdesk ledger adopt <path>, restore a changed or deleted file from git, or move a new file out of the book; then run the command again",
};
const MARKER = "ZZMARKER-c09-7f3a";

/** The CAP-007 criterion 3 test write: one new file, `w.txt`. */
const writeCommand: CommandSpec = {
  name: "test write",
  summary: "Test command that writes 1 file",
  takesAsOf: false,
  opensBook: true,
  mutates: true,
  options: {},
  positionals: { min: 0, max: 0 },
  run: (args) => {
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
      () => new Map([["w.txt", new TextEncoder().encode("w\n")]]),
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

const REGISTRY = [...DEFAULT_COMMANDS, writeCommand];

interface Body {
  ok: boolean;
  data: Record<string, unknown>;
  errors: Problem[];
  warnings: Problem[];
}

async function write(root: string) {
  const r = await run(
    ["test", "write", "--book", root, "--json"],
    io,
    REGISTRY,
  );
  return { code: r.code, body: JSON.parse(r.stdout) as Body, raw: r };
}

/** The refusal ADR-0011 gf-arch52 Q1 names: exit 2, data {}, the one warning. */
function expectRefused(
  got: { code: number; body: Body },
  errors: Problem[],
): void {
  expect(got.code).toBe(2);
  expect(got.body.ok).toBe(false);
  expect(got.body.data).toEqual({});
  expect(got.body.errors).toEqual(errors);
  expect(got.body.warnings).toEqual([OOB]);
}

/** doctor's errors without GIT_FAILED and the config entries: the blocking set to compare. */
function doctorErrors(root: string): Problem[] {
  return doctor(root).errors;
}

/** Ledgers strategy.md through the writer, then edits it by hand: a pending OWNER_EDIT. */
function editStrategy(root: string, text: string): void {
  coreWrite(root, { "strategy.md": "# strategy\n" });
  writeFileSync(path.join(root, "strategy.md"), text);
}

const fifos: string[] = [];
afterEach(() => {
  for (const fifo of fifos.splice(0)) {
    try {
      closeSync(openSync(fifo, constants.O_WRONLY | constants.O_NONBLOCK));
    } catch {
      // no reader left
    }
  }
});

describe("criterion 4: a pending OWNER_EDIT refuses a write", () => {
  it("exits 2 with exactly the OWNER_EDIT finding and the OUT_OF_BAND_PENDING warning; the book is unchanged and no lock is left", async () => {
    const root = makeBook();
    editStrategy(root, "# edited by hand\n");
    const want = doctorErrors(root);
    expect(brief(want)).toEqual(["OWNER_EDIT strategy.md"]);
    const before = snapshot(root);
    const got = await write(root);
    expectRefused(got, want);
    expect(snapshot(root)).toEqual(before);
    expect(existsSync(path.join(root, ".capdesk/lock"))).toBe(false);
  });

  it("text mode prints the finding and the warning lines on stderr", async () => {
    const root = makeBook();
    editStrategy(root, "# edited by hand\n");
    const r = await run(["test", "write", "--book", root], io, REGISTRY);
    expect(r.code).toBe(2);
    expect(r.stdout).toBe("");
    expect(r.stderr).toBe(
      "capdesk: OWNER_EDIT: strategy.md was edited outside the core (file: strategy.md)\n" +
        "  hint: record the edit with capdesk ledger adopt\n" +
        `capdesk: OUT_OF_BAND_PENDING: ${OOB.message}\n` +
        `  hint: ${OOB.hint}\n`,
    );
  });
});

describe("criterion 5: a finding that does not block", () => {
  it("an untracked export in the book root: the write succeeds with no OUT_OF_BAND_PENDING", async () => {
    const root = makeBook();
    writeFileSync(path.join(root, "export.csv"), "a,b\n");
    const n = ledger(root).length;
    const got = await write(root);
    expect(got.code).toBe(0);
    expect(got.body.warnings).toEqual([]);
    expect(ledger(root)).toHaveLength(n + 1);
  });
});

describe("criterion 12: the break guard (write halves)", () => {
  it("a leftover regular .capdesk/lock.break and no lock: exit 0, no OUT_OF_BAND_PENDING, ledger +1, the guard byte-identical", async () => {
    const root = makeBook();
    const guard = path.join(root, ".capdesk/lock.break");
    writeFileSync(guard, "leftover\n");
    const n = ledger(root).length;
    const got = await write(root);
    expect(got.code).toBe(0);
    expect(got.body.warnings).toEqual([]);
    expect(ledger(root)).toHaveLength(n + 1);
    expect(readFileSync(guard, "utf8")).toBe("leftover\n");
  });

  it("a directory guard holding x: exit 2 with exactly FILE_UNTRACKED .capdesk/lock.break/x and the warning", async () => {
    const root = makeBook();
    mkdirSync(path.join(root, ".capdesk/lock.break"));
    writeFileSync(path.join(root, ".capdesk/lock.break/x"), "x\n");
    const before = snapshot(root);
    const got = await write(root);
    expectRefused(got, doctorErrors(root));
    expect(brief(got.body.errors)).toEqual([
      "FILE_UNTRACKED .capdesk/lock.break/x",
    ]);
    expect(snapshot(root)).toEqual(before);
  });
});

const DIST_WRITER = fileURLToPath(
  new URL("../../dist/core/book/writer.js", import.meta.url),
);

/** One write in a child process (dist writer), bounded by the test timeout. */
function childWrite(root: string) {
  const script = `
import { applyChanges } from ${JSON.stringify(DIST_WRITER)};
const r = applyChanges(${JSON.stringify(root)}, { command: "test write", profile: "interactive", run: null, now: ${JSON.stringify(NOW)}, pid: process.pid, host: "child" }, () => new Map([["w.txt", new TextEncoder().encode("w\\n")]]));
process.stdout.write(JSON.stringify(r));
`;
  const started = Date.now();
  const r = spawnSync(process.execPath, ["--input-type=module", "-e", script], {
    encoding: "utf8",
    timeout: 10_000,
    killSignal: "SIGKILL",
  });
  return { r, ms: Date.now() - started };
}

describe("criterion 13: a FIFO at a ledgered path refuses the write without hanging", () => {
  it("returns within 10 s, exit 2 with exactly FILE_MODIFIED unknowns.yaml and the warning; ledger +0, HEAD unchanged, the FIFO kept", async () => {
    const root = makeBook();
    const fifo = path.join(root, "unknowns.yaml");
    unlinkSync(fifo);
    mkfifo(fifo);
    fifos.push(fifo);
    const head = git(root, "rev-parse", "HEAD").trim();
    const n = ledger(root).length;
    const { r, ms } = childWrite(root);
    expect(r.error).toBeUndefined();
    expect(r.signal).toBeNull();
    expect(ms).toBeLessThan(10_000);
    const result = JSON.parse(r.stdout) as {
      ok: boolean;
      errors: Problem[];
      warnings: Problem[];
    };
    expect(result.ok).toBe(false);
    expect(brief(result.errors)).toEqual(["FILE_MODIFIED unknowns.yaml"]);
    expect(result.warnings).toEqual([OOB]);
    expect(ledger(root)).toHaveLength(n);
    expect(git(root, "rev-parse", "HEAD").trim()).toBe(head);
    expect(lstatSync(fifo).isFIFO()).toBe(true);
    // Through the CLI too: exit 2.
    const got = await write(root);
    expectRefused(got, result.errors);
  }, 30_000);
});

describe("criterion 14: an emptied or linked ledger", () => {
  it("book A with the ledger truncated to 0 bytes: exactly CHAIN_BROKEN line 1 and the warning; still 0 bytes, HEAD unchanged", async () => {
    const root = bookA();
    writeFileSync(path.join(root, LEDGER), "");
    const head = git(root, "rev-parse", "HEAD").trim();
    const got = await write(root);
    expectRefused(got, doctorErrors(root));
    expect(brief(got.body.errors)).toEqual([`CHAIN_BROKEN ${LEDGER}:1`]);
    expect(readFileSync(path.join(root, LEDGER))).toHaveLength(0);
    expect(git(root, "rev-parse", "HEAD").trim()).toBe(head);
  });

  it("a ledger that is a symlink to an outside copy: exactly NOT_A_BOOK, no warning, no lock, HEAD unchanged, the copy byte-identical", async () => {
    const root = makeBook();
    const outside = path.join(tempDir(), "ledger.jsonl");
    copyFileSync(path.join(root, LEDGER), outside);
    const copy = readFileSync(outside);
    rmSync(path.join(root, LEDGER));
    symlinkSync(outside, path.join(root, LEDGER));
    const head = git(root, "rev-parse", "HEAD").trim();
    const got = await write(root);
    expect(got.code).toBe(2);
    expect(got.body.errors.map((e) => e.code)).toEqual(["NOT_A_BOOK"]);
    expect(got.body.warnings).toEqual([]);
    expect(existsSync(path.join(root, ".capdesk/lock"))).toBe(false);
    expect(git(root, "rev-parse", "HEAD").trim()).toBe(head);
    expect(readFileSync(outside)).toEqual(copy);
  });
});

describe("criterion 15: a cut tail", () => {
  it("book A with line 3 removed: exactly CHAIN_BROKEN line 3 and the warning; 2 lines kept, HEAD unchanged", async () => {
    const root = bookA();
    const file = path.join(root, LEDGER);
    const lines = readFileSync(file, "utf8").split("\n");
    writeFileSync(file, `${lines.slice(0, 2).join("\n")}\n`);
    const head = git(root, "rev-parse", "HEAD").trim();
    const got = await write(root);
    expectRefused(got, doctorErrors(root));
    expect(brief(got.body.errors)).toEqual([`CHAIN_BROKEN ${LEDGER}:3`]);
    expect(ledger(root)).toHaveLength(2);
    expect(git(root, "rev-parse", "HEAD").trim()).toBe(head);
  }, 10_000);
});

describe("criterion 16: git unreadable does not refuse at step 2a", () => {
  it("autocommit true, .git removed: exit 1 GIT_FAILED, no OUT_OF_BAND_PENDING or CHAIN_BROKEN, ledger +1", async () => {
    const root = makeBook();
    rmSync(path.join(root, ".git"), { recursive: true, force: true });
    const n = ledger(root).length;
    const got = await write(root);
    expect(got.code).toBe(1);
    expect(got.body.errors.map((e) => e.code)).toEqual(["GIT_FAILED"]);
    expect(got.body.warnings).toEqual([]);
    expect(ledger(root)).toHaveLength(n + 1);
  });
});

describe("criterion 17: order, no cap, blocking findings only", () => {
  it("250 untracked prices/u000.yaml to u249.yaml: exactly 250 FILE_UNTRACKED in byCodeUnit order, no errors_total, the warning, the book unchanged", async () => {
    const root = makeBook();
    mkdirSync(path.join(root, "prices"), { recursive: true });
    const names: string[] = [];
    for (let i = 249; i >= 0; i--) {
      const name = `prices/u${String(i).padStart(3, "0")}.yaml`;
      writeFileSync(path.join(root, name), "x: 1\n");
      names.push(name);
    }
    names.sort();
    const before = snapshot(root);
    const got = await write(root);
    expectRefused(got, doctorErrors(root));
    expect(got.body.errors.map((e) => `${e.code} ${e.file ?? ""}`)).toEqual(
      names.map((n) => `FILE_UNTRACKED ${n}`),
    );
    expect(got.body.data).not.toHaveProperty("errors_total");
    expect(snapshot(root)).toEqual(before);
  });

  it("a pending INSTALL_DRIFT and a pending UNCOMMITTED: the write exits 0 with neither code anywhere", async () => {
    const root = makeBook();
    installFixture(root);
    writeFileSync(path.join(root, "AGENTS.md"), "# changed\n");
    const hook = failingHook(root);
    expect(coreWrite(root, { "c.txt": "c\n" })).toBe(false);
    rmSync(hook);
    const codes = doctorErrors(root).map((e) => e.code);
    expect(codes).toContain("INSTALL_DRIFT");
    expect(codes).toContain("UNCOMMITTED");
    const got = await write(root);
    expect(got.code).toBe(0);
    const seen = [...got.body.errors, ...got.body.warnings].map((e) => e.code);
    expect(seen).not.toContain("INSTALL_DRIFT");
    expect(seen).not.toContain("UNCOMMITTED");
  });
});

/** Ledger line 1 tampered as `tamper` gives it; the ledger keeps its other bytes. */
function tamperLine1(root: string, tamper: (line: Buffer) => Buffer): void {
  const file = path.join(root, LEDGER);
  const bytes = readFileSync(file);
  const end = bytes.indexOf(0x0a);
  writeFileSync(
    file,
    Buffer.concat([tamper(bytes.subarray(0, end)), bytes.subarray(end)]),
  );
}

function commitAll(root: string): void {
  git(root, "add", "-A");
  git(
    root,
    "-c",
    "user.name=t",
    "-c",
    "user.email=t@t.invalid",
    "commit",
    "-q",
    "-m",
    "hand commit",
  );
}

/** Replaces the first occurrence of `from` in `line` with `to` (bytes). */
function swap(line: Buffer, from: string, to: Buffer): Buffer {
  const at = line.indexOf(from);
  if (at === -1) throw new Error("swap: not found");
  return Buffer.concat([
    line.subarray(0, at),
    to,
    line.subarray(at + Buffer.byteLength(from)),
  ]);
}

describe("R-078-2: a non-canonical ledger line is refused before any byte is written", () => {
  const tampers: [string, (line: Buffer) => Buffer][] = [
    ["CRLF", (l) => Buffer.concat([l, Buffer.from("\r")])],
    ["a leading space", (l) => Buffer.concat([Buffer.from(" "), l])],
    ["a UTF-8 BOM", (l) => Buffer.concat([Buffer.from([0xef, 0xbb, 0xbf]), l])],
    [
      "an FF byte in a string",
      (l) => swap(l, '"init"', Buffer.from([0x22, 0x69, 0xff, 0x22])),
    ],
    [
      "C3 28 in a string",
      (l) => swap(l, '"init"', Buffer.from([0x22, 0xc3, 0x28, 0x22])),
    ],
  ];
  for (const [label, tamper] of tampers) {
    for (const committed of [false, true]) {
      it(`${label}, ${committed ? "committed as HEAD" : "uncommitted"}: exit 2, CHAIN_BROKEN line 1, the ledger and HEAD unchanged`, async () => {
        const root = makeBook();
        tamperLine1(root, tamper);
        if (committed) commitAll(root);
        const bytes = readFileSync(path.join(root, LEDGER));
        const head = git(root, "rev-parse", "HEAD").trim();
        const got = await write(root);
        expectRefused(got, doctorErrors(root));
        expect(brief(got.body.errors)).toEqual([`CHAIN_BROKEN ${LEDGER}:1`]);
        expect(readFileSync(path.join(root, LEDGER))).toEqual(bytes);
        expect(git(root, "rev-parse", "HEAD").trim()).toBe(head);
      });
    }
  }
});

/** Ledger line `n` (1-based, no LF) replaced by `edit` of it; the other bytes kept. */
function editLine(root: string, n: number, edit: (line: string) => string) {
  const file = path.join(root, LEDGER);
  const lines = readFileSync(file, "utf8").split("\n");
  const at = n - 1;
  const before = lines[at] as string;
  const after = edit(before);
  if (after === before) throw new Error("editLine: no change");
  lines[at] = after;
  writeFileSync(file, lines.join("\n"));
}

/** A space after the opening brace: the same value, not canonical (R-078-2 class). */
const spaced = (line: string) => line.replace(/^\{/, "{ ");

// ADR-0004 and ADR-0011 gf-arch54 (Architect note e1ded031, guards f to j): step
// 2a checks every line, the lines in HEAD's proven prefix included. A future
// prefix skip would let (f) and (g) through; it needs an owner decision first.
describe("gf-arch54: step 2a skips no ledger line", () => {
  async function expectBrokenAt(
    root: string,
    line: number,
    prepare: () => void,
  ): Promise<void> {
    prepare();
    const before = snapshot(root);
    const got = await write(root);
    expectRefused(got, doctorErrors(root));
    expect(brief(got.body.errors)).toEqual([
      `CHAIN_BROKEN ${LEDGER}:${String(line)}`,
    ]);
    expect(snapshot(root)).toEqual(before);
  }

  it("(f) b.txt edited and line 3's sha256 set to match, hash not recomputed, both git-committed: CHAIN_BROKEN line 3", async () => {
    const root = bookA();
    await expectBrokenAt(root, 3, () => {
      const old = bareSha256(readFileSync(path.join(root, "b.txt")));
      writeFileSync(path.join(root, "b.txt"), "b edited\n");
      const now = bareSha256(readFileSync(path.join(root, "b.txt")));
      editLine(root, 3, (l) => l.replace(old, now));
      commitAll(root);
    });
  });

  it("(g) a non-canonical line 3, git-committed: CHAIN_BROKEN line 3", async () => {
    const root = bookA();
    await expectBrokenAt(root, 3, () => {
      editLine(root, 3, spaced);
      commitAll(root);
    });
  });

  it("(h) committed line 2's sha256 edited, not committed: CHAIN_BROKEN line 2", async () => {
    const root = bookA();
    await expectBrokenAt(root, 2, () => {
      const sha = bareSha256(readFileSync(path.join(root, "a.txt")));
      editLine(root, 2, (l) => l.replace(sha, "f".repeat(64)));
    });
  });

  it("(i) an appended uncommitted non-canonical line 4: CHAIN_BROKEN line 4", async () => {
    const root = bookA();
    await expectBrokenAt(root, 4, () => {
      const entry = makeEntry(readLedger(root).at(-1), {
        at: NOW,
        command: "test write",
        profile: "interactive",
        run: null,
        files: [
          {
            op: "write",
            path: "b.txt",
            sha256: bareSha256(readFileSync(path.join(root, "b.txt"))),
          },
        ],
      });
      const file = path.join(root, LEDGER);
      writeFileSync(
        file,
        `${readFileSync(file, "utf8")}${spaced(entryLine(entry))}`,
      );
    });
  });

  it("(j) no HEAD commit (an unborn branch) and a non-canonical line 1: CHAIN_BROKEN line 1", async () => {
    const root = makeBook();
    await expectBrokenAt(root, 1, () => {
      git(root, "symbolic-ref", "HEAD", "refs/heads/unborn-c09");
      expect(() => git(root, "rev-parse", "-q", "--verify", "HEAD")).toThrow();
      editLine(root, 1, spaced);
    });
    expect(() => git(root, "rev-parse", "-q", "--verify", "HEAD")).toThrow();
  });
});

describe("the garbage-ref pin (Security re-rates it)", () => {
  it("a branch ref holding garbage and nothing else pending: no OUT_OF_BAND_PENDING; the write ends GIT_FAILED (exit 1) at step 5", async () => {
    const root = makeBook();
    const ref = git(root, "symbolic-ref", "HEAD").trim();
    writeFileSync(path.join(root, ".git", ref), "garbage\n");
    const got = await write(root);
    expect(got.body.warnings).toEqual([]);
    expect(got.code).toBe(1);
    expect(got.body.errors.map((e) => e.code)).toEqual(["GIT_FAILED"]);
  });
});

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

describe("every registered writer runs step 2a", () => {
  const writers = REGISTRY.filter(
    (s) =>
      s.mutates &&
      s.opensBook &&
      s.name !== "ledger adopt" &&
      s.name !== "adapter generate", // exempt too (ADR-0011); test/cli/adapter-generate.test.ts pins it
  );
  it("the set is not empty", () => {
    expect(writers.length).toBeGreaterThan(0);
  });
  for (const spec of writers) {
    it(`${spec.name} is refused on a pending OWNER_EDIT`, async () => {
      const root = makeBook();
      editStrategy(root, "# edited\n");
      const before = snapshot(root);
      const argv = [
        ...spec.name.split(" "),
        ...(spec.requiredFlags ?? []).flatMap((f) => [
          `--${f}`,
          FLAG_VALUE[f] ?? "x",
        ]),
        ...(FORM_FLAGS[spec.name] ?? []),
        ...Array<string>(spec.positionals.min).fill("x"),
        ...(spec.gated?.({}) === true ? ["--approval", "ok"] : []),
        "--book",
        root,
        "--json",
      ];
      const r = await run(argv, io, REGISTRY);
      const body = JSON.parse(r.stdout) as Body;
      expect(r.code).toBe(2);
      expect(brief(body.errors)).toEqual(["OWNER_EDIT strategy.md"]);
      expect(body.warnings).toEqual([OOB]);
      expect(snapshot(root)).toEqual(before);
    });
  }
});

describe("NFR-14: no book bytes in a message or hint", () => {
  it("a marker in an edited strategy.md and in a tampered ledger line appears in no output, text or --json", async () => {
    const edited = makeBook();
    editStrategy(edited, `# ${MARKER}\n`);
    const tampered = makeBook();
    tamperLine1(tampered, (l) => swap(l, '"init"', Buffer.from(`"${MARKER}"`)));
    for (const root of [edited, tampered]) {
      for (const json of [false, true]) {
        const r = await run(
          ["test", "write", "--book", root, ...(json ? ["--json"] : [])],
          io,
          REGISTRY,
        );
        expect(r.code).toBe(2);
        expect(r.stdout + r.stderr).not.toContain(MARKER);
      }
    }
  });
});
