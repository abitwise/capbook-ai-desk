// CAP-009 step 2a seams (ADR-0011 gf-arch24, ADR-0004 gf-arch48 and gf-arch52):
// the scan's git reads, their limits, and the failures that never refuse a
// write. node:child_process is a passthrough with one injected fault at a time,
// only on the read-only calls (those with a time limit); the commit path runs
// for real. Criterion 21's failure bullet, and the call counts (plan S2).
import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { beforeEach, describe, expect, it, vi } from "vitest";

interface Call {
  args: string[];
  timeout: unknown;
  killSignal: unknown;
}

const rec = vi.hoisted(() => ({
  calls: [] as Call[],
  fault: undefined as
    { match: (args: string[]) => boolean; timedOut: boolean } | undefined,
}));

vi.mock("node:child_process", async (importOriginal) => {
  const real = await importOriginal<typeof import("node:child_process")>();
  return {
    ...real,
    execFileSync: ((file: string, args: readonly string[], opts: unknown) => {
      const o = (opts ?? {}) as { timeout?: unknown; killSignal?: unknown };
      if (file === "git" && o.timeout !== undefined) {
        const plain = args.filter((a) => !a.startsWith("--"));
        rec.calls.push({
          args: plain,
          timeout: o.timeout,
          killSignal: o.killSignal,
        });
        if (rec.fault?.match(plain)) {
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
const { HOST, ledger, makeBook, NOW } = await import("../../helpers/book.js");
const { bookA } = await import("../../helpers/doctor.js");

const LEDGER = ".capdesk/ledger.jsonl";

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

async function doctorCodes(root: string): Promise<string[]> {
  const r = await run(["doctor", "--book", root, "--json"], {
    now: new Date(NOW),
    env: {},
    cwd: "/",
    host: HOST,
    pid: process.pid,
  });
  return (JSON.parse(r.stdout) as { errors: { code: string }[] }).errors.map(
    (e) => e.code,
  );
}

function keepLines(root: string, n: number): void {
  const file = path.join(root, LEDGER);
  const lines = readFileSync(file, "utf8").split("\n").slice(0, n);
  writeFileSync(file, `${lines.join("\n")}\n`);
}

beforeEach(() => {
  rec.calls.length = 0;
  rec.fault = undefined;
});

describe("step 2a's git reads", () => {
  it("the healthy path makes 5 read calls, each with timeout 10000 and SIGKILL: 3 rev-parse, ls-tree, cat-file -s", () => {
    const root = bookA();
    rec.calls.length = 0;
    expect(write(root).ok).toBe(true);
    expect(
      rec.calls.slice(0, 5).map((c) => c.args.slice(0, 2).join(" ")),
    ).toEqual([
      "rev-parse",
      "rev-parse -q",
      "rev-parse -q",
      "ls-tree -z",
      "cat-file -s",
    ]);
    for (const c of rec.calls) {
      expect([c.timeout, c.killSignal]).toEqual([10000, "SIGKILL"]);
    }
  });

  it("a failed proof makes 6: the blob read is added", () => {
    const root = bookA();
    keepLines(root, 2);
    rec.calls.length = 0;
    const written = write(root);
    expect(written.ok).toBe(false);
    expect(rec.calls).toHaveLength(6);
    expect(rec.calls.at(-1)?.args.slice(0, 2)).toEqual(["cat-file", "blob"]);
    for (const c of rec.calls) expect(c.timeout).toBe(10000);
  });
});

describe("a git failure never refuses a write (ADR-0011; criterion 21 last bullet)", () => {
  const faults: [string, (a: string[]) => boolean][] = [
    [
      "headState (rev-parse --git-dir)",
      (a) => a[0] === "rev-parse" && a.length === 1,
    ],
    [
      "headState (rev-parse HEAD)",
      (a) => a[0] === "rev-parse" && a[2] === "HEAD",
    ],
    [
      "ls-tree",
      (a) => a[0] === "ls-tree" && a.includes(".capdesk/ledger.jsonl"),
    ],
    ["cat-file -s", (a) => a[0] === "cat-file" && a[1] === "-s"],
  ];
  for (const [label, match] of faults) {
    for (const timedOut of [false, true]) {
      it(`${label} ${timedOut ? "timing out" : "failing"}: doctor gives GIT_FAILED; a write is not refused`, async () => {
        const root = bookA();
        rec.fault = { match, timedOut };
        // A rev-parse HEAD that fails without timing out reads as unborn (the
        // accepted residual, Orchestrator 7702dfdf): UNCOMMITTED, not GIT_FAILED.
        const unborn = label.endsWith("(rev-parse HEAD)") && !timedOut;
        expect(await doctorCodes(root)).toContain(
          unborn ? "UNCOMMITTED" : "GIT_FAILED",
        );
        const n = ledger(root).length;
        const written = write(root);
        expect(written.ok).toBe(true);
        expect(written.warnings).toEqual([]);
        expect(ledger(root)).toHaveLength(n + 1);
      });
    }
  }

  for (const timedOut of [false, true]) {
    it(`cat-file blob ${timedOut ? "timing out" : "failing"} after a failed proof: doctor gives GIT_FAILED and no CHAIN_BROKEN; a write is not refused on that ground`, async () => {
      const root = bookA();
      keepLines(root, 2);
      rec.fault = {
        match: (a) => a[0] === "cat-file" && a[1] === "blob",
        timedOut,
      };
      const codes = await doctorCodes(root);
      expect(codes).toContain("GIT_FAILED");
      expect(codes).not.toContain("CHAIN_BROKEN");
      const written = write(root);
      expect(written.ok).toBe(true);
      expect(written.warnings).toEqual([]);
    });
  }

  it("a fresh book: headState timing out gives no refusal", () => {
    const root = makeBook();
    rec.fault = { match: (a) => a[0] === "rev-parse", timedOut: true };
    expect(write(root).ok).toBe(true);
  });
});
