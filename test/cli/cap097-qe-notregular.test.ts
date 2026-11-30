// CAP-097 QE, R-notregular (ADR-0011 gf-arch64): the not-regular row's hint,
// byte for byte at the CLI, on both of its paths: rule 5 (a ledgered
// strategy.md that is now a FIFO, FILE_MODIFIED) and rule 6 (an untracked
// FIFO, symlink or mode-000 strategy.md). test/cli/ledger-adopt.test.ts holds
// the row's hint at :89 but never reads it. This file rides with the final
// R-notregular commit: if the owner declines that commit, drop this file too.
// The FIFO cases run the built CLI in a child with a 10 s SIGKILL timer.
// Synthetic temp books made by init.
import { spawnSync } from "node:child_process";
import {
  chmodSync,
  closeSync,
  constants,
  lstatSync,
  openSync,
  renameSync,
  symlinkSync,
  unlinkSync,
  writeFileSync,
} from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, describe, expect, it } from "vitest";
import { run } from "../../src/cli/main.js";
import { makeBook, snapshot, tempDir } from "../helpers/book.js";
import {
  adoptRun,
  APPROVAL,
  doctorRun,
  guardedWrite,
  io,
  R_NOTREGULAR,
  T2,
  type Body,
} from "../helpers/cap097.js";
import { mkfifo, testWrite } from "../helpers/doctor.js";

const MESSAGE = "strategy.md is not a regular file that can be read";
const bin = fileURLToPath(new URL("../../dist/cli/index.js", import.meta.url));

const fifos: string[] = [];
const locked: string[] = [];
afterEach(() => {
  for (const fifo of fifos.splice(0)) {
    try {
      closeSync(openSync(fifo, constants.O_WRONLY | constants.O_NONBLOCK));
    } catch {
      // no reader left
    }
  }
  for (const file of locked.splice(0)) chmodSync(file, 0o644);
});

const refusal = (message: string) => ({
  code: "NOT_ADOPTABLE",
  message,
  file: "strategy.md",
  hint: R_NOTREGULAR,
});

/** `ledger adopt strategy.md` with an approval, in a child bounded at 10 s. */
function adoptChild(root: string): Body {
  const started = Date.now();
  const r = spawnSync(
    process.execPath,
    [
      bin,
      "ledger",
      "adopt",
      "strategy.md",
      "--approval",
      APPROVAL,
      "--book",
      root,
      "--json",
    ],
    { encoding: "utf8", timeout: 10_000, killSignal: "SIGKILL" },
  );
  expect(r.error).toBeUndefined();
  expect(r.signal).toBeNull();
  expect(Date.now() - started).toBeLessThan(10_000);
  expect(r.status).toBe(2);
  return JSON.parse(r.stdout) as Body;
}

describe("QE R-notregular: the not-regular hint byte for byte at the CLI", () => {
  it("rule 5: a ledgered strategy.md that is now a FIFO (FILE_MODIFIED)", () => {
    const root = makeBook();
    testWrite(root, { "strategy.md": "# strategy\n" });
    const fifo = path.join(root, "strategy.md");
    unlinkSync(fifo);
    mkfifo(fifo);
    fifos.push(fifo);
    expect(adoptChild(root).errors).toEqual([refusal(MESSAGE)]);
    expect(lstatSync(fifo).isFIFO()).toBe(true);
  }, 30_000);

  it("rule 6: an untracked FIFO strategy.md", () => {
    const root = makeBook();
    const fifo = path.join(root, "strategy.md");
    mkfifo(fifo);
    fifos.push(fifo);
    expect(adoptChild(root).errors).toEqual([refusal(MESSAGE)]);
    expect(lstatSync(fifo).isFIFO()).toBe(true);
  }, 30_000);

  it("rule 6: an untracked symlink strategy.md, in JSON and in text", async () => {
    const root = makeBook();
    const target = path.join(tempDir(), "outside.md");
    writeFileSync(target, "# outside\n");
    symlinkSync(target, path.join(root, "strategy.md"));
    expect((await adoptRun(root, ["strategy.md"])).body.errors).toEqual([
      refusal(MESSAGE),
    ]);
    const text = await run(
      [
        "ledger",
        "adopt",
        "strategy.md",
        "--approval",
        APPROVAL,
        "--book",
        root,
      ],
      io,
    );
    expect(text.code).toBe(2);
    expect(text.stderr).toContain(`  hint: ${R_NOTREGULAR}\n`);
  });

  it("rule 6: an untracked mode-000 strategy.md (non-root run), with (EACCES)", async () => {
    const root = makeBook();
    const file = path.join(root, "strategy.md");
    writeFileSync(file, "# strategy\n");
    chmodSync(file, 0o000);
    locked.push(file);
    expect((await adoptRun(root, ["strategy.md"])).body.errors).toEqual([
      refusal(`${MESSAGE} (EACCES)`),
    ]);
  });

  it("the loop closes: T2, then adopt refuses an untracked symlink and names moving it out, which then works", async () => {
    const root = makeBook();
    const target = path.join(tempDir(), "outside.md");
    writeFileSync(target, "# outside\n");
    symlinkSync(target, path.join(root, "strategy.md"));
    expect(
      (await doctorRun(root)).body.errors.map((e) => [e.file, e.hint]),
    ).toEqual([["strategy.md", T2]]);
    const before = snapshot(root);
    const got = await adoptRun(root, ["strategy.md"]);
    expect(got.body.errors[0]?.hint).toContain("move it out of the book");
    expect(snapshot(root)).toEqual(before);
    renameSync(path.join(root, "strategy.md"), path.join(tempDir(), "s.md"));
    expect((await guardedWrite(root)).code).toBe(0);
  });
});
