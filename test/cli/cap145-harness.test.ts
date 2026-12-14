// CAP-145 T4: `run start --harness`, step 1 (criterion 5; S24-1 step 1 half, note
// fc850568; NFR-14). Through run(): a POSIX argv cannot carry a lone surrogate.
// The check reads only argv, so it comes before the book checks.
import { readdirSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { makeBook, snapshot, tempDir } from "../helpers/book.js";
import { AS_OF } from "../helpers/compute-book.js";
import { refused, runJson } from "../helpers/run-book.js";

const H = "\uD800";
const ARGV = [
  "run",
  "start",
  "--workflow",
  "status",
  "--dispatch",
  "role-load",
  "--harness",
  `h${H}x`,
  "--as-of",
  AS_OF,
];
const FAULT = {
  code: "FLAG_VALUE_INVALID",
  message: "--harness must be well-formed Unicode text",
  field: "harness",
};

describe("run start --harness that is not well-formed (criterion 5)", () => {
  it("a configured book: exit 2, 1 FLAG_VALUE_INVALID, no argv text, no runs/ entry, book byte-identical", async () => {
    const root = makeBook();
    const runs = readdirSync(path.join(root, "runs"));
    const body = await refused(root, ...ARGV);
    expect(body.errors).toEqual([FAULT]);
    expect(body.errors[0]?.message).not.toContain(H);
    expect(readdirSync(path.join(root, "runs"))).toEqual(runs);
  });

  it("a directory that is not a book: the same single error, no NOT_A_BOOK", async () => {
    const dir = tempDir();
    const was = snapshot(dir);
    const r = await runJson(dir, ...ARGV);
    expect(r.code).toBe(2);
    expect(r.body.errors).toEqual([FAULT]);
    expect(snapshot(dir)).toEqual(was);
  });

  it("a well-formed --harness still opens the run", async () => {
    const root = makeBook();
    const r = await runJson(
      root,
      ...ARGV.map((a) => (a === `h${H}x` ? "harness-1" : a)),
    );
    expect(r.code).toBe(0);
    expect(r.body.data.run).toBe("0001-status");
  });
});
