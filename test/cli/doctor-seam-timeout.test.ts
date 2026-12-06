// CAP-008 Security S-2 (note 316927bd), fixed per Architect gf-arch48 (note
// 23d9a205, ADR-0004 gf-arch48), R4 and R5, in process: run(argv, io) on
// DEFAULT_COMMANDS with node:child_process wrapped (the doctor-seam.test.ts
// approach). Every call passes through to the real module except where a test
// injects a timeout. Fixtures are synthetic books in temp dirs.
import { beforeEach, describe, expect, it, vi } from "vitest";

type RealCp = typeof import("node:child_process");

interface GitCall {
  /** The args after --work-tree=, with leading `-c key=value` pairs removed. */
  rest: string[];
  opts: Record<string, unknown>;
}

const rec = vi.hoisted(() => ({
  calls: [] as GitCall[],
  /** Throw a timeout for the call whose args end with these. */
  timeoutTail: undefined as string[] | undefined,
}));

vi.mock("node:child_process", async (importOriginal) => {
  const real = await importOriginal<RealCp>();
  const wrapped = {
    ...real,
    execFileSync: ((file: string, args: readonly string[], opts: object) => {
      if (file === "git") {
        const at = args.findIndex((a) => a.startsWith("--work-tree="));
        const rest = args.slice(at + 1);
        while (rest[0] === "-c") rest.splice(0, 2);
        rec.calls.push({ rest, opts: { ...opts } });
        const tail = rec.timeoutTail;
        if (
          tail !== undefined &&
          args.length >= tail.length &&
          tail.every((a, i) => args[args.length - tail.length + i] === a)
        ) {
          throw Object.assign(new Error("x"), { code: "ETIMEDOUT" });
        }
      }
      return real.execFileSync(file, args, opts as never);
    }) as RealCp["execFileSync"],
  };
  return { ...wrapped, default: wrapped };
});

const { run } = await import("../../src/cli/main.js");
const { headState } = await import("../../src/core/book/git.js");
const { HOST, makeBook, NOW } = await import("../helpers/book.js");
const { testWrite } = await import("../helpers/doctor.js");

const io = {
  now: new Date(NOW),
  env: {},
  cwd: "/",
  host: HOST,
  pid: process.pid,
};

beforeEach(() => {
  rec.calls = [];
  rec.timeoutTail = undefined;
});

interface Body {
  errors: { code: string }[];
}

describe("a timed-out HEAD read is failed, not unborn (gf-arch48 R4)", () => {
  it("rev-parse --verify -q HEAD timing out: headState is failed; doctor gives exactly GIT_FAILED, exit 1, no UNCOMMITTED", async () => {
    const root = makeBook();
    testWrite(root, { "a.txt": "a\n" });
    rec.timeoutTail = ["rev-parse", "--verify", "-q", "HEAD"];
    expect(headState(root)).toEqual({ state: "failed" });
    const r = await run(["doctor", "--book", root, "--json"], io);
    expect(r.code).toBe(1);
    const body = JSON.parse(r.stdout) as Body;
    expect(body.errors.map((e) => e.code)).toEqual(["GIT_FAILED"]);
  });
});

describe("only doctor's read calls carry the limit (gf-arch48 R5)", () => {
  it("every git call of one doctor run has timeout 10000 and killSignal SIGKILL", async () => {
    const root = makeBook();
    testWrite(root, { "a.txt": "a\n" });
    rec.calls = [];
    const r = await run(["doctor", "--book", root, "--json"], io);
    expect(r.code).toBe(0);
    expect(rec.calls.length).toBeGreaterThan(0);
    for (const call of rec.calls) {
      expect([call.rest[0], call.opts.timeout, call.opts.killSignal]).toEqual([
        call.rest[0],
        10000,
        "SIGKILL",
      ]);
    }
  });

  it("a write's add and commit calls have no timeout", () => {
    const root = makeBook();
    rec.calls = [];
    expect(testWrite(root, { "a.txt": "a\n" })).toBe(true);
    const subs = rec.calls.map((c) => c.rest[0]);
    expect(subs).toContain("add");
    expect(subs).toContain("commit");
    for (const call of rec.calls) {
      if (call.rest[0] !== "add" && call.rest[0] !== "commit") continue;
      expect("timeout" in call.opts).toBe(false);
    }
  });
});
