// CAP-104 (ADR-0004 gf-arch67): after `git commit` exits 0, commitBook checks
// that HEAD holds the ledgered state of every scope path; a mismatch or a
// failed check read is GIT_FAILED with the second fixed pair, exit 1, and
// nothing is reset. Races are deterministic: a pre-commit hook that rewrites a
// path and runs `git add` on it (a pathspec commit takes it). node:child_process
// is a passthrough that records every git call commitBook makes, and can fail
// one read-only call (those with a time limit) at a time.
import {
  chmodSync,
  existsSync,
  mkdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import path from "node:path";
import { beforeEach, describe, expect, it, vi } from "vitest";

interface Call {
  /** The args after the fixed flags and any leading `-c k=v` pairs. */
  rest: string[];
  timeout: unknown;
  killSignal: unknown;
}

const rec = vi.hoisted(() => ({
  calls: [] as Call[],
  fault: undefined as
    | {
        match: (rest: string[]) => boolean;
        timedOut: boolean;
      }
    | undefined,
}));

vi.mock("node:child_process", async (importOriginal) => {
  const real = await importOriginal<typeof import("node:child_process")>();
  return {
    ...real,
    execFileSync: ((file: string, args: readonly string[], opts: unknown) => {
      if (file === "git" && args.some((a) => a.startsWith("--work-tree="))) {
        const o = (opts ?? {}) as { timeout?: unknown; killSignal?: unknown };
        let rest = args.filter(
          (a) =>
            a !== "--literal-pathspecs" &&
            !a.startsWith("--git-dir=") &&
            !a.startsWith("--work-tree="),
        );
        while (rest[0] === "-c") rest = rest.slice(2);
        rec.calls.push({ rest, timeout: o.timeout, killSignal: o.killSignal });
        if (o.timeout !== undefined && rec.fault?.match(rest)) {
          const err = new Error("injected") as Error & { code?: string };
          err.code = rec.fault.timedOut ? "ETIMEDOUT" : undefined;
          throw err;
        }
      }
      return real.execFileSync(file, args, opts as undefined);
    }) as typeof real.execFileSync,
  };
});

const { run } = await import("../../../src/cli/main.js");
const { commitBook, gitInit } = await import("../../../src/core/book/git.js");
const { appendEntry, bareSha256, makeEntry, readLedger } =
  await import("../../../src/core/book/ledger.js");
const { applyChanges } = await import("../../../src/core/book/writer.js");
const { storeScopedVersion } =
  await import("../../../src/core/positions/store.js");
const { stringifyBook } = await import("../../../src/core/model/yaml.js");
const { commitCount, git, HOST, ledger, makeBook, NOW, tempDir } =
  await import("../../helpers/book.js");
const { testWrite } = await import("../../helpers/doctor.js");
const { importOrigin } = await import("../../helpers/versions.js");

type LedgerEntry = import("../../../src/core/book/ledger.js").LedgerEntry;
type LedgerFile = import("../../../src/core/book/ledger.js").LedgerFile;

/** The second fixed GIT_FAILED pair, byte for byte (ADR-0004 gf-arch67 item 4). */
const PAIR = {
  code: "GIT_FAILED",
  message: "git could not confirm that the commit matches the ledger",
  hint: "a file may have changed while capdesk committed it; run capdesk doctor",
};
/** The first pair (a failed commit), unchanged. */
const FIRST = {
  code: "GIT_FAILED",
  message: "git could not commit the change",
  hint: "files and ledger are consistent; the next successful write commits them",
};

const ctx = {
  command: "test write",
  profile: "interactive" as const,
  run: null,
  now: NOW,
  pid: process.pid,
  host: HOST,
};

function write(root: string, files: Record<string, string | null>) {
  return applyChanges(
    root,
    ctx,
    () =>
      new Map(
        Object.entries(files).map(([p, v]) => [
          p,
          v === null ? null : new TextEncoder().encode(v),
        ]),
      ),
  );
}

/** A pre-commit hook (POSIX sh, mode 755) running `body`; it touches a marker outside the book first. */
function hook(root: string, body: string): string {
  const marker = path.join(tempDir(), "hook-ran");
  const file = path.join(root, ".git", "hooks", "pre-commit");
  mkdirSync(path.dirname(file), { recursive: true });
  writeFileSync(
    file,
    `#!/bin/sh\nset -e\n: > '${marker}'\ncd '${root}'\n${body}`,
  );
  chmodSync(file, 0o755);
  return marker;
}

/**
 * The restore variant: the hook stages `raced` for `rel` and puts the written
 * bytes back on disk, so HEAD differs from the ledger and the disk does not.
 */
function racingHook(root: string, rel: string, extra = ""): string {
  const save = path.join(tempDir(), "saved");
  return hook(
    root,
    `${extra}cp -- '${rel}' '${save}'\nprintf 'raced\\n' > '${rel}'\ngit add -f -- '${rel}'\ncp -- '${save}' '${rel}'\n`,
  );
}

async function doctorBrief(
  root: string,
): Promise<{ code: number; list: string[] }> {
  const r = await run(["doctor", "--book", root, "--json"], {
    now: new Date(NOW),
    env: {},
    cwd: "/",
    host: HOST,
    pid: process.pid,
  });
  const body = JSON.parse(r.stdout) as {
    errors: { code: string; file?: string }[];
  };
  return {
    code: r.code,
    list: body.errors.map((e) => `${e.code}:${e.file ?? ""}`),
  };
}

const head = (root: string) => git(root, "rev-parse", "HEAD").trim();

/** The calls after the one whose rest[0] is `commit`; undefined if none. */
function afterCommit(calls: Call[]): Call[] | undefined {
  const at = calls.findIndex((c) => c.rest[0] === "commit");
  return at === -1 ? undefined : calls.slice(at + 1);
}

const REPAIR = new Set([
  "add",
  "update-index",
  "status",
  "reset",
  "commit",
  "commit-tree",
]);

/** Every call after the commit is a bounded gitRead of ls-tree or cat-file blob. */
function onlyBoundedReads(after: Call[]): void {
  for (const c of after) {
    expect([c.timeout, c.killSignal]).toEqual([10000, "SIGKILL"]);
    expect(["ls-tree", "cat-file blob"]).toContain(
      c.rest[0] === "cat-file" ? c.rest.slice(0, 2).join(" ") : c.rest[0],
    );
  }
  expect(after.filter((c) => REPAIR.has(c.rest[0] ?? ""))).toEqual([]);
}

beforeEach(() => {
  rec.calls.length = 0;
  rec.fault = undefined;
});

describe("criterion 1: a pre-commit hook stages other bytes for a written path", () => {
  it("exactly the pair; files and entry stay; +1 commit on the old HEAD; doctor lists UNCOMMITTED", async () => {
    const root = makeBook();
    const n = ledger(root).length;
    const commits = commitCount(root);
    const old = head(root);
    const marker = racingHook(root, "w.txt");
    const result = write(root, { "w.txt": "w\n", "x.txt": "x\n" });
    expect(result).toEqual({ ok: false, errors: [PAIR], warnings: [] });
    expect(existsSync(marker)).toBe(true);
    expect(readFileSync(path.join(root, "w.txt"), "utf8")).toBe("w\n");
    expect(readFileSync(path.join(root, "x.txt"), "utf8")).toBe("x\n");
    expect(ledger(root)).toHaveLength(n + 1);
    expect(commitCount(root)).toBe(commits + 1);
    expect(git(root, "rev-parse", "HEAD^").trim()).toBe(old);
    expect(git(root, "show", "HEAD:w.txt")).toBe("raced\n");
    const doc = await doctorBrief(root);
    expect(doc.list).toEqual(["UNCOMMITTED:w.txt"]);
    expect(doc.code).toBe(2);
  });
});

describe("criterion 3: a delete the hook undoes", () => {
  it("exactly the pair", () => {
    const root = makeBook();
    expect(testWrite(root, { "d.txt": "d\n" })).toBe(true);
    const marker = hook(
      root,
      "printf 'back\\n' > d.txt\ngit add -f -- d.txt\n",
    );
    const commits = commitCount(root);
    const result = write(root, { "d.txt": null });
    expect(result).toEqual({ ok: false, errors: [PAIR], warnings: [] });
    expect(existsSync(marker)).toBe(true);
    expect(commitCount(root)).toBe(commits + 1);
  });
});

describe("criterion 5: a check read that fails or times out", () => {
  const faults: [string, (r: string[]) => boolean][] = [
    ["ls-tree naming w.txt", (r) => r[0] === "ls-tree" && r.includes("w.txt")],
    [
      "cat-file blob",
      (r) =>
        r[0] === "cat-file" &&
        r[1] === "blob" &&
        afterCommit(rec.calls) !== undefined,
    ],
  ];
  for (const [label, match] of faults) {
    for (const timedOut of [false, true]) {
      it(`${label} ${timedOut ? "timing out" : "failing"}: exactly the pair; the commit stays`, () => {
        const root = makeBook();
        const commits = commitCount(root);
        rec.fault = { match, timedOut };
        rec.calls.length = 0;
        const result = write(root, { "w.txt": "w\n" });
        rec.fault = undefined;
        expect(result).toEqual({ ok: false, errors: [PAIR], warnings: [] });
        expect(commitCount(root)).toBe(commits + 1);
        expect(git(root, "show", "HEAD:w.txt")).toBe("w\n");
      });
    }
  }
});

describe("criterion 6: after the commit, bounded reads only and no repair", () => {
  it("a clean write: at least 2 reads after the commit, each ls-tree or cat-file blob through gitRead", () => {
    const root = makeBook();
    rec.calls.length = 0;
    expect(write(root, { "w.txt": "w\n" }).ok).toBe(true);
    const after = afterCommit(rec.calls);
    expect(after).toBeDefined();
    if (after === undefined) return;
    expect(after.length).toBeGreaterThanOrEqual(2);
    onlyBoundedReads(after);
  });

  it("the criterion 1 write: the same, and nothing after the commit repairs", () => {
    const root = makeBook();
    racingHook(root, "w.txt");
    rec.calls.length = 0;
    expect(write(root, { "w.txt": "w\n" })).toEqual({
      ok: false,
      errors: [PAIR],
      warnings: [],
    });
    const after = afterCommit(rec.calls);
    expect(after).toBeDefined();
    if (after === undefined) return;
    expect(after.length).toBeGreaterThanOrEqual(1);
    onlyBoundedReads(after);
  });
});

/** A git repo with a .capdesk dir and no commit (git.test.ts's shape). */
function repo(): string {
  const root = tempDir();
  mkdirSync(path.join(root, ".capdesk"));
  gitInit(root);
  return root;
}

/** Writes the files, appends one ledger entry for them, returns every entry (git.test.ts's shape). */
function record(
  root: string,
  files: Record<string, string | Uint8Array | null>,
): LedgerEntry[] {
  const listed: LedgerFile[] = [];
  for (const [p, data] of Object.entries(files)) {
    if (data === null) {
      rmSync(path.join(root, p), { force: true });
      listed.push({ op: "delete", path: p, sha256: null });
    } else {
      writeFileSync(path.join(root, p), data);
      listed.push({ op: "write", path: p, sha256: bareSha256(data) });
    }
  }
  appendEntry(
    root,
    makeEntry(readLedger(root).at(-1), {
      at: NOW,
      command: "test write",
      profile: "interactive",
      run: null,
      files: listed,
    }),
  );
  return readLedger(root);
}

describe("criterion 7: no false positive", () => {
  it("a clean applyChanges write", () => {
    const root = makeBook();
    expect(write(root, { "w.txt": "w\n", "x.txt": "x\n" })).toMatchObject({
      ok: true,
      warnings: [],
    });
  });

  it("a clean applyChangesOrUnchanged write (storeScopedVersion)", () => {
    const root = makeBook();
    const commits = commitCount(root);
    const result = storeScopedVersion(
      root,
      { ...ctx, command: "test store" },
      {
        account: "A",
        asOf: "2026-11-01",
        positions: [
          {
            account: "A",
            instrument: "ETF-WORLD",
            quantity: "1",
            cost_basis: "10.00",
            currency: "EUR",
          },
        ],
        cash: [{ account: "A", currency: "EUR", amount: "5.00" }],
        origin: importOrigin("A"),
      },
    );
    expect(result).toMatchObject({ ok: true, warnings: [] });
    expect(commitCount(root)).toBe(commits + 1);
  });

  it("a write after two failed commits, whose scope holds the earlier entries' paths", () => {
    const root = repo();
    expect(commitBook(root, "test write", record(root, { q: "1" }))).toEqual({
      ok: true,
    });
    const file = path.join(root, ".git/hooks/pre-commit");
    writeFileSync(file, "#!/bin/sh\nexit 1\n");
    chmodSync(file, 0o755);
    expect(commitBook(root, "test write", record(root, { p: "2" })).ok).toBe(
      false,
    );
    expect(commitBook(root, "test write", record(root, { q: null })).ok).toBe(
      false,
    );
    rmSync(file);
    expect(commitBook(root, "test write", record(root, { r: "3" }))).toEqual({
      ok: true,
    });
    expect(commitCount(root)).toBe(2);
  });

  it("a path written and deleted before any commit (re-plan F1)", () => {
    const root = repo();
    record(root, { n: "1" });
    const entries = record(root, { n: null, m: "2" });
    expect(commitBook(root, "test write", entries)).toEqual({ ok: true });
  });

  it("a staged path that was then deleted (re-plan F1)", () => {
    const root = repo();
    commitBook(root, "test write", record(root, { keep: "1" }));
    record(root, { x: "1" });
    git(root, "add", "x");
    record(root, { x: null });
    expect(commitBook(root, "test write", readLedger(root))).toEqual({
      ok: true,
    });
  });

  it("a 16777216-byte file, the largest a committing writer writes", () => {
    const root = repo();
    const big = Buffer.alloc(16777216);
    for (let i = 0; i < big.length; i++) big[i] = (i * 31 + (i >>> 12)) & 0xff;
    expect(commitBook(root, "test write", record(root, { big }))).toEqual({
      ok: true,
    });
    expect(commitCount(root)).toBe(1);
    expect(git(root, "cat-file", "-s", "HEAD:big").trim()).toBe("16777216");
  });
});

describe("criterion 8: git.autocommit false", () => {
  it("no commit and no check read; the write is ok", () => {
    const root = makeBook();
    const off = stringifyBook({
      schema: 1,
      approval_mode: "chat",
      dispatch: "auto",
      git: { autocommit: false },
    });
    expect(write(root, { ".capdesk/config.yaml": off }).ok).toBe(true);
    const commits = commitCount(root);
    rec.calls.length = 0;
    expect(write(root, { "w.txt": "w\n" })).toMatchObject({
      ok: true,
      warnings: [],
    });
    expect(commitCount(root)).toBe(commits);
    expect(rec.calls.filter((c) => c.rest[0] === "commit")).toEqual([]);
    expect(
      rec.calls.filter(
        (c) =>
          (c.rest[0] === "cat-file" && c.rest[1] === "blob") ||
          (c.rest[0] === "ls-tree" && c.rest.includes("w.txt")),
      ),
    ).toEqual([]);
  });
});

describe("criterion 9: a commit a hook refuses keeps the first pair", () => {
  it("exactly the first pair, and no git call after the failed commit", () => {
    const root = makeBook();
    hook(root, "exit 1\n");
    rec.calls.length = 0;
    expect(write(root, { "w.txt": "w\n" })).toEqual({
      ok: false,
      errors: [FIRST],
      warnings: [],
    });
    expect(afterCommit(rec.calls)).toEqual([]);
  });
});

describe("criterion 10: fixed text (NFR-14)", () => {
  it("no ZZMARK, path, sha or git output in the result; both strings are printable ASCII", () => {
    const root = makeBook();
    racingHook(root, "ZZMARK.txt", "echo ZZMARK-hook-stderr >&2\n");
    const result = write(root, { "ZZMARK.txt": "ZZMARK bytes\n" });
    expect(result).toEqual({ ok: false, errors: [PAIR], warnings: [] });
    const text = JSON.stringify(result);
    expect(text).not.toContain("ZZMARK");
    expect(text).not.toMatch(/[0-9a-f]{40}/);
    expect(PAIR.message).toMatch(/^[\x20-\x7e]+$/);
    expect(PAIR.hint).toMatch(/^[\x20-\x7e]+$/);
  });
});
