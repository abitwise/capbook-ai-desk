// CAP-083 QE (R62-2): the cases cap083-diff-count.test.ts does not reach.
// - The race the plan dropped (BA/PM re-check note, Tech Lead plan a9c95d2d):
//   <a>'s read stops at 200, then <b>'s listing fails. The count problem must not
//   mark `positions` reported, so CAP-082's listing problem is still reported.
//   node:fs is wrapped as in test/core/book/cap082-qe.test.ts: listings of
//   `positions/` pass for the scan, then N good ones, then fail with a forged errno.
// - The reverse order (Security S83-1, notes 9214c81f and 305de6cb): only <a>'s
//   resolve listing fails, then <b>'s read stops. The count problem must not
//   check `reported`, so it is kept after the listing problem. Plus the 250+250
//   bound (402).
// - The 200 boundary, two full ids with one id16, the reversed criterion 3, the
//   text (non --json) output, and isCountProblem's table.
// Synthetic data only: broken files are hand-placed `<NNNN>-<id16>.yaml` whose
// bytes do not hash to their id16.
import { writeFileSync } from "node:fs";
import path from "node:path";
import { beforeEach, describe, expect, it, vi } from "vitest";

type RealFs = typeof import("node:fs");

const rec = vi.hoisted(() => ({
  /**
   * Fault: listings of `key` that still succeed, then the errno thrown; with
   * `times`, only that many listings throw and the later ones succeed.
   */
  readdir: new Map<string, { code: string; after: number; times?: number }>(),
  seen: new Map<string, number>(),
  /** Listings that pass through uncounted before the fault's count starts. */
  pass: new Map<string, number>(),
  /** When set, listings of `key` are counted. */
  count: undefined as { key: string; n: number } | undefined,
}));

vi.mock("node:fs", async (importOriginal) => {
  const real = await importOriginal<RealFs>();
  const wrapped = {
    ...real,
    readdirSync: ((p: string, ...rest: unknown[]) => {
      const key = String(p);
      if (rec.count?.key === key) rec.count.n += 1;
      const pass = rec.pass.get(key) ?? 0;
      if (pass > 0) {
        rec.pass.set(key, pass - 1);
        return (real.readdirSync as (...a: unknown[]) => unknown)(p, ...rest);
      }
      const fault = rec.readdir.get(key);
      if (fault !== undefined) {
        const n = rec.seen.get(key) ?? 0;
        rec.seen.set(key, n + 1);
        const last =
          fault.times === undefined ? Infinity : fault.after + fault.times;
        if (n >= fault.after && n < last) {
          throw Object.assign(
            new Error(`forged ${fault.code}: scandir '${key}'`),
            { code: fault.code, syscall: "scandir", path: key },
          );
        }
      }
      return (real.readdirSync as (...a: unknown[]) => unknown)(p, ...rest);
    }) as RealFs["readdirSync"],
  };
  return { ...wrapped, default: wrapped };
});

const { run } = await import("../../src/cli/main.js");
const { isCountProblem } = await import("../../src/core/book/versions.js");
const { outOfBandScan } = await import("../../src/core/book/doctor.js");
const { HOST, NOW } = await import("../helpers/book.js");
const { bookV1V2 } = await import("../helpers/positions-book.js");

const io = {
  now: new Date(NOW),
  env: {},
  cwd: "/",
  host: HOST,
  pid: process.pid,
};
const X = "1111222233334444";
const Y = "5555666677778888";
const CODES = ["EACCES", "EIO", "ESTALE"] as const;
const count = (n: number) =>
  `the directory holds ${n} stored versions named with this id; reading stopped after the first 200 faults`;

interface Problem {
  code: string;
  message: string;
  file?: string;
}

beforeEach(() => {
  rec.readdir.clear();
  rec.seen.clear();
  rec.pass.clear();
  rec.count = undefined;
});

/** `n` broken files named with `id16`, numbered from `from`. */
function place(root: string, id16: string, n: number, from: number) {
  for (let i = 0; i < n; i += 1) {
    const name = `${String(from + i).padStart(4, "0")}-${id16}.yaml`;
    writeFileSync(path.join(root, "positions", name), `broken ${i}\n`);
  }
}

/**
 * Fails listings of `<root>/positions` after the scan's and `after` good ones;
 * with `times`, only that many fail.
 */
function armAfterScan(
  root: string,
  code: string,
  after: number,
  times?: number,
) {
  const key = path.join(root, "positions");
  rec.count = { key, n: 0 };
  outOfBandScan(root);
  rec.pass.set(key, rec.count.n);
  rec.count = undefined;
  rec.readdir.set(
    key,
    times === undefined ? { code, after } : { code, after, times },
  );
}

async function diff(root: string, a: string, b: string) {
  const r = await run(
    ["positions", "diff", "--book", root, "--json", "--", a, b],
    io,
  );
  const body = JSON.parse(r.stdout) as { errors: Problem[] };
  return { code: r.code, errors: body.errors };
}

const files = (id16: string, n: number, from: number): [string, string][] =>
  Array.from({ length: n }, (_, i) => [
    "FILE_MODIFIED",
    `positions/${String(from + i).padStart(4, "0")}-${id16}.yaml`,
  ]);

const pairs = (errors: Problem[]) =>
  errors.map((e) => [e.code, e.file] as [string, string | undefined]);

describe("CAP-083 QE: a count problem never hides CAP-082's listing problem", () => {
  // Listings in the two-argument form: check a, check b, resolve a, resolve b.
  // After 3 good ones, a's read stops at 200 and b's read cannot list the folder.
  it.each(CODES)(
    "<a> stops at 200 of 201, then <b>'s listing fails with %s: exit 2, 202 errors, the listing problem last",
    async (code) => {
      const { root, s2 } = bookV1V2();
      place(root, X, 201, 100);
      armAfterScan(root, code, 3);
      const r = await diff(root, X, s2.id.slice(7, 23));
      const listings = rec.seen.get(path.join(root, "positions"));
      expect(listings).toBe(4);
      expect(r.code).toBe(2);
      expect(r.errors).toHaveLength(202);
      expect(pairs(r.errors)).toEqual([
        ...files(X, 200, 100),
        ["FILE_MODIFIED", "positions"],
        ["FILE_MODIFIED", "positions"],
      ]);
      expect(r.errors[200]?.message).toBe(count(201));
      expect(r.errors[201]?.message).toBe(
        `the directory cannot be listed (${code})`,
      );
      expect(JSON.stringify(r.errors)).not.toContain("forged");
    },
  );
});

describe("CAP-083 QE: the reverse order, a listing problem never hides a count problem (S83-1)", () => {
  // Listings: check a, check b, resolve a, resolve b. Only the 3rd (resolve a)
  // fails, so <a>'s listing problem enters `reported` first; then <b>'s read
  // stops at 200. At base f71365a0 <b>'s count problem was dropped (201).
  it.each(CODES)(
    "<a>'s listing fails with %s, then <b> = Y stops at 200 of 201: exit 2, 202 errors, the listing problem first",
    async (code) => {
      const { root } = bookV1V2();
      place(root, X, 1, 100);
      place(root, Y, 201, 500);
      armAfterScan(root, code, 2, 1);
      const r = await diff(root, X, Y);
      expect(rec.seen.get(path.join(root, "positions"))).toBe(4);
      expect(r.code).toBe(2);
      expect(r.errors).toHaveLength(202);
      expect(pairs(r.errors)).toEqual([
        ["FILE_MODIFIED", "positions"],
        ...files(Y, 200, 500),
        ["FILE_MODIFIED", "positions"],
      ]);
      expect(r.errors[0]?.message).toBe(
        `the directory cannot be listed (${code})`,
      );
      expect(r.errors[201]?.message).toBe(count(201));
      expect(JSON.stringify(r.errors)).not.toContain("forged");
    },
  );

  it("<a> = X's listing fails, then <b> = sha256:X+48 stops at 200 of 201: 202 errors, X's 200 at <b>", async () => {
    const { root } = bookV1V2();
    place(root, X, 201, 100);
    armAfterScan(root, "EIO", 2, 1);
    const r = await diff(root, X, `sha256:${X}${"b".repeat(48)}`);
    expect(rec.seen.get(path.join(root, "positions"))).toBe(4);
    expect(r.code).toBe(2);
    expect(r.errors).toHaveLength(202);
    expect(pairs(r.errors)).toEqual([
      ["FILE_MODIFIED", "positions"],
      ...files(X, 200, 100),
      ["FILE_MODIFIED", "positions"],
    ]);
    expect(r.errors[0]?.message).toBe("the directory cannot be listed (EIO)");
    expect(r.errors[201]?.message).toBe(count(201));
  });

  it("the bound: 250 broken for X and 250 for Y give exactly 402 errors, 2 naming positions", async () => {
    const { root } = bookV1V2();
    place(root, X, 250, 100);
    place(root, Y, 250, 500);
    const r = await diff(root, X, Y);
    expect(r.code).toBe(2);
    expect(r.errors).toHaveLength(402);
    expect(pairs(r.errors)).toEqual([
      ...files(X, 200, 100),
      ["FILE_MODIFIED", "positions"],
      ...files(Y, 200, 500),
      ["FILE_MODIFIED", "positions"],
    ]);
    expect(r.errors[200]?.message).toBe(count(250));
    expect(r.errors[401]?.message).toBe(count(250));
  });
});

describe("CAP-083 QE: edges of the two stops", () => {
  it("200 broken files for X is no stop: X 200 and Y 201 give 401 errors, one count problem, Y's", async () => {
    const { root } = bookV1V2();
    place(root, X, 200, 100);
    place(root, Y, 201, 500);
    const r = await diff(root, X, Y);
    expect(r.code).toBe(2);
    expect(r.errors).toHaveLength(401);
    expect(pairs(r.errors)).toEqual([
      ...files(X, 200, 100),
      ...files(Y, 200, 500),
      ["FILE_MODIFIED", "positions"],
    ]);
    expect(r.errors[400]?.message).toBe(count(201));
  });

  it("two full ids with one id16: X's 200 once, then a's and b's count problems (202)", async () => {
    const { root } = bookV1V2();
    place(root, X, 201, 100);
    const r = await diff(
      root,
      `sha256:${X}${"b".repeat(48)}`,
      `sha256:${X}${"c".repeat(48)}`,
    );
    expect(r.code).toBe(2);
    expect(r.errors).toHaveLength(202);
    expect(pairs(r.errors)).toEqual([
      ...files(X, 200, 100),
      ["FILE_MODIFIED", "positions"],
      ["FILE_MODIFIED", "positions"],
    ]);
    expect(r.errors[200]?.message).toBe(count(201));
    expect(r.errors[201]?.message).toBe(count(201));
  });

  it("criterion 3 reversed: <a> the full id, <b> the id16: 202 errors", async () => {
    const { root } = bookV1V2();
    place(root, X, 201, 100);
    const r = await diff(root, `sha256:${X}${"b".repeat(48)}`, X);
    expect(r.code).toBe(2);
    expect(r.errors).toHaveLength(202);
    expect(r.errors[200]?.message).toBe(count(201));
    expect(r.errors[201]?.message).toBe(count(201));
  });

  it("text output (no --json): exit 2, both count problems on stderr", async () => {
    const { root } = bookV1V2();
    place(root, X, 201, 100);
    place(root, Y, 205, 500);
    const r = await run(["positions", "diff", "--book", root, "--", X, Y], io);
    expect(r.code).toBe(2);
    const lines = r.stderr.split("\n");
    expect(lines.filter((l) => l.includes(count(201)))).toHaveLength(1);
    expect(lines.filter((l) => l.includes(count(205)))).toHaveLength(1);
    expect(
      lines.filter((l) => l.includes("does not match the id in its name")),
    ).toHaveLength(400);
  });
});

describe("CAP-083 QE: isCountProblem tells only the count problem apart", () => {
  it.each([
    [
      "the count problem",
      { code: "FILE_MODIFIED", file: "positions", message: count(201) },
      true,
    ],
    [
      "the count problem of policy/",
      { code: "FILE_MODIFIED", file: "policy", message: count(999) },
      true,
    ],
    [
      "CAP-082's listing problem",
      {
        code: "FILE_MODIFIED",
        file: "positions",
        message: "the directory cannot be listed (EIO)",
      },
      false,
    ],
    [
      "a candidate file",
      {
        code: "FILE_MODIFIED",
        file: `positions/0100-${X}.yaml`,
        message: "the stored version does not match the id in its name",
      },
      false,
    ],
    [
      "a candidate file whose message has the count prefix",
      {
        code: "FILE_MODIFIED",
        file: `positions/0100-${X}.yaml`,
        message: count(201),
      },
      false,
    ],
    [
      "the heads file's count problem",
      {
        code: "FILE_MODIFIED",
        file: ".capdesk/state.yaml",
        message: "the heads file has 201 faults; only the first 200 are listed",
      },
      false,
    ],
    [
      "the count message with no file",
      { code: "FILE_MODIFIED", message: count(201) },
      false,
    ],
    [
      "the count message under another code",
      { code: "REF_NOT_FOUND", file: "positions", message: count(201) },
      false,
    ],
  ] as const)("%s", (_, p, want) => {
    expect(isCountProblem(p)).toBe(want);
  });
});
