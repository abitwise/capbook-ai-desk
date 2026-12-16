// CAP-026 T7: `capdesk context` through run() with test builders, the read form
// and the checks before a write (criteria 3, 6, 7, 9, 20 and 22; ADR-0007,
// ADR-0024, ADR-0026, ADR-0032 decisions 3 and 5). Synthetic data only.
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import type { PackBuilder } from "../../src/core/context/builders.js";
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
import { testWrite } from "../helpers/doctor.js";
import { runJson, start } from "../helpers/run-book.js";

const RUN = "0001-status";
const context = (role = ROLE, workflow = "status") => [
  "context",
  role,
  "--workflow",
  workflow,
  "--as-of",
  AS_OF,
];
const codes = (problems: { code: string }[]) => problems.map((p) => p.code);

async function openRun(): Promise<string> {
  const root = makeBook();
  expect((await start(root)).code).toBe(0);
  return root;
}

/** Refused with and without --run: the one error, nothing printed or written. */
async function refusedBothWays(builder: PackBuilder, code: number) {
  const root = await openRun();
  const was = snapshot(root);
  const bodies = [];
  for (const extra of [[], ["--run", RUN]]) {
    const argv = [...context(), ...extra];
    const r = await jsonWith([builder], root, argv);
    expect(r.code).toBe(code);
    expect(r.stderr).toBe("");
    const text = await runWith([builder], root, argv);
    expect(text.code).toBe(code);
    expect(text.stdout).toBe("");
    expect(text.stderr).not.toContain("stack:");
    bodies.push(r.body);
  }
  expect(existsSync(path.join(root, "runs", RUN, "packs"))).toBe(false);
  expect(snapshot(root)).toEqual(was);
  return bodies;
}

describe("the read form", () => {
  it("prints the pack; --json gives the five keys with path null; nothing is written", async () => {
    const root = makeBook();
    const was = snapshot(root);
    const { code, body } = await jsonWith([subjectBuilder], root, context());
    expect(code).toBe(0);
    expect(Object.keys(body.data).sort()).toEqual([
      "bytes",
      "id",
      "omitted",
      "pack",
      "path",
    ]);
    expect(body.data.path).toBeNull();
    const text = await runWith([subjectBuilder], root, context());
    expect(text).toEqual({ code: 0, stdout: body.data.pack, stderr: "" });
    expect(snapshot(root)).toEqual(was);
  });
});

describe("criterion 3: PACK_REQUIRED_OVER_BUDGET", () => {
  it("exit 2 with the two sizes, with and without --run", async () => {
    const bodies = await refusedBothWays(
      builderOf({
        budgetBytes: 1500,
        sections: () => [req("task", part("t".repeat(2000)))],
      }),
      2,
    );
    for (const body of bodies) {
      expect(codes(body.errors)).toEqual(["PACK_REQUIRED_OVER_BUDGET"]);
      expect(body.errors[0]?.message).not.toContain(ROLE);
      expect(Object.keys(body.data).sort()).toEqual([
        "budget_bytes",
        "required_bytes",
      ]);
      expect(body.data.budget_bytes).toBe(1500);
      expect(body.data.required_bytes).toBeGreaterThan(3000);
    }
  });
});

describe("criterion 6: PACK_UNDEFINED", () => {
  it.each([
    [ROLE, "setup", ["status"]],
    ["nobody", "status", []],
  ])("%s for %s lists %j", async (role, workflow, workflows) => {
    const r = await jsonWith(
      [subjectBuilder],
      makeBook(),
      context(role, workflow),
    );
    expect(r.code).toBe(2);
    expect(codes(r.body.errors)).toEqual(["PACK_UNDEFINED"]);
    expect(r.body.errors[0]?.message).not.toContain(role);
    expect(r.body.data).toEqual({ role, workflow, workflows });
  });

  it("the shipped registry has no builder yet", async () => {
    const r = await runJson(makeBook(), ...context("portfolio-analyst"));
    expect(r.code).toBe(2);
    expect(codes(r.body.errors)).toEqual(["PACK_UNDEFINED"]);
    expect(r.body.data.workflows).toEqual([]);
  });
});

describe("criterion 7: --run is a write, without it a read", () => {
  it("readonly: PROFILE_DENIED with --run, the pack without it", async () => {
    const root = await openRun();
    const was = snapshot(root);
    const argv = [...context(), "--profile", "readonly"];
    const w = await jsonWith([subjectBuilder], root, [...argv, "--run", RUN]);
    expect(w.code).toBe(2);
    expect(codes(w.body.errors)).toEqual(["PROFILE_DENIED"]);
    expect((await jsonWith([subjectBuilder], root, argv)).code).toBe(0);
    expect(snapshot(root)).toEqual(was);
  });

  it("a pending edit refuses the write and only warns on the read", async () => {
    const root = await openRun();
    testWrite(root, { "strategy.md": "# strategy\n" });
    writeFileSync(path.join(root, "strategy.md"), "# edited\n");
    const manifest = path.join(root, "runs", RUN, "manifest.yaml");
    const bytes = readFileSync(manifest);
    const was = snapshot(root);
    const w = await jsonWith([subjectBuilder], root, [
      ...context(),
      "--run",
      RUN,
    ]);
    expect(w.code).toBe(2);
    expect(codes(w.body.errors)).toEqual(["OWNER_EDIT"]);
    expect(codes(w.body.warnings)).toEqual(["OUT_OF_BAND_PENDING"]);
    expect(readFileSync(manifest)).toEqual(bytes);
    const r = await jsonWith([subjectBuilder], root, context());
    expect(r.code).toBe(0);
    expect(r.body.data.pack).toContain("\n## Omitted\n");
    expect(r.body.warnings.map((x) => x.message)).toEqual([
      "OWNER_EDIT: strategy.md was edited outside the core",
    ]);
    expect(snapshot(root)).toEqual(was);
  });
});

describe("criterion 9: --workflow is required", () => {
  it("exactly 1 FLAG_MISSING, before the book is opened, with or without --run", async () => {
    for (const root of [makeBook(), tempDir()]) {
      for (const extra of [[], ["--run", RUN]]) {
        const r = await runJson(root, "context", "portfolio-analyst", ...extra);
        expect(r.code).toBe(2);
        expect(r.body.errors.map((e) => [e.code, e.field])).toEqual([
          ["FLAG_MISSING", "workflow"],
        ]);
        expect(r.body.data).toEqual({});
      }
    }
  });
});

describe("criterion 20: a builder that breaks the engine's rules", () => {
  const FAULT = {
    code: "INTERNAL_ERROR",
    message: "the core built a context pack that breaks its own rules",
  };

  it.each([
    [
      "an Omitted text over 1024 bytes",
      builderOf({
        budgetBytes: 2048,
        sections: () =>
          Array.from({ length: 15 }, (_, i) =>
            opt(`section-${String(i)}`, [part("x".repeat(3000))]),
          ),
      }),
    ],
    [
      "a repeated section id",
      builderOf({
        sections: () => [req("a", part("1")), req("a", part("2"))],
      }),
    ],
  ])("%s: exit 1, the one error, no stack", async (_, builder) => {
    for (const body of await refusedBothWays(builder, 1)) {
      expect(body.errors).toEqual([FAULT]);
      expect(body.data).toEqual({});
    }
  });
});

describe("criterion 22: --subject", () => {
  it("repeated flags in any order give one pack", async () => {
    const root = makeBook();
    const of = (...subjects: string[]) =>
      jsonWith([subjectBuilder], root, [
        ...context(),
        ...subjects.flatMap((s) => ["--subject", s]),
      ]);
    const r = await of("b", "a", "b");
    expect(r.code).toBe(0);
    expect(r.body.data.pack).toContain('\n"subject":\n  - "a"\n  - "b"\n');
    expect((await of("a", "b")).body.data).toEqual(r.body.data);
    expect((await of()).body.data.pack).toContain('\n"subject":\n  []\n');
  });

  it("a lone surrogate in any of them: 1 FLAG_VALUE_INVALID, also where there is no book", async () => {
    const root = await openRun();
    const was = snapshot(root);
    for (const dir of [root, tempDir()]) {
      for (const extra of [[], ["--run", RUN]]) {
        const r = await jsonWith([subjectBuilder], dir, [
          ...context(),
          ...["--subject", "s\uD800", "--subject", "ok"],
          ...extra,
        ]);
        expect(r.code).toBe(2);
        expect(r.body.errors).toEqual([
          {
            code: "FLAG_VALUE_INVALID",
            message: "--subject must be well-formed Unicode text",
            field: "subject",
          },
        ]);
        expect(r.body.data).toEqual({});
      }
    }
    expect(snapshot(root)).toEqual(was);
  });

  it("an empty value among good ones is refused", async () => {
    const r = await jsonWith([subjectBuilder], makeBook(), [
      ...context(),
      "--subject=",
      "--subject=ok",
    ]);
    expect(r.body.errors.map((e) => [e.code, e.field])).toEqual([
      ["FLAG_VALUE_INVALID", "subject"],
    ]);
  });
});
