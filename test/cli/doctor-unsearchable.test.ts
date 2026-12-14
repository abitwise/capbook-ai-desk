// CAP-008 fix round, gap 1 (Tech Lead amendment 78ba28ac, T1-A and T3-A;
// ADR-0004 gf-arch24 item 2, NFR-04): an entry whose lstat fails is reported at
// its own path, never hidden. The 0644 and 000 cases run the dist bin through
// runDoctor (snapshot equal before and after); the stubbed cases run
// run(argv, io) in process with node:fs wrapped. Fixtures are synthetic temp
// books; every chmod is restored in afterEach.
import { chmodSync, mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

type RealFs = typeof import("node:fs");

const rec = vi.hoisted(() => ({
  /** The lstat of exactly `path` throws `error`. */
  fault: undefined as { path: string; error: unknown } | undefined,
}));

vi.mock("node:fs", async (importOriginal) => {
  const real = await importOriginal<RealFs>();
  const wrapped = {
    ...real,
    lstatSync: ((p: string, ...rest: unknown[]) => {
      if (rec.fault !== undefined && String(p) === rec.fault.path) {
        throw rec.fault.error;
      }
      return real.lstatSync(p, ...(rest as []));
    }) as RealFs["lstatSync"],
  };
  return { ...wrapped, default: wrapped };
});

const { run } = await import("../../src/cli/main.js");
const { HOST, makeBook, NOW } = await import("../helpers/book.js");
const { doctorJson, testWrite } = await import("../helpers/doctor.js");

const LF = "\n";
const FORGED = `a${LF}capdesk: OK: forged`;
const OTHER_HINT =
  "the core never reads this path: move it out of the book, or leave it";
// CAP-086 declared integrity edit E-8: MODIFIED_HINT (its one use was the
// prices case) becomes the G2 hint a dated prices file now takes.
const G2_HINT =
  "restore it from git, or fix any fault listed for the file, then record it with capdesk ledger adopt";
const MISSING_HINT =
  "restore it from git; ledger adopt cannot record a deletion";
const LOCK_HINT =
  ".capdesk/lock is not a regular file: if no capdesk process is running, remove it";
const TIMEOUT = 30_000;

const io = {
  now: new Date(NOW),
  env: {},
  cwd: "/",
  host: HOST,
  pid: process.pid,
};

/** Directories whose mode a test changed; restored to 0700 after each test. */
const chmodded: string[] = [];

beforeEach(() => {
  rec.fault = undefined;
});

// Registered after the helpers' afterEach, so it runs first (hooks stack) and
// the temp books can be removed.
afterEach(() => {
  for (const dir of chmodded.splice(0)) chmodSync(dir, 0o700);
});

function chmodDir(dir: string, mode: number): void {
  chmodSync(dir, mode);
  chmodded.push(dir);
}

const codeFileMessage = (
  errors: { code: string; file?: string; message: string }[],
) => errors.map((e) => [e.code, e.file, e.message]);

const forgedError = (code: string) =>
  Object.assign(new Error(FORGED), { code }) as Error;

interface Body {
  errors: { code: string; message: string; file?: string; hint?: string }[];
}

async function both(root: string) {
  const text = await run(["doctor", "--book", root], io);
  const json = await run(["doctor", "--book", root, "--json"], io);
  return { text, json, body: JSON.parse(json.stdout) as Body };
}

describe("a directory that can be listed but not searched (QE gap 1)", () => {
  it(
    "QE repro: notes/secret.txt under a 0644 notes is exactly 1 FILE_UNTRACKED with EACCES, exit 2",
    () => {
      const root = makeBook();
      mkdirSync(path.join(root, "notes"));
      writeFileSync(path.join(root, "notes/secret.txt"), "s\n");
      chmodDir(path.join(root, "notes"), 0o644);
      const r = doctorJson(root);
      expect(r.code).toBe(2);
      expect(r.errors).toEqual([
        {
          code: "FILE_UNTRACKED",
          message: "the entry cannot be inspected (EACCES)",
          file: "notes/secret.txt",
          hint: OTHER_HINT,
        },
      ]);
    },
    TIMEOUT,
  );

  it(
    "a ledgered prices/2026-01-02.yaml under a 0644 prices is exactly 1 FILE_MODIFIED with EACCES, no FILE_MISSING",
    () => {
      const root = makeBook();
      testWrite(root, { "prices/2026-01-02.yaml": "[]\n" });
      chmodDir(path.join(root, "prices"), 0o644);
      const r = doctorJson(root);
      expect(r.code).toBe(2);
      expect(r.errors).toEqual([
        {
          code: "FILE_MODIFIED",
          message: "the ledgered file cannot be read (EACCES)",
          file: "prices/2026-01-02.yaml",
          // CAP-086 declared integrity edit E-8: the prices class takes G2.
          hint: G2_HINT,
        },
      ]);
    },
    TIMEOUT,
  );

  it(
    "a ledgered docs/sub/x.txt under a 0644 docs is FILE_UNTRACKED docs/sub, then FILE_MISSING with the errno",
    () => {
      const root = makeBook();
      testWrite(root, { "docs/sub/x.txt": "x\n" });
      chmodDir(path.join(root, "docs"), 0o644);
      const r = doctorJson(root);
      expect(r.code).toBe(2);
      expect(r.errors).toEqual([
        {
          code: "FILE_UNTRACKED",
          message: "the entry cannot be inspected (EACCES)",
          file: "docs/sub",
          hint: OTHER_HINT,
        },
        {
          code: "FILE_MISSING",
          message: "the ledgered file cannot be reached (EACCES)",
          file: "docs/sub/x.txt",
          hint: MISSING_HINT,
        },
      ]);
    },
    TIMEOUT,
  );

  it(
    "a ledgered locked/x.txt under a 000 locked is FILE_UNTRACKED locked, then FILE_MISSING with the errno",
    () => {
      const root = makeBook();
      testWrite(root, { "locked/x.txt": "x\n" });
      chmodDir(path.join(root, "locked"), 0o000);
      const r = doctorJson(root);
      expect(r.code).toBe(2);
      expect(codeFileMessage(r.errors)).toEqual([
        ["FILE_UNTRACKED", "locked", "the directory cannot be listed (EACCES)"],
        [
          "FILE_MISSING",
          "locked/x.txt",
          "the ledgered file cannot be reached (EACCES)",
        ],
      ]);
    },
    TIMEOUT,
  );
});

describe("an lstat that throws is reported, in process (QE gap 1)", () => {
  it("EIO at an untracked root u.txt is exactly 1 FILE_UNTRACKED with EIO; nothing echoed", async () => {
    const root = makeBook();
    writeFileSync(path.join(root, "u.txt"), "u\n");
    rec.fault = { path: path.join(root, "u.txt"), error: forgedError("EIO") };
    const { text, json, body } = await both(root);
    expect([text.code, json.code]).toEqual([2, 2]);
    expect(body.errors).toEqual([
      {
        code: "FILE_UNTRACKED",
        message: "the entry cannot be inspected (EIO)",
        file: "u.txt",
        hint: OTHER_HINT,
      },
    ]);
    expect(text.stdout + text.stderr + json.stdout + json.stderr).not.toContain(
      "forged",
    );
  });

  it("ENOENT at u.txt (gone by its lstat) gives exit 0", async () => {
    const root = makeBook();
    writeFileSync(path.join(root, "u.txt"), "u\n");
    rec.fault = {
      path: path.join(root, "u.txt"),
      error: forgedError("ENOENT"),
    };
    const { text, json, body } = await both(root);
    expect([text.code, json.code, body.errors]).toEqual([0, 0, []]);
  });

  it("EIO at a regular .capdesk/lock is exactly 1 FILE_UNTRACKED with the lock hint; nothing echoed", async () => {
    const root = makeBook();
    const lock = path.join(root, ".capdesk/lock");
    writeFileSync(lock, "");
    rec.fault = { path: lock, error: forgedError("EIO") };
    const { text, json, body } = await both(root);
    expect([text.code, json.code]).toEqual([2, 2]);
    expect(body.errors).toEqual([
      {
        code: "FILE_UNTRACKED",
        message: "the entry cannot be inspected (EIO)",
        file: ".capdesk/lock",
        hint: LOCK_HINT,
      },
    ]);
    expect(text.stdout + text.stderr + json.stdout + json.stderr).not.toContain(
      "forged",
    );
  });

  it("a clean book prints the no-findings line (covers doctorCommand.text)", async () => {
    const root = makeBook();
    const r = await run(["doctor", "--book", root], io);
    expect([r.code, r.stdout]).toEqual([
      0,
      "no findings (1 ledger entries, 6 ledgered paths)\n",
    ]);
  });
});
