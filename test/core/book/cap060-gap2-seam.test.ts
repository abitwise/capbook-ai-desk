// CAP-060 criterion 10 (e); ADR-0004 (cap-060-arch) item 3: the `ls-tree -r`
// read of a tree at a deleted path fails or times out. The check after the
// commit gives the gf-arch67 pair and doctor gives exactly 1 GIT_FAILED with
// no UNCOMMITTED; neither throws. node:child_process is a passthrough that can
// fail one read-only git call (one with a time limit), as in
// test/core/book/cap104-qe.test.ts.
import { chmodSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { beforeEach, describe, expect, it, vi } from "vitest";

const rec = vi.hoisted(() => ({
  fired: 0,
  fault: undefined as { timedOut: boolean } | undefined,
}));

/** The helper's second read: `ls-tree -r ... -- d`. */
function isTreeRead(rest: string[]): boolean {
  return rest[0] === "ls-tree" && rest.includes("-r") && rest.at(-1) === "d";
}

vi.mock("node:child_process", async (importOriginal) => {
  const real = await importOriginal<typeof import("node:child_process")>();
  return {
    ...real,
    execFileSync: ((file: string, args: readonly string[], opts: unknown) => {
      if (file === "git" && args.some((a) => a.startsWith("--work-tree="))) {
        const o = (opts ?? {}) as { timeout?: unknown };
        const rest = args.filter(
          (a) =>
            a !== "--literal-pathspecs" &&
            !a.startsWith("--git-dir=") &&
            !a.startsWith("--work-tree="),
        );
        if (o.timeout !== undefined && rec.fault && isTreeRead(rest)) {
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
const { commitCount, HOST, makeBook, NOW } =
  await import("../../helpers/book.js");

const FIRST = {
  code: "GIT_FAILED",
  message: "git could not commit the change",
  hint: "files and ledger are consistent; the next successful write commits them",
};
const PAIR = {
  code: "GIT_FAILED",
  message: "git could not confirm that the commit matches the ledger",
  hint: "a file may have changed while capdesk committed it; run capdesk doctor",
};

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

/** `d` written, its delete refused by a pre-commit hook, the hook removed. */
function failedDelete(): string {
  const root = makeBook();
  expect(write(root, { d: "d\n" }).ok).toBe(true);
  const hook = path.join(root, ".git", "hooks", "pre-commit");
  mkdirSync(path.dirname(hook), { recursive: true });
  writeFileSync(hook, "#!/bin/sh\nexit 1\n");
  chmodSync(hook, 0o755);
  expect(write(root, { d: null })).toEqual({
    ok: false,
    errors: [FIRST],
    warnings: [],
  });
  rmSync(hook);
  return root;
}

async function doctorCodes(root: string): Promise<string[]> {
  const r = await run(["doctor", "--book", root, "--json"], {
    now: new Date(NOW),
    env: {},
    cwd: "/",
    host: HOST,
    pid: process.pid,
  });
  return (
    JSON.parse(r.stdout) as { errors: { code: string; message: string }[] }
  ).errors.map((e) => e.code);
}

beforeEach(() => {
  rec.fired = 0;
  rec.fault = undefined;
});

describe("CAP-060 criterion 10 (e): the ls-tree -r read at the deleted path fails closed", () => {
  for (const timedOut of [false, true]) {
    const how = timedOut ? "times out" : "fails";
    it(`the check after the commit: the read ${how}, exactly the pair, nothing thrown`, () => {
      const root = failedDelete();
      const commits = commitCount(root);
      rec.fault = { timedOut };
      const result = write(root, { "d/x": "x\n" });
      rec.fault = undefined;
      expect(rec.fired).toBe(1);
      expect(result).toEqual({ ok: false, errors: [PAIR], warnings: [] });
      expect(commitCount(root)).toBe(commits + 1);
    });

    it(`doctor after a fault-free recovering write: the read ${how}, exactly 1 GIT_FAILED and 0 UNCOMMITTED`, async () => {
      const root = failedDelete();
      expect(write(root, { "d/x": "x\n" })).toMatchObject({ ok: true });
      expect(await doctorCodes(root)).toEqual([]);
      rec.fault = { timedOut };
      const codes = await doctorCodes(root);
      rec.fault = undefined;
      expect(rec.fired).toBe(1);
      expect(codes.filter((c) => c === "GIT_FAILED")).toHaveLength(1);
      expect(codes.filter((c) => c === "UNCOMMITTED")).toHaveLength(0);
    });
  }
});
