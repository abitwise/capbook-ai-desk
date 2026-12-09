// CAP-008 T4 (ADR-0004 gf-arch24 item 5; Security gf-sec1 section 4): the
// read-only git calls doctor makes. node:child_process is wrapped: every git
// argv is recorded, and a test can make the call for one subcommand throw a
// chosen value. Every other call runs real git on a temp book.
import { chmodSync, existsSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { beforeEach, describe, expect, it, vi } from "vitest";

type RealCp = typeof import("node:child_process");

const rec = vi.hoisted(() => ({
  /** Each git argv after the fixed flags (the subcommand first). */
  calls: [] as string[][],
  /** Throw `value` from the first call whose subcommand is `sub` (and argv holds `holding`). */
  fault: undefined as
    { sub: string; holding?: string; value: () => unknown } | undefined,
  /** Replace the stdout of calls to `sub`. */
  output: undefined as { sub: string; bytes: Buffer } | undefined,
}));

vi.mock("node:child_process", async (importOriginal) => {
  const real = await importOriginal<RealCp>();
  const wrapped = {
    ...real,
    execFileSync: ((file: string, args: readonly string[], opts: object) => {
      if (file === "git") {
        const at = args.findIndex((a) => a.startsWith("--work-tree="));
        const rest = at === -1 ? [...args] : args.slice(at + 1);
        rec.calls.push(rest);
        const f = rec.fault;
        if (
          f !== undefined &&
          rest[0] === f.sub &&
          (f.holding === undefined || rest.includes(f.holding))
        ) {
          throw f.value();
        }
        if (rec.output !== undefined && rest[0] === rec.output.sub) {
          return rec.output.bytes;
        }
      }
      return real.execFileSync(file, args, opts as never);
    }) as RealCp["execFileSync"],
  };
  return { ...wrapped, default: wrapped };
});

const { gitRead, headBlob, headState } =
  await import("../../../src/core/book/git.js");
const { doctor } = await import("../../../src/core/book/doctor.js");
const helpers = await import("../../helpers/book.js");
const doctorHelpers = await import("../../helpers/doctor.js");
const { tempDir, git } = helpers;

/** A book made by init, with init's own git calls cleared from the record. */
function makeBook(): string {
  const root = helpers.makeBook();
  rec.calls = [];
  return root;
}

const LF = "\n";
const FORGED = `a${LF}capdesk: OK: forged`;
const SECURITY = `Command failed: git ls-tree -- ${FORGED}${LF}fatal: x`;
const REFUSAL = "gitRead: git subcommand not allowed";

beforeEach(() => {
  rec.calls = [];
  rec.fault = undefined;
  rec.output = undefined;
});

const thrown: [string, () => unknown][] = [
  ["an Error", () => new Error(SECURITY)],
  ["a string", () => SECURITY],
  [
    "an object with a throwing message getter",
    () =>
      Object.defineProperty(new Error("x"), "message", {
        get() {
          throw new Error(SECURITY);
        },
      }),
  ],
  [
    "ENOBUFS",
    () =>
      Object.assign(new Error(SECURITY), {
        code: "ENOBUFS",
        stdout: Buffer.from(FORGED),
        stderr: Buffer.from("fatal: x"),
      }),
  ],
];

describe("gitRead refuses every subcommand but rev-parse, cat-file and ls-tree", () => {
  it("throws the fixed TypeError for status before running anything", () => {
    const root = makeBook();
    let err: unknown;
    try {
      gitRead(root, ["status", FORGED]);
    } catch (e) {
      err = e;
    }
    expect(err).toBeInstanceOf(TypeError);
    expect((err as Error).message).toBe(REFUSAL);
    expect((err as Error).message).not.toContain("forged");
    expect(rec.calls).toEqual([]);
  });

  it("refuses cat-file with --textconv or --filters, and an empty argv", () => {
    const root = makeBook();
    for (const args of [
      ["cat-file", "--textconv", "HEAD:a"],
      ["cat-file", "--filters", "HEAD:a"],
      ["cat-file", "--textconv=x", "HEAD:a"],
      [],
      ["add", "-A"],
    ]) {
      expect(() => gitRead(root, args)).toThrow(new TypeError(REFUSAL));
    }
    expect(rec.calls).toEqual([]);
  });

  it("returns the bytes of an allowed call through the fixed flags", () => {
    const root = makeBook();
    const result = gitRead(root, ["rev-parse", "--git-dir"]);
    expect(result.ok).toBe(true);
    expect(rec.calls).toEqual([["rev-parse", "--git-dir"]]);
  });
});

describe("headState and headBlob contain every git failure (gf-sec1 section 4)", () => {
  for (const sub of ["ls-tree", "cat-file", "rev-parse"]) {
    for (const [label, value] of thrown) {
      it(`gives failed, echoing nothing, when ${sub} throws ${label}`, () => {
        const root = makeBook();
        rec.fault = { sub, value };
        const result =
          sub === "rev-parse"
            ? headState(root)
            : headBlob(root, "instruments.yaml");
        expect(result).toEqual({ state: "failed" });
        expect(JSON.stringify(result)).not.toMatch(/forged|fatal/);
      });
    }
  }

  it("headState gives commit on a book, unborn on a fresh repository, failed without .git and failed without git on PATH", () => {
    const book = makeBook();
    expect(headState(book)).toEqual({ state: "commit" });
    const fresh = tempDir();
    git(fresh, "init", "-q");
    expect(headState(fresh)).toEqual({ state: "unborn" });
    const gone = makeBook();
    rmSync(path.join(gone, ".git"), { recursive: true, force: true });
    expect(headState(gone)).toEqual({ state: "failed" });
    rec.fault = {
      sub: "rev-parse",
      value: () =>
        Object.assign(new Error("spawnSync git ENOENT"), { code: "ENOENT" }),
    };
    expect(headState(book)).toEqual({ state: "failed" });
  });

  it("headBlob gives the blob bytes, absent for a path HEAD lacks, other for a tree", () => {
    const root = makeBook();
    const blob = headBlob(root, "instruments.yaml");
    expect(blob.state).toBe("blob");
    if (blob.state === "blob") expect(blob.bytes.toString()).toBe("[]\n");
    expect(headBlob(root, "nope.txt")).toEqual({ state: "absent" });
    expect(headBlob(root, ".capdesk")).toEqual({ state: "other" });
  });

  it("finds a nested path and matches its path bytes exactly", () => {
    const root = makeBook();
    writeFileSync(path.join(root, ".capdesk", "x"), "x");
    git(root, "add", "-f", ".capdesk/x");
    git(
      root,
      "-c",
      "user.name=t",
      "-c",
      "user.email=t@t",
      "commit",
      "-qm",
      "x",
    );
    const blob = headBlob(root, ".capdesk/x");
    expect(blob.state).toBe("blob");
  });

  it("gives failed with no cat-file for an id that is not hex, or holding LF", () => {
    const root = makeBook();
    for (const id of ["../x", `${"a".repeat(39)}${LF}`]) {
      rec.calls = [];
      rec.output = {
        sub: "ls-tree",
        bytes: Buffer.from(`100644 blob ${id}\tinstruments.yaml\0`),
      };
      expect(headBlob(root, "instruments.yaml")).toEqual({ state: "failed" });
      expect(rec.calls.filter((c) => c[0] === "cat-file")).toEqual([]);
    }
  });

  it("gives other with no cat-file for type tree, and absent for a record of another path", () => {
    const root = makeBook();
    const id = "a".repeat(40);
    rec.output = {
      sub: "ls-tree",
      bytes: Buffer.from(`040000 tree ${id}\tinstruments.yaml\0`),
    };
    expect(headBlob(root, "instruments.yaml")).toEqual({ state: "other" });
    rec.output = {
      sub: "ls-tree",
      bytes: Buffer.from(`100644 blob ${id}\tinstruments.yamlx\0`),
    };
    expect(headBlob(root, "instruments.yaml")).toEqual({ state: "absent" });
    expect(rec.calls.filter((c) => c[0] === "cat-file")).toEqual([]);
  });

  it("never passes --textconv or --filters to cat-file and runs only allowed subcommands", () => {
    const root = makeBook();
    headState(root);
    headBlob(root, "instruments.yaml");
    expect([...new Set(rec.calls.map((c) => c[0]))].sort()).toEqual([
      "cat-file",
      "ls-tree",
      "rev-parse",
    ]);
    for (const c of rec.calls) {
      expect(c.some((a) => /^--(textconv|filters)/.test(a))).toBe(false);
    }
  });
});

describe("doctor's git calls (criterion 25 bullet 3; core.fsmonitor)", () => {
  /** Every subcommand of the calls recorded, sorted and unique. */
  function subcommands(): string[] {
    return [...new Set(rec.calls.map((c) => c[0] ?? ""))].sort();
  }

  it("runs only rev-parse, cat-file without --textconv or --filters, and ls-tree on books A, B and an unborn repository", () => {
    const a = doctorHelpers.bookA();
    const b = doctorHelpers.bookB();
    const unborn = makeBook();
    rmSync(path.join(unborn, ".git"), { recursive: true, force: true });
    git(unborn, "init", "-q");
    for (const root of [a, b, unborn]) {
      rec.calls = [];
      doctor(root);
      expect(rec.calls.length).toBeGreaterThan(0);
      for (const sub of subcommands()) {
        expect(["cat-file", "ls-tree", "rev-parse"]).toContain(sub);
      }
      for (const c of rec.calls) {
        expect(c.some((x) => /^--(textconv|filters)/.test(x))).toBe(false);
      }
    }
  }, 10_000);

  it("a committed 2 MiB ledgered file gives no UNCOMMITTED and no GIT_FAILED", () => {
    const root = makeBook();
    doctorHelpers.testWrite(root, {
      "big.bin": new Uint8Array(2097152).fill(7),
    });
    expect(doctor(root).errors).toEqual([]);
  });

  it("a core.fsmonitor hook in .git/config is never run by doctor", () => {
    const root = makeBook();
    const dir = tempDir();
    const marker = path.join(dir, "marker");
    const hook = path.join(dir, "fsmonitor.sh");
    writeFileSync(hook, `#!/bin/sh\necho ran > ${JSON.stringify(marker)}\n`);
    chmodSync(hook, 0o755);
    git(root, "config", "core.fsmonitor", hook);
    expect(doctor(root).errors).toEqual([]);
    expect(existsSync(marker)).toBe(false);
    // Control: a command that refreshes the index does run the hook.
    try {
      git(root, "status", "--porcelain");
    } catch {
      // the hook's output is not a valid fsmonitor reply; it still ran
    }
    expect(existsSync(marker)).toBe(true);
  });
});
