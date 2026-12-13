// CAP-068 criterion 4: what a history rewrite that drops one stored position
// file does to capdesk. A synthetic book holds V1 and V2 (the head) through
// `positions import`; the rewrite runs in a temp book only; then doctor, an
// import apply, `ledger adopt <dropped path>` and `positions diff` run. This
// is a characterization of shipped behaviour (the measured values live in
// test/helpers/privacy.ts and docs/privacy.md follows them).
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, realpathSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { git } from "../helpers/book.js";
import {
  apply,
  csv,
  importArgv,
  importBook,
  inputFile,
  pos,
  runIn,
  state,
  type Envelope,
} from "../helpers/import-book.js";
import {
  REMOVAL,
  REMOVAL_DETAIL,
  type RemovalCase,
  type RemovalRun,
} from "../helpers/privacy.js";

const repo = path.resolve(import.meta.dirname, "../..");
const DROPPABLE = /^positions\/[0-9]{4,}-[0-9a-f]{16}\.yaml$/;

/** Every positions file in the book, oldest (lowest number) first. */
function positionFiles(root: string): string[] {
  return git(root, "ls-files", "positions").trim().split("\n").sort();
}

function expectRun(
  c: RemovalCase,
  run: RemovalRun,
  r: { code: number; body?: Envelope },
) {
  const want = REMOVAL[c][run];
  expect(r.code, `${c}/${run} exit`).toBe(want.exit);
  expect(
    r.body?.errors.map((e) => e.code),
    `${c}/${run} errors`,
  ).toEqual(want.errors);
  expect(
    r.body?.warnings.map((e) => e.code),
    `${c}/${run} warnings`,
  ).toEqual(want.warnings);
}

async function scenario(c: RemovalCase) {
  const root = importBook();
  expect(readFileSync(path.join(root, ".capdesk/config.yaml"), "utf8")).toMatch(
    /"autocommit": true/,
  );
  // Store V1, then V2 (the head).
  expect(
    (
      await apply(
        root,
        csv(pos("ACC-1", { instrument: "ETF-WORLD" }, "10")),
        "ACC-1",
      )
    ).code,
  ).toBe(0);
  expect(
    (
      await apply(
        root,
        csv(pos("ACC-1", { instrument: "ETF-WORLD" }, "12")),
        "ACC-1",
      )
    ).code,
  ).toBe(0);
  const files = positionFiles(root);
  expect(files).toHaveLength(2);
  const [v1, v2] = files as [string, string];
  const headId = /"positions": "(sha256:[0-9a-f]{64})"/.exec(
    readFileSync(path.join(root, ".capdesk/state.yaml"), "utf8"),
  )?.[1] as string;
  expect(headId).toBeTruthy();
  const dropped = c === "a" ? v1 : v2;

  // Safety floor: the rewrite must never reach this repository.
  expect(root.startsWith(realpathSync(tmpdir()) + path.sep)).toBe(true);
  expect(root).not.toBe(repo);
  expect(realpathSync(git(root, "rev-parse", "--show-toplevel").trim())).toBe(
    root,
  );
  expect(dropped).toMatch(DROPPABLE);

  // The rewrite: drop the file from every commit.
  execFileSync(
    "git",
    [
      "-C",
      root,
      "filter-branch",
      "-f",
      "--index-filter",
      `git rm --cached --ignore-unmatch -- ${dropped}`,
      "--",
      "--all",
    ],
    {
      env: { ...process.env, FILTER_BRANCH_SQUELCH_WARNING: "1" },
      stdio: "ignore",
      timeout: 30_000,
      killSignal: "SIGKILL",
    },
  );
  expect(git(root, "rev-list", "HEAD", "--", dropped).trim()).toBe("");
  // filter-branch checks the rewritten HEAD out, so the file leaves the working tree too.
  expect(existsSync(path.join(root, dropped))).toBe(false);
  expect(
    readFileSync(path.join(root, ".capdesk/ledger.jsonl"), "utf8"),
  ).toContain(dropped);
  const s0 = state(root);
  const cwd = inputFile("x").cwd;

  // (i) doctor
  const doctor = await runIn(cwd, ["doctor", "--book", root]);
  expectRun(c, "doctor", doctor);
  const missing = doctor.body?.errors.filter((e) => e.code === "FILE_MISSING");
  expect(missing?.map((e) => e.file)).toEqual([dropped]);
  const uncommitted = doctor.body?.errors.filter(
    (e) => e.code === "UNCOMMITTED",
  );
  expect(uncommitted?.map((e) => e.file)).toEqual([dropped]);

  // (ii) a new import apply with the head from state.yaml
  const f = inputFile(csv(pos("ACC-1", { instrument: "ETF-WORLD" }, "15")));
  const imp = await runIn(
    f.cwd,
    importArgv(
      root,
      f.name,
      "ACC-1",
      "--expect-head",
      headId,
      "--approval",
      "approved",
    ),
  );
  expectRun(c, "import", imp);
  expect(imp.body?.errors.map((e) => e.file)).toEqual([dropped]);
  expect(state(root)).toEqual(s0);

  // (iii) adopt the deletion
  const adopt = await runIn(cwd, [
    "ledger",
    "adopt",
    dropped,
    "--approval",
    "approved",
    "--book",
    root,
  ]);
  expectRun(c, "adopt", adopt);
  expect(adopt.body?.errors[0]?.message).toContain(REMOVAL_DETAIL.adoptMessage);
  expect(state(root)).toEqual(s0);

  // (iv) positions diff, a read
  const diff = await runIn(cwd, ["positions", "diff", "--book", root]);
  expectRun(c, "diff", diff);
  expect(diff.body?.warnings[0]?.message).toBe(
    REMOVAL_DETAIL.diffWarningMessage,
  );
  expect(diff.body?.errors[0]?.field).toBe(REMOVAL_DETAIL.diffField[c]);
  expect(state(root)).toEqual(s0);
}

describe("CAP-068 criterion 4: a stored position file is dropped from history", () => {
  it(
    "case a: V1 dropped, runs (i) to (iv) give REMOVAL.a",
    { timeout: 60_000 },
    () => scenario("a"),
  );
  it(
    "case b: V2, the head, dropped, runs (i) to (iv) give REMOVAL.b",
    { timeout: 60_000 },
    () => scenario("b"),
  );
});
