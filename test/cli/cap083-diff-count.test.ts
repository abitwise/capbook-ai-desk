// CAP-083 (R62-2): `capdesk positions diff <a> <b>` keeps the count problem of
// each reference whose read stopped (ADR-0006 gf-arch41, NFR-10). Before the fix
// the second count problem was dropped by the once-per-file dedupe, so two stops
// gave 401 errors, not 402. Synthetic data only: broken files are hand-placed
// `<NNNN>-<id16>.yaml` whose bytes do not hash to their id16.
import { writeFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { run, type Io } from "../../src/cli/main.js";
import { HOST, NOW } from "../helpers/book.js";
import { bookV1V2 } from "../helpers/positions-book.js";

const io: Io = {
  now: new Date(NOW),
  env: {},
  cwd: "/",
  host: HOST,
  pid: process.pid,
};
const X = "1111222233334444";
const Y = "5555666677778888";
const MISMATCH = "the stored version does not match the id in its name";
const count = (n: number) =>
  `the directory holds ${n} stored versions named with this id; reading stopped after the first 200 faults`;

interface Problem {
  code: string;
  message: string;
  file?: string;
}

/** `n` broken files named with `id16`, numbered from `from`. */
function place(root: string, id16: string, n: number, from: number) {
  for (let i = 0; i < n; i += 1) {
    const name = `${String(from + i).padStart(4, "0")}-${id16}.yaml`;
    writeFileSync(path.join(root, "positions", name), `broken ${i}\n`);
  }
}

async function diff(root: string, a: string, b: string) {
  const r = await run(
    ["positions", "diff", "--book", root, "--json", "--", a, b],
    io,
  );
  const body = JSON.parse(r.stdout) as { errors: Problem[] };
  return { code: r.code, errors: body.errors };
}

/** The `n` file problems of `id16`, in name order from `from`. */
const files = (id16: string, n: number, from: number): [string, string][] =>
  Array.from({ length: n }, (_, i) => [
    "FILE_MODIFIED",
    `positions/${String(from + i).padStart(4, "0")}-${id16}.yaml`,
  ]);

const pairs = (errors: Problem[]) =>
  errors.map((e) => [e.code, e.file] as [string, string | undefined]);

describe("CAP-083: the count problem of each stopped read is kept", () => {
  it("criterion 1: X and Y each stop at 200 of 201 files: 402 errors in order", async () => {
    const { root } = bookV1V2();
    place(root, X, 201, 100);
    place(root, Y, 201, 500);
    const r = await diff(root, X, Y);
    expect(r.code).toBe(2);
    expect(r.errors).toHaveLength(402);
    expect(pairs(r.errors)).toEqual([
      ...files(X, 200, 100),
      ["FILE_MODIFIED", "positions"],
      ...files(Y, 200, 500),
      ["FILE_MODIFIED", "positions"],
    ]);
    expect(r.errors[0]?.message).toBe(MISMATCH);
    expect(r.errors[200]?.message).toBe(count(201));
    expect(r.errors[401]?.message).toBe(count(201));
  });

  it("criterion 2: 201 files for X and 205 for Y: Y's count problem says 205", async () => {
    const { root } = bookV1V2();
    place(root, X, 201, 100);
    place(root, Y, 205, 500);
    const r = await diff(root, X, Y);
    expect(r.code).toBe(2);
    expect(r.errors).toHaveLength(402);
    expect(r.errors[200]?.message).toBe(count(201));
    expect(r.errors[401]?.message).toBe(count(205));
  });

  it("criterion 3: the same id16 twice: its 200 problems once, then two count problems", async () => {
    const { root } = bookV1V2();
    place(root, X, 201, 100);
    const r = await diff(root, X, `sha256:${X}${"b".repeat(48)}`);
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
});
