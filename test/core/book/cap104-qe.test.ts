// CAP-104 QE (ADR-0004 gf-arch67): break the check after the commit. Every
// race is deterministic: a git hook (POSIX sh, mode 755) or one injected fault
// on a read-only git call. node:child_process is a passthrough that records
// every git call the core makes and can fail one call with a time limit.
// Covers what the CAP-104 tests left open: fail closed on a delete path (failed
// read, a tree, a submodule), a written path that HEAD lacks or holds as a
// submodule, a raced path of an earlier uncommitted entry, the other hooks
// (prepare-commit-msg, commit-msg, post-commit: a disk edit, an extra commit,
// an amend), awkward path names, a symlinked book root, eol and clean filters
// (R-104-4), and the read sequence the E-1 and E-2 moves no longer pin.
import {
  chmodSync,
  existsSync,
  mkdirSync,
  readFileSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

interface Call {
  /** The args after the fixed flags and any leading `-c k=v` pairs. */
  rest: string[];
  timeout: unknown;
}

const rec = vi.hoisted(() => ({
  calls: [] as Call[],
  fired: 0,
  fault: undefined as
    { match: (rest: string[]) => boolean; timedOut: boolean } | undefined,
}));

vi.mock("node:child_process", async (importOriginal) => {
  const real = await importOriginal<typeof import("node:child_process")>();
  return {
    ...real,
    execFileSync: ((file: string, args: readonly string[], opts: unknown) => {
      if (file === "git" && args.some((a) => a.startsWith("--work-tree="))) {
        const o = (opts ?? {}) as { timeout?: unknown };
        let rest = args.filter(
          (a) =>
            a !== "--literal-pathspecs" &&
            !a.startsWith("--git-dir=") &&
            !a.startsWith("--work-tree="),
        );
        while (rest[0] === "-c") rest = rest.slice(2);
        rec.calls.push({ rest, timeout: o.timeout });
        if (o.timeout !== undefined && rec.fault?.match(rest)) {
          rec.fired++;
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
const { applyChanges } = await import("../../../src/core/book/writer.js");
const { bareSha256 } = await import("../../../src/core/book/ledger.js");
const { commitCount, git, HOST, ledger, makeBook, NOW, tempDir } =
  await import("../../helpers/book.js");
const { bookA } = await import("../../helpers/doctor.js");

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
const FAILED = { ok: false, errors: [PAIR], warnings: [] };
const LEDGER = ".capdesk/ledger.jsonl";
const ID = ["-c", "user.name=t", "-c", "user.email=t@t.invalid"];

function write(root: string, files: Record<string, string | null>) {
  return applyChanges(
    root,
    {
      command: "test write",
      profile: "interactive",
      run: null,
      now: NOW,
      pid: process.pid,
      host: HOST,
    },
    () =>
      new Map(
        Object.entries(files).map(([p, v]) => [
          p,
          v === null ? null : new TextEncoder().encode(v),
        ]),
      ),
  );
}

/** A hook (POSIX sh, mode 755) named `name`; it touches a marker outside the book first. */
function hook(root: string, name: string, body: string): string {
  const marker = path.join(tempDir(), `${name}-ran`);
  const file = path.join(root, ".git", "hooks", name);
  mkdirSync(path.dirname(file), { recursive: true });
  writeFileSync(
    file,
    `#!/bin/sh\nset -e\n: > '${marker}'\ncd '${root}'\n${body}`,
  );
  chmodSync(file, 0o755);
  return marker;
}

/** A post-commit hook that runs `body` once only (a commit in it would run it again). */
function postCommitOnce(root: string, body: string): string {
  const once = path.join(tempDir(), "once");
  return hook(
    root,
    "post-commit",
    `[ -e '${once}' ] && exit 0\n: > '${once}'\n${body}`,
  );
}

const head = (root: string) => git(root, "rev-parse", "HEAD").trim();

/** HEAD's bytes at `rel`, or undefined when HEAD has no blob there. */
function headBytes(root: string, rel: string): Buffer | undefined {
  try {
    return execGit(root, ["cat-file", "blob", `HEAD:${rel}`]);
  } catch {
    return undefined;
  }
}

function execGit(root: string, args: string[]): Buffer {
  // The helper's git() is utf8; a blob is compared as bytes.
  return Buffer.from(git(root, ...args), "utf8");
}

/** The ledger's last recorded sha256 at `rel` (a write), or null (a delete). */
function ledgered(root: string, rel: string): string | null | undefined {
  let last: string | null | undefined;
  for (const e of ledger(root) as {
    files: { path: string; sha256: string | null }[];
  }[]) {
    for (const f of e.files) if (f.path === rel) last = f.sha256;
  }
  return last;
}

/** Whether HEAD holds the ledgered state of `rel`, as the check defines it. */
function headHoldsLedger(root: string, rel: string): boolean {
  const want = ledgered(root, rel);
  const got = headBytes(root, rel);
  return want === null
    ? got === undefined
    : got !== undefined && bareSha256(got) === want;
}

/**
 * A nested repository with one commit at `rel` (a submodule-shaped gitlink once
 * added). A hook runs with GIT_DIR and GIT_INDEX_FILE set for the book; the
 * nested repository's git calls run without them.
 */
function nestedRepoScript(rel: string): string {
  const own = "env -u GIT_DIR -u GIT_WORK_TREE -u GIT_INDEX_FILE git";
  return [
    `rm -rf -- '${rel}'`,
    `mkdir -- '${rel}'`,
    `printf 'n\\n' > '${rel}/n'`,
    `(cd '${rel}' && ${own} init -q && ${own} add n && ${own} ${ID.join(" ")} commit -q --no-verify -m n)`,
    `git add -- '${rel}'`,
    "",
  ].join("\n");
}

async function doctorList(root: string): Promise<string[]> {
  const r = await run(["doctor", "--book", root, "--json"], {
    now: new Date(NOW),
    env: {},
    cwd: "/",
    host: HOST,
    pid: process.pid,
  });
  return (
    JSON.parse(r.stdout) as { errors: { code: string; file?: string }[] }
  ).errors.map((e) => `${e.code}:${e.file ?? ""}`);
}

const savedGlobal = process.env.GIT_CONFIG_GLOBAL;

beforeEach(() => {
  rec.calls.length = 0;
  rec.fired = 0;
  rec.fault = undefined;
});

afterEach(() => {
  if (savedGlobal === undefined) delete process.env.GIT_CONFIG_GLOBAL;
  else process.env.GIT_CONFIG_GLOBAL = savedGlobal;
});

describe("a delete path fails closed", () => {
  for (const timedOut of [false, true]) {
    it(`the check's ls-tree naming the deleted path ${timedOut ? "timing out" : "failing"}: exactly the pair, though the commit is right`, () => {
      const root = makeBook();
      expect(write(root, { "d.txt": "d\n" }).ok).toBe(true);
      const commits = commitCount(root);
      rec.calls.length = 0;
      rec.fault = {
        // Armed once the commit call is recorded: the check's read only.
        match: (r) =>
          rec.calls.some((c) => c.rest[0] === "commit") &&
          r[0] === "ls-tree" &&
          r.includes("d.txt"),
        timedOut,
      };
      const result = write(root, { "d.txt": null });
      rec.fault = undefined;
      expect(rec.fired).toBe(1);
      expect(result).toEqual(FAILED);
      expect(commitCount(root)).toBe(commits + 1);
      expect(headBytes(root, "d.txt")).toBeUndefined();
    });
  }

  it("a pre-commit hook that puts a directory at the deleted path: HEAD holds a tree there, exactly the pair", () => {
    const root = makeBook();
    expect(write(root, { "d.txt": "d\n" }).ok).toBe(true);
    const marker = hook(
      root,
      "pre-commit",
      "rm -f d.txt\nmkdir d.txt\nprintf 't\\n' > d.txt/t\ngit add -f -- d.txt\n",
    );
    const result = write(root, { "d.txt": null });
    expect(existsSync(marker)).toBe(true);
    expect(result).toEqual(FAILED);
    expect(git(root, "cat-file", "-t", "HEAD:d.txt").trim()).toBe("tree");
  });

  it("a pre-commit hook that puts a submodule at the deleted path: HEAD holds a gitlink there, exactly the pair", () => {
    const root = makeBook();
    expect(write(root, { "d.txt": "d\n" }).ok).toBe(true);
    const marker = hook(root, "pre-commit", nestedRepoScript("d.txt"));
    const result = write(root, { "d.txt": null });
    expect(existsSync(marker)).toBe(true);
    expect(result).toEqual(FAILED);
    expect(git(root, "ls-tree", "HEAD", "--", "d.txt")).toMatch(/^160000 /);
  });
});

describe("a written path HEAD does not hold as a blob", () => {
  it("a pre-commit hook that unstages the written path: HEAD lacks it, exactly the pair", () => {
    const root = makeBook();
    const marker = hook(root, "pre-commit", "git rm -q --cached -- w.txt\n");
    const commits = commitCount(root);
    const result = write(root, { "w.txt": "w\n", "x.txt": "x\n" });
    expect(existsSync(marker)).toBe(true);
    expect(result).toEqual(FAILED);
    expect(commitCount(root)).toBe(commits + 1);
    expect(headBytes(root, "w.txt")).toBeUndefined();
    expect(headHoldsLedger(root, "x.txt")).toBe(true);
  });

  it("a pre-commit hook that puts a submodule at the written path: HEAD holds a gitlink, exactly the pair", () => {
    const root = makeBook();
    const marker = hook(root, "pre-commit", nestedRepoScript("w.txt"));
    const result = write(root, { "w.txt": "w\n" });
    expect(existsSync(marker)).toBe(true);
    expect(result).toEqual(FAILED);
    expect(git(root, "ls-tree", "HEAD", "--", "w.txt")).toMatch(/^160000 /);
  });
});

describe("a path of an earlier entry still in the commit scope", () => {
  it("a write after a refused commit, with the earlier path raced: exactly the pair", () => {
    const root = makeBook();
    hook(root, "pre-commit", "exit 1\n");
    expect(write(root, { "p.txt": "p\n" })).toEqual({
      ok: false,
      errors: [FIRST],
      warnings: [],
    });
    // The refused entry's p.txt is in the next write's scope; this hook
    // stages other bytes for it and restores the ledgered bytes on disk.
    const save = path.join(tempDir(), "saved");
    const marker = hook(
      root,
      "pre-commit",
      `cp -- p.txt '${save}'\nprintf 'raced\\n' > p.txt\ngit add -f -- p.txt\ncp -- '${save}' p.txt\n`,
    );
    const result = write(root, { "q.txt": "q\n" });
    expect(existsSync(marker)).toBe(true);
    expect(result).toEqual(FAILED);
    expect(git(root, "show", "HEAD:p.txt")).toBe("raced\n");
    expect(headHoldsLedger(root, "q.txt")).toBe(true);
  });
});

describe("the other hooks: exit 0 if and only if HEAD holds the ledger", () => {
  for (const name of ["prepare-commit-msg", "commit-msg"]) {
    it(`a ${name} hook that rewrites a written path and runs git add`, () => {
      const root = makeBook();
      const marker = hook(
        root,
        name,
        "printf 'raced\\n' > w.txt\ngit add -f -- w.txt\n",
      );
      const result = write(root, { "w.txt": "w\n" });
      expect(existsSync(marker)).toBe(true);
      // git 2.53.0 writes the tree before these hooks, so HEAD holds the
      // ledgered bytes and the write is ok; the claim pinned is the invariant,
      // so a git that reads the index again after them still passes.
      const holds = headHoldsLedger(root, "w.txt");
      expect(result.ok).toBe(holds);
      if (!result.ok) expect(result.errors).toEqual([PAIR]);
    });
  }

  it("a post-commit hook that edits a written file on disk only: no false mismatch, exit 0", async () => {
    const root = makeBook();
    const marker = postCommitOnce(root, "printf 'later\\n' > w.txt\n");
    const commits = commitCount(root);
    const result = write(root, { "w.txt": "w\n" });
    expect(existsSync(marker)).toBe(true);
    expect(result).toMatchObject({ ok: true, warnings: [] });
    expect(commitCount(root)).toBe(commits + 1);
    expect(git(root, "show", "HEAD:w.txt")).toBe("w\n");
    // The disk edit is the owner's, after the write: doctor finds it, not HEAD.
    const list = await doctorList(root);
    expect(list).not.toContain("UNCOMMITTED:w.txt");
    expect(list.filter((e) => e.endsWith(":w.txt")).length).toBeGreaterThan(0);
  });

  it("a post-commit hook that makes an extra commit rewriting a written path: the pair; both commits stay", () => {
    const root = makeBook();
    const old = head(root);
    const marker = postCommitOnce(
      root,
      `printf 'raced\\n' > w.txt\ngit ${ID.join(" ")} commit -q -m extra -- w.txt\n`,
    );
    const result = write(root, { "w.txt": "w\n" });
    expect(existsSync(marker)).toBe(true);
    expect(result).toEqual(FAILED);
    expect(git(root, "rev-parse", "HEAD~2").trim()).toBe(old);
    expect(git(root, "show", "HEAD:w.txt")).toBe("raced\n");
    expect(git(root, "show", "HEAD^:w.txt")).toBe("w\n");
  });

  it("a post-commit hook that amends HEAD with other bytes: the pair; the amend is not undone", () => {
    const root = makeBook();
    const old = head(root);
    const marker = postCommitOnce(
      root,
      `printf 'raced\\n' > w.txt\ngit add -f -- w.txt\ngit ${ID.join(" ")} commit -q --amend --no-edit\n`,
    );
    const result = write(root, { "w.txt": "w\n" });
    expect(existsSync(marker)).toBe(true);
    expect(result).toEqual(FAILED);
    expect(git(root, "rev-parse", "HEAD^").trim()).toBe(old);
    expect(git(root, "show", "HEAD:w.txt")).toBe("raced\n");
  });

  it("a post-commit hook that makes an extra commit outside the scope: exit 0", () => {
    const root = makeBook();
    const commits = commitCount(root);
    const marker = postCommitOnce(
      root,
      `printf 'o\\n' > other.txt\ngit add -f -- other.txt\ngit ${ID.join(" ")} commit -q -m other -- other.txt\n`,
    );
    const result = write(root, { "w.txt": "w\n" });
    expect(existsSync(marker)).toBe(true);
    expect(result).toMatchObject({ ok: true, warnings: [] });
    expect(commitCount(root)).toBe(commits + 2);
  });
});

describe("path names and the book root", () => {
  const names = [
    "with space.txt",
    "unicodé-日本.txt",
    "new\nline.txt",
    "-dash.txt",
    "tab\tand'quote.txt",
  ];
  it("a clean write of awkward names: exit 0, HEAD holds each", () => {
    const root = makeBook();
    const files = Object.fromEntries(names.map((n) => [n, `${n}\n`]));
    expect(write(root, files)).toMatchObject({ ok: true, warnings: [] });
    for (const n of names) expect(headHoldsLedger(root, n)).toBe(true);
  });

  for (const n of names) {
    it(`a raced ${JSON.stringify(n)}: exactly the pair, and no byte of the name in the result`, () => {
      const root = makeBook();
      // The hook reads the name from a file, so the shell never parses it.
      const nameFile = path.join(tempDir(), "name");
      writeFileSync(nameFile, `${n}/`);
      const marker = hook(
        root,
        "pre-commit",
        `p=$(cat '${nameFile}')\np=\${p%/}\nprintf 'raced\\n' > "./$p"\ngit add -f -- "./$p"\n`,
      );
      const result = write(root, { [n]: "w\n" });
      expect(existsSync(marker)).toBe(true);
      expect(result).toEqual(FAILED);
      expect(JSON.stringify(result)).not.toContain(
        JSON.stringify(n).slice(1, -1),
      );
    });
  }

  it("a book root reached through a symbolic link: a clean write is exit 0, a raced one the pair", () => {
    const real = makeBook();
    const link = path.join(tempDir(), "book-link");
    symlinkSync(real, link);
    expect(write(link, { "a.txt": "a\n" })).toMatchObject({
      ok: true,
      warnings: [],
    });
    expect(headHoldsLedger(real, "a.txt")).toBe(true);
    hook(
      real,
      "pre-commit",
      "printf 'raced\\n' > b.txt\ngit add -f -- b.txt\n",
    );
    expect(write(link, { "b.txt": "b\n" })).toEqual(FAILED);
  });
});

describe("eol conversion and filters (R-104-4)", () => {
  it("core.autocrlf=true in the owner's global config: init's `* -text` keeps CRLF and LF bytes as written, exit 0", () => {
    const global = path.join(tempDir(), "gitconfig");
    writeFileSync(global, "[core]\n\tautocrlf = true\n\tsafecrlf = false\n");
    process.env.GIT_CONFIG_GLOBAL = global;
    const root = makeBook();
    expect(git(root, "config", "--get", "core.autocrlf").trim()).toBe("true");
    expect(
      write(root, { "crlf.txt": "a\r\nb\r\n", "lf.txt": "a\nb\n" }),
    ).toMatchObject({ ok: true, warnings: [] });
    expect(headHoldsLedger(root, "crlf.txt")).toBe(true);
    expect(headHoldsLedger(root, "lf.txt")).toBe(true);
  });

  it("an owner .git/info/attributes that turns text on over init's `* -text`: CRLF bytes give exactly the pair", () => {
    const root = makeBook();
    writeFileSync(path.join(root, ".git", "info", "attributes"), "* text\n");
    expect(write(root, { "lf.txt": "a\nb\n" })).toMatchObject({ ok: true });
    expect(write(root, { "crlf.txt": "a\r\nb\r\n" })).toEqual(FAILED);
    expect(git(root, "show", "HEAD:crlf.txt")).toBe("a\nb\n");
  });

  it("a clean filter on every path: every committing write gives exactly the pair, with no filter output", () => {
    const root = makeBook();
    writeFileSync(
      path.join(root, ".git", "info", "attributes"),
      "* filter=zz\n",
    );
    git(
      root,
      "config",
      "filter.zz.clean",
      "echo ZZMARK-filter >&2; tr a-z A-Z",
    );
    const result = write(root, { "w.txt": "w\n" });
    expect(result).toEqual(FAILED);
    expect(JSON.stringify(result)).not.toContain("ZZMARK");
    expect(git(root, "show", "HEAD:w.txt")).toBe("W\n");
  });
});

describe("the read sequence (what E-1 and E-2 no longer pin)", () => {
  it("a clean two-path write: 5 step 2a reads before the commit; after it ls-tree then cat-file blob per path, in path order", () => {
    const root = bookA();
    rec.calls.length = 0;
    expect(write(root, { "w.txt": "w\n", "x.txt": "x\n" }).ok).toBe(true);
    const at = rec.calls.findIndex((c) => c.rest[0] === "commit");
    expect(at).toBeGreaterThan(-1);
    // As step2a.test.ts:97 names them: the args without `--` flags.
    const timed = (cs: Call[]) =>
      cs
        .filter((c) => c.timeout !== undefined)
        .map((c) =>
          c.rest
            .filter((a) => !a.startsWith("--"))
            .slice(0, 2)
            .join(" "),
        );
    expect(timed(rec.calls.slice(0, at))).toEqual([
      "rev-parse",
      "rev-parse -q",
      "rev-parse -q",
      "ls-tree -z",
      "cat-file -s",
    ]);
    const after = rec.calls.slice(at + 1);
    expect(after.map((c) => [c.rest[0], c.rest.at(-1)])).toEqual([
      ["ls-tree", "w.txt"],
      ["cat-file", expect.stringMatching(/^[0-9a-f]{40}$|^[0-9a-f]{64}$/)],
      ["ls-tree", "x.txt"],
      ["cat-file", expect.stringMatching(/^[0-9a-f]{40}$|^[0-9a-f]{64}$/)],
    ]);
    expect(after.map((c) => c.rest[1])).toEqual(["-z", "blob", "-z", "blob"]);
    for (const c of after) expect(c.timeout).toBe(10000);
  });

  it("E-2's narrowed matcher still faults step 2a's ledger ls-tree during the write, which stays ok", () => {
    const root = bookA();
    rec.fault = {
      match: (a) => a[0] === "ls-tree" && a.includes(LEDGER),
      timedOut: false,
    };
    const n = ledger(root).length;
    const result = write(root, { "w.txt": "w\n" });
    expect(rec.fired).toBeGreaterThanOrEqual(1);
    expect(result).toMatchObject({ ok: true, warnings: [] });
    expect(ledger(root)).toHaveLength(n + 1);
  });

  it("the first mismatch ends the check: no read of a later path", () => {
    const root = makeBook();
    hook(
      root,
      "pre-commit",
      "printf 'raced\\n' > a.txt\ngit add -f -- a.txt\n",
    );
    rec.calls.length = 0;
    expect(write(root, { "a.txt": "a\n", "b.txt": "b\n" })).toEqual(FAILED);
    const at = rec.calls.findIndex((c) => c.rest[0] === "commit");
    const after = rec.calls.slice(at + 1);
    expect(after.map((c) => c.rest[0])).toEqual(["ls-tree", "cat-file"]);
    expect(after.some((c) => c.rest.includes("b.txt"))).toBe(false);
  });
});

describe("the ledger file is not checked (item 6): a raced ledger in HEAD", () => {
  it("a pre-commit hook that stages other ledger bytes and restores the disk: the write exits 0; doctor then finds it", async () => {
    const root = makeBook();
    const save = path.join(tempDir(), "saved");
    const marker = hook(
      root,
      "pre-commit",
      `cp -- ${LEDGER} '${save}'\nprintf '{"raced":1}\\n' >> ${LEDGER}\ngit add -f -- ${LEDGER}\ncp -- '${save}' ${LEDGER}\n`,
    );
    const result = write(root, { "w.txt": "w\n" });
    expect(existsSync(marker)).toBe(true);
    // Recorded residual (ADR-0004 gf-arch67 item 6): the check does not read
    // the ledger file, so the write exits 0 with HEAD's ledger raced.
    expect(result).toMatchObject({ ok: true, warnings: [] });
    expect(git(root, "show", `HEAD:${LEDGER}`)).toContain('{"raced":1}');
    expect(readFileSync(path.join(root, LEDGER), "utf8")).not.toContain(
      '{"raced":1}',
    );
    const list = await doctorList(root);
    // Rule f (gf-arch52): HEAD's ledger is not a prefix of the disk ledger.
    expect(list).toContain(`CHAIN_BROKEN:${LEDGER}`);
    // And the next write's step 2a refuses on the same ground, writing nothing.
    hook(root, "pre-commit", "exit 0\n");
    const n = ledger(root).length;
    const next = write(root, { "y.txt": "y\n" });
    expect(next.ok).toBe(false);
    if (next.ok) return;
    expect(next.errors.map((e) => `${e.code}:${e.file ?? ""}`)).toEqual([
      `CHAIN_BROKEN:${LEDGER}`,
    ]);
    expect(ledger(root)).toHaveLength(n);
    expect(existsSync(path.join(root, "y.txt"))).toBe(false);
  });
});
