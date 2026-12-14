// CAP-145 QE (cap145-qe): the CLI edges of criteria 3 and 5. `run start --harness`
// (step 1, argv only): a low lone surrogate, text mode, step 1 before the profile
// check, and well-formed astral text recorded as given. RUN_NOT_OPEN and the
// caller's RUN_NOT_FOUND through run() with an injected command (no command calls
// the open-run check in this ticket): exit 2 from the registry, the id only in
// data, never in a message line (NFR-14).
import { readdirSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import type { CommandSpec } from "../../src/cli/commands.js";
import { run } from "../../src/cli/main.js";
import { fail, succeed } from "../../src/core/result.js";
import { readManifest, readOpenRun } from "../../src/core/run/manifest.js";
import { makeBook, snapshot } from "../helpers/book.js";
import { AS_OF } from "../helpers/compute-book.js";
import { io, refused, runJson, start } from "../helpers/run-book.js";

const ID = "0001-status";
const FAULT = {
  code: "FLAG_VALUE_INVALID",
  message: "--harness must be well-formed Unicode text",
  field: "harness",
};
const argv = (harness: string) => [
  "run",
  "start",
  "--workflow",
  "status",
  "--dispatch",
  "role-load",
  "--harness",
  harness,
  "--as-of",
  AS_OF,
];

describe("cap145-qe: run start --harness, step 1 (criterion 5)", () => {
  it("a low lone surrogate (U+DC00): exit 2, 1 FLAG_VALUE_INVALID, no runs/ entry", async () => {
    const root = makeBook();
    const runs = readdirSync(path.join(root, "runs"));
    const body = await refused(root, ...argv("\uDC00agent"));
    expect(body.errors).toEqual([FAULT]);
    expect(readdirSync(path.join(root, "runs"))).toEqual(runs);
  });

  it("text mode: exit 2, one error line, no argv text and no replacement character", async () => {
    const root = makeBook();
    const was = snapshot(root);
    const r = await run([...argv("agent\uD800x"), "--book", root], io);
    expect(r.code).toBe(2);
    expect(r.stdout).toBe("");
    expect(r.stderr).toContain(`capdesk: FLAG_VALUE_INVALID: ${FAULT.message}`);
    expect(r.stderr.match(/FLAG_VALUE_INVALID/g)).toHaveLength(1);
    expect(r.stderr).not.toContain("agent");
    expect(r.stderr).not.toContain("\uD800");
    expect(r.stderr).not.toContain("�");
    expect(snapshot(root)).toEqual(was);
  });

  it("step 1 comes before the profile check: --profile readonly gives the same single error", async () => {
    const root = makeBook();
    const body = await refused(
      root,
      ...argv("\uD800"),
      "--profile",
      "readonly",
    );
    expect(body.errors).toEqual([FAULT]);
  });

  it("well-formed astral text is accepted and recorded exactly as given", async () => {
    const root = makeBook();
    const h = "\u{1F916}-agent \u{10FFFF}";
    const r = await runJson(root, ...argv(h));
    expect(r.code).toBe(0);
    const read = readManifest(root, ID);
    if (!read.ok) throw new Error("read");
    expect(read.manifest.harness).toBe(h);
  });
});

/** A test command that runs the open-run check on its positional id. */
const probe = (field: "run" | "id"): CommandSpec => ({
  name: "test open",
  summary: "readOpenRun through run()",
  takesAsOf: true,
  opensBook: true,
  mutates: false,
  options: {},
  positionals: { min: 1, max: 1 },
  run: (args) => {
    const id = args.positionals[0] ?? "";
    const r = readOpenRun(args.book, id, field);
    return r.ok
      ? succeed("test open", args.asOf, { run: r.manifest.run })
      : fail("test open", args.asOf, r.errors, r.data ?? {});
  },
  text: () => "",
});

describe("cap145-qe: the open-run check through run() (criteria 2 and 3)", () => {
  it("a finished run: exit 2, 1 RUN_NOT_OPEN, the id in data only", async () => {
    const root = makeBook();
    expect((await start(root)).code).toBe(0);
    expect((await runJson(root, "run", "finish", ID)).code).toBe(0);
    const was = snapshot(root);
    for (const field of ["run", "id"] as const) {
      const json = await run(
        ["test", "open", ID, "--book", root, "--json"],
        io,
        [probe(field)],
      );
      expect(json.code).toBe(2);
      const body = JSON.parse(json.stdout) as {
        errors: { code: string; field: string }[];
        data: unknown;
      };
      expect(body.errors).toHaveLength(1);
      expect(body.errors[0]).toMatchObject({ code: "RUN_NOT_OPEN", field });
      expect(body.data).toEqual({ run: ID });
      const text = await run(["test", "open", ID, "--book", root], io, [
        probe(field),
      ]);
      expect(text.code).toBe(2);
      expect(text.stderr).toContain(
        "capdesk: RUN_NOT_OPEN: the run is not open",
      );
      expect(text.stderr).not.toContain(ID);
    }
    expect(snapshot(root)).toEqual(was);
  });

  it("an open run: exit 0; a malformed id: exit 2, 1 RUN_NOT_FOUND, no id in stderr", async () => {
    const root = makeBook();
    expect((await start(root)).code).toBe(0);
    const ok = await run(["test", "open", ID, "--book", root, "--json"], io, [
      probe("run"),
    ]);
    expect(ok.code).toBe(0);
    const bad = "1-status";
    const r = await run(["test", "open", bad, "--book", root], io, [
      probe("run"),
    ]);
    expect(r.code).toBe(2);
    expect(r.stderr).toContain(
      "capdesk: RUN_NOT_FOUND: the book has no run with this id",
    );
    expect(r.stderr).not.toContain(bad);
  });
});
