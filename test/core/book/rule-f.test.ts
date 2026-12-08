// CAP-009 criterion 21, doctor and the shared scan (ADR-0004 gf-arch52 rule f):
// HEAD's ledger is proven a byte prefix of the disk from `cat-file -s` and the
// blob id without reading the blob; the blob is read only when the proof fails
// and HEAD is at most T bytes longer; otherwise one CHAIN_BROKEN with no line.
// Real git; T is HEAD_LEDGER_SLACK_BYTES, overridden per test through the module
// mock (no writer option, plan C1-T1). node:child_process is a passthrough
// recorder. Also A1 and A2 (Tech Lead note b4663efc).
import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { beforeEach, describe, expect, it, vi } from "vitest";

const rec = vi.hoisted(() => ({
  slack: 67108864,
  calls: [] as string[][],
}));

vi.mock("node:child_process", async (importOriginal) => {
  const real = await importOriginal<typeof import("node:child_process")>();
  return {
    ...real,
    execFileSync: ((file: string, args: readonly string[], opts: unknown) => {
      if (file === "git")
        rec.calls.push(args.filter((a) => !a.startsWith("--")));
      return real.execFileSync(file, args, opts as undefined);
    }) as typeof real.execFileSync,
  };
});

vi.mock("../../../src/core/book/git.js", async (importOriginal) => {
  const real =
    await importOriginal<typeof import("../../../src/core/book/git.js")>();
  const mocked = { ...real };
  Object.defineProperty(mocked, "HEAD_LEDGER_SLACK_BYTES", {
    get: () => rec.slack,
    enumerable: true,
  });
  return mocked;
});

const { run } = await import("../../../src/cli/main.js");
const { applyChanges } = await import("../../../src/core/book/writer.js");
const { git, HOST, ledger, makeBook, NOW } =
  await import("../../helpers/book.js");
const { bookA, ledgerLine } = await import("../../helpers/doctor.js");

const LEDGER = ".capdesk/ledger.jsonl";
const CHAIN_HINT =
  "copy .capdesk/ledger.jsonl out of the book first, as it may hold entries that git lacks; then restore it from git and run capdesk doctor again";
const TOO_SHORT = {
  code: "CHAIN_BROKEN",
  message:
    "the ledger is more than 67108864 bytes shorter than the ledger in git HEAD",
  file: LEDGER,
  hint: CHAIN_HINT,
};
const OOB = {
  code: "OUT_OF_BAND_PENDING",
  message: "nothing was written: changes made outside capdesk are pending",
  hint: "run capdesk doctor and follow the hint of each listed path: record an allowed edit with capdesk ledger adopt <path>, restore a changed or deleted file from git, or move a new file out of the book; then run the command again",
};

interface Problem {
  code: string;
  message: string;
  file?: string;
  line?: number;
  hint?: string;
}

async function doctorRun(root: string) {
  const r = await run(["doctor", "--book", root, "--json"], {
    now: new Date(NOW),
    env: {},
    cwd: "/",
    host: HOST,
    pid: process.pid,
  });
  return {
    code: r.code,
    errors: (JSON.parse(r.stdout) as { errors: Problem[] }).errors,
  };
}

function write(root: string) {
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
    () => new Map([["w.txt", new TextEncoder().encode("w\n")]]),
  );
}

/** Whether any recorded call read the blob `id` with cat-file blob. */
function blobRead(id: string): boolean {
  return rec.calls.some(
    (c) => c[0] === "cat-file" && c[1] === "blob" && c[2] === id,
  );
}

const headLedgerId = (root: string) =>
  git(root, "rev-parse", `HEAD:${LEDGER}`).trim();

/** Keeps the first `n` lines of the disk ledger. */
function keepLines(root: string, n: number): void {
  const file = path.join(root, LEDGER);
  const lines = readFileSync(file, "utf8").split("\n").slice(0, n);
  writeFileSync(file, `${lines.join("\n")}\n`);
}

beforeEach(() => {
  rec.calls.length = 0;
  rec.slack = 67108864;
});

describe("criterion 21: rule f at any HEAD ledger size (small T, real git)", () => {
  it("HEAD a byte prefix of the disk and larger than T: doctor gives no finding, no blob read; the write exits 0 with ledger +1", async () => {
    const root = bookA();
    const id = headLedgerId(root);
    rec.slack = 16;
    expect(readFileSync(path.join(root, LEDGER)).length).toBeGreaterThan(16);
    const doc = await doctorRun(root);
    expect(doc).toEqual({ code: 0, errors: [] });
    const n = ledger(root).length;
    const written = write(root);
    expect(written.ok).toBe(true);
    expect(ledger(root)).toHaveLength(n + 1);
    expect(blobRead(id)).toBe(false);
    // The proof asked for the size.
    expect(rec.calls).toContainEqual(["cat-file", "-s", id]);
  }, 10_000);

  it("the disk more than T shorter than HEAD: doctor exits 2 with exactly the no-line CHAIN_BROKEN, no blob read; the write is refused with it and the warning", async () => {
    const root = bookA();
    const id = headLedgerId(root);
    keepLines(root, 1);
    rec.slack = 16;
    const doc = await doctorRun(root);
    expect(doc).toEqual({ code: 2, errors: [TOO_SHORT] });
    const bytes = readFileSync(path.join(root, LEDGER));
    const head = git(root, "rev-parse", "HEAD").trim();
    const written = write(root);
    expect(written).toEqual({
      ok: false,
      errors: [TOO_SHORT],
      warnings: [OOB],
    });
    expect(readFileSync(path.join(root, LEDGER))).toEqual(bytes);
    expect(git(root, "rev-parse", "HEAD").trim()).toBe(head);
    expect(blobRead(id)).toBe(false);
  });

  it("a tail of at most T cut: CHAIN_BROKEN at the first missing line, through the blob read", async () => {
    const root = bookA();
    const id = headLedgerId(root);
    rec.slack = Buffer.byteLength(ledgerLine(root, 3)) + 1;
    keepLines(root, 2);
    const doc = await doctorRun(root);
    expect(doc.code).toBe(2);
    expect(doc.errors).toEqual([
      {
        code: "CHAIN_BROKEN",
        message: "the ledger chain is broken at this line",
        file: LEDGER,
        line: 3,
        hint: CHAIN_HINT,
      },
    ]);
    expect(blobRead(id)).toBe(true);
  });

  it("A1: a disk failing rule c at line 2 with HEAD more than T longer gives line 2", async () => {
    const root = bookA();
    keepLines(root, 2);
    const file = path.join(root, LEDGER);
    const lines = readFileSync(file, "utf8").split("\n");
    lines[1] = ` ${lines[1] ?? ""}`;
    writeFileSync(file, lines.join("\n"));
    rec.slack = 8;
    const doc = await doctorRun(root);
    expect(doc.errors.map((e) => [e.code, e.line])).toEqual([
      ["CHAIN_BROKEN", 2],
    ]);
  });

  it("A2: a ledger that is not a regular file, with healthy git and HEAD over T: doctor's output as on main, no blob read", async () => {
    const root = bookA();
    const id = headLedgerId(root);
    rmSync(path.join(root, LEDGER));
    mkdirSync(path.join(root, LEDGER));
    rec.slack = 8;
    const doc = await doctorRun(root);
    expect(doc).toEqual({
      code: 2,
      errors: [
        {
          code: "CHAIN_BROKEN",
          message:
            "the ledger is not a regular file in a real .capdesk directory",
          file: LEDGER,
          hint: CHAIN_HINT,
        },
      ],
    });
    expect(blobRead(id)).toBe(false);
  });

  it("a fresh book (one line in HEAD) with the default T: the healthy path makes no ledger blob read", async () => {
    const root = makeBook();
    const id = headLedgerId(root);
    expect((await doctorRun(root)).code).toBe(0);
    expect(write(root).ok).toBe(true);
    expect(blobRead(id)).toBe(false);
  });
});
