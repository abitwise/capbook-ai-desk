// CAP-166 QE (cap166-qe): ADR-0032 decision 7 at the edges cap166-pack-guards
// leaves open. The workflow check reads argv only and needs no run on disk; the
// as-of check comes after the open-run check and before any build, so it wins
// over every build fault and calls no builder; a refusal leaves no trace, and the
// right call afterwards stores one pack. Synthetic data only.
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import type { PackBuilder } from "../../src/core/context/builders.js";
import { parseBook } from "../../src/core/model/yaml.js";
import { makeBook, snapshot, tempDir } from "../helpers/book.js";
import { AS_OF } from "../helpers/compute-book.js";
import {
  builderOf,
  jsonWith,
  opt,
  part,
  req,
  ROLE,
  runWith,
  subjectBuilder,
} from "../helpers/context-builders.js";
import { start } from "../helpers/run-book.js";

const RUN = "0001-status";
const packsDir = (root: string) => path.join(root, "runs", RUN, "packs");
const WORKFLOW = {
  code: "FLAG_VALUE_INVALID",
  message: "--workflow must be the workflow of the run that --run names",
  field: "workflow",
};
const MISMATCH = {
  code: "AS_OF_MISMATCH",
  message: "the as-of is not the run's as-of",
  field: "as-of",
  hint: `pass --as-of ${AS_OF}`,
};

async function openRun(): Promise<string> {
  const root = makeBook();
  expect((await start(root)).code).toBe(0);
  return root;
}

/** A builder that counts its calls to `sections`. */
function counted(builder: PackBuilder) {
  const calls = { n: 0 };
  const wrapped: PackBuilder = {
    ...builder,
    sections: (input) => {
      calls.n += 1;
      return builder.sections(input);
    },
  };
  return { calls, wrapped };
}

const context = (workflow: string, ...extra: string[]) => [
  "context",
  ROLE,
  "--workflow",
  workflow,
  ...extra,
];

describe("cap166-qe: the workflow check is argv only", () => {
  it.each([
    ["update", RUN],
    ["status", "0001-setup"],
    ["setup", "0001-update"],
    ["anything", RUN],
    ["status", "10000-setup"],
  ])(
    "--workflow %s --run %s: one FLAG_VALUE_INVALID, whether or not the run exists",
    async (workflow, run) => {
      const root = await openRun();
      const was = snapshot(root);
      const r = await jsonWith(
        [subjectBuilder],
        root,
        context(workflow, "--run", run, "--as-of", AS_OF),
      );
      expect(r.code).toBe(2);
      expect(r.body.errors).toEqual([WORKFLOW]);
      expect(snapshot(root)).toEqual(was);
    },
  );

  it("in text mode the message reaches stderr and stdout is empty", async () => {
    const r = await runWith(
      [subjectBuilder],
      tempDir(),
      context("setup", "--run", RUN, "--as-of", AS_OF),
    );
    expect(r.code).toBe(2);
    expect(r.stdout).toBe("");
    expect(r.stderr).toContain(WORKFLOW.message);
  });

  it.each(["0001-other", "1-status", "0001-status/", "x0001-status"])(
    "--run %j is not in the id form: RUN_NOT_FOUND alone, no workflow fault",
    async (run) => {
      const root = await openRun();
      const was = snapshot(root);
      const r = await jsonWith(
        [subjectBuilder],
        root,
        context("setup", "--run", run, "--as-of", AS_OF),
      );
      expect(r.code).toBe(2);
      expect(r.body.errors.map((e) => e.code)).toEqual(["RUN_NOT_FOUND"]);
      expect(snapshot(root)).toEqual(was);
    },
  );

  it("an empty --run is the usage fault of field run, not a workflow fault", async () => {
    const r = await jsonWith(
      [subjectBuilder],
      tempDir(),
      context("setup", "--run", "", "--as-of", AS_OF),
    );
    expect(r.code).toBe(2);
    expect(r.body.errors.map((e) => [e.code, e.field])).toEqual([
      ["FLAG_VALUE_INVALID", "run"],
    ]);
  });

  it("without --run any workflow the builder serves builds as before", async () => {
    const root = await openRun();
    const builder = builderOf({
      workflows: ["setup"],
      sections: () => [req("task", part("The task."))],
    });
    const r = await jsonWith(
      [builder],
      root,
      context("setup", "--as-of", AS_OF),
    );
    expect(r.code).toBe(0);
    expect(r.body.errors).toEqual([]);
  });
});

describe("cap166-qe: the as-of check comes before the build", () => {
  const faulty = builderOf({ sections: () => [req("task", part("> q"))] });

  it.each([
    ["an unknown role", "nobody", subjectBuilder],
    ["a builder whose section breaks decision 6", ROLE, faulty],
  ])(
    "%s at another as-of: AS_OF_MISMATCH alone, and no builder is called",
    async (_, role, builder) => {
      const root = await openRun();
      const was = snapshot(root);
      const { calls, wrapped } = counted(builder);
      const argv = ["context", role, "--workflow", "status", "--run", RUN];
      const r = await jsonWith([wrapped], root, [
        ...argv,
        "--as-of",
        "2026-11-26",
      ]);
      expect(r.code).toBe(2);
      expect(r.body.errors).toEqual([MISMATCH]);
      expect(r.body.data).toEqual({ run: RUN, as_of: AS_OF });
      expect(calls.n).toBe(0);
      expect(existsSync(packsDir(root))).toBe(false);
      expect(snapshot(root)).toEqual(was);
    },
  );

  it("an explicit later as-of is refused too", async () => {
    const root = await openRun();
    const r = await jsonWith(
      [subjectBuilder],
      root,
      context("status", "--run", RUN, "--as-of", "2026-11-28"),
    );
    expect(r.code).toBe(2);
    expect(r.body.errors).toEqual([MISMATCH]);
  });

  it("in text mode the hint names the run's date", async () => {
    const root = await openRun();
    const r = await runWith(
      [subjectBuilder],
      root,
      context("status", "--run", RUN, "--as-of", "2026-11-26"),
    );
    expect(r.code).toBe(2);
    expect(r.stdout).toBe("");
    expect(r.stderr).toContain("the as-of is not the run's as-of");
    expect(r.stderr).toContain(`pass --as-of ${AS_OF}`);
  });

  it("a malformed as-of is AS_OF_INVALID, not a mismatch", async () => {
    const root = await openRun();
    const r = await jsonWith(
      [subjectBuilder],
      root,
      context("status", "--run", RUN, "--as-of", "2026-02-30"),
    );
    expect(r.code).toBe(2);
    expect(r.body.errors.map((e) => e.code)).toEqual(["AS_OF_INVALID"]);
  });

  it("a run with no manifest at another as-of: RUN_NOT_FOUND alone", async () => {
    const root = await openRun();
    const r = await jsonWith(
      [subjectBuilder],
      root,
      context("status", "--run", "0002-status", "--as-of", "2026-11-26"),
    );
    expect(r.code).toBe(2);
    expect(r.body.errors.map((e) => e.code)).toEqual(["RUN_NOT_FOUND"]);
  });

  it("a section fault with the run's as-of is the guard, exit 1, nothing stored", async () => {
    const root = await openRun();
    const was = snapshot(root);
    const sections = () => [
      req("task", part("The task.")),
      opt("extra", [part(`> q\n${"Filler line.\n".repeat(400)}`)]),
    ];
    const r = await jsonWith(
      [builderOf({ budgetBytes: 2048, sections })],
      root,
      context("status", "--run", RUN, "--as-of", AS_OF),
    );
    expect(r.code).toBe(1);
    expect(r.body.errors.map((e) => e.code)).toEqual(["INTERNAL_ERROR"]);
    expect(existsSync(packsDir(root))).toBe(false);
    expect(snapshot(root)).toEqual(was);
  });
});

describe("cap166-qe: a refusal leaves no trace", () => {
  it("after two mismatches the right call stores one pack, one roles entry, one ledger entry", async () => {
    const root = await openRun();
    const ledger = path.join(root, ".capdesk", "ledger.jsonl");
    const lines = () =>
      readFileSync(ledger, "utf8").split("\n").filter(Boolean);
    const before = lines().length;
    for (const asOf of [["--as-of", "2026-11-26"], []]) {
      const r = await jsonWith(
        [subjectBuilder],
        root,
        context("status", "--run", RUN, ...asOf),
      );
      expect(r.body.errors.map((e) => e.code)).toEqual(["AS_OF_MISMATCH"]);
    }
    expect(lines()).toHaveLength(before);
    const stored = await jsonWith(
      [subjectBuilder],
      root,
      context("status", "--run", RUN, "--as-of", AS_OF),
    );
    expect(stored.code).toBe(0);
    expect(lines()).toHaveLength(before + 1);
    const manifest = parseBook(
      readFileSync(path.join(root, "runs", RUN, "manifest.yaml"), "utf8"),
    );
    if (!manifest.ok) throw new Error(manifest.reason);
    expect((manifest.value as { roles: unknown[] }).roles).toHaveLength(1);
    const pack = readFileSync(
      path.join(root, String(stored.body.data.path)),
      "utf8",
    );
    const front = parseBook(pack.slice(4, pack.indexOf("\n---\n") + 1));
    if (!front.ok) throw new Error(front.reason);
    expect(front.value).toMatchObject({ as_of: AS_OF, workflow: "status" });
  });
});
