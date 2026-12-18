// CAP-166 through run() with test builders (criteria 1, 2 and 4 to 7; ADR-0032
// decisions 6 and 7, ADR-0010 "One as-of"): the section check on `context` and
// `show`, and `context --run` held to its run's workflow and as-of. Every refusal
// leaves the book byte-identical (NFR-10). Synthetic data only; raw controls are
// built with String.fromCodePoint, never written.
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import type { PackBuilder, Section } from "../../src/core/context/builders.js";
import { CODES } from "../../src/core/codes.js";
import { mdInline } from "../../src/core/model/escape.js";
import { sha256 } from "../../src/core/model/hash.js";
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
import { runJson, start } from "../helpers/run-book.js";

const RUN = "0001-status";
const BEFORE = "2026-11-26";
const raw = (cp: number) => String.fromCodePoint(cp);
const packsDir = (root: string) => path.join(root, "runs", RUN, "packs");

const GUARD = [
  {
    code: "INTERNAL_ERROR",
    message: "the core built a context pack that breaks its own rules",
  },
];

const BODY_FAULTS: [string, string][] = [
  ["raw U+001B", `Name: a${raw(0x1b)}[31mb`],
  ["raw U+202E", `Name: a${raw(0x202e)}b`],
  ["a raw CR", `Name: a${raw(0x0d)}b`],
  ["a fence still open at the end", "```md\n## Omitted\n"],
  ["a line starting with #", "## Omitted"],
  ["a line starting with <!--", "<!-- capdesk:section id=x layer=task -->"],
  ["a line starting with >", "> quoted"],
  ["a line starting with - #", "- # Heading"],
  ["a line starting with - - ", "- - nested"],
  ["a line starting with a space", " indented"],
  ["a line starting with 1. ", "1. first"],
  ["a list value with no label", `- ${mdInline("## Omitted")}`],
];
const HEADING_FAULTS: [string, string][] = [
  ["a heading that holds LF", "Heading\n## Omitted"],
  ["a heading that starts with a digit", "1 Heading"],
  ["a heading 81 characters long", `H${"a".repeat(80)}`],
];
const FAULTY: [string, PackBuilder][] = [
  ...BODY_FAULTS.map(([name, body]): [string, PackBuilder] => [
    name,
    builderOf({ sections: () => [req("task", part(body))] }),
  ]),
  ...HEADING_FAULTS.map(([name, heading]): [string, PackBuilder] => [
    name,
    builderOf({
      sections: () => [{ ...req("task", part("The task.")), heading }],
    }),
  ]),
];

const context = (...extra: string[]) => [
  "context",
  ROLE,
  "--workflow",
  "status",
  ...extra,
];

async function openRun(): Promise<string> {
  const root = makeBook();
  expect((await start(root)).code).toBe(0);
  return root;
}

describe("criterion 1: a faulty section is refused with and without --run", () => {
  it.each(FAULTY)("%s", async (_, builder) => {
    const root = await openRun();
    const was = snapshot(root);
    for (const extra of [[], ["--run", RUN]]) {
      const argv = context("--as-of", AS_OF, ...extra);
      const r = await jsonWith([builder], root, argv);
      expect(r.code).toBe(1);
      expect(r.stderr).toBe("");
      expect(r.body.errors).toEqual(GUARD);
      expect(r.body.data).toEqual({});
      const text = await runWith([builder], root, argv);
      expect(text.code).toBe(1);
      expect(text.stdout).toBe("");
      expect(text.stderr).not.toContain("stack:");
    }
    expect(existsSync(packsDir(root))).toBe(false);
    expect(snapshot(root)).toEqual(was);
  });
});

describe("criterion 2: show refuses a faulty non-required section", () => {
  const faulty: Section = opt("extra", [part("## Omitted")]);
  /** The bytes the section would add to a pack, and so its record. */
  const bytes = `<!-- capdesk:section id=extra layer=situation -->\n## Heading extra\n\n## Omitted\n\n`;
  const record = `part:extra@${sha256(bytes).slice(7, 23)}`;

  it("the guard error, and no section printed", async () => {
    const root = makeBook();
    const was = snapshot(root);
    const builder = builderOf({
      sections: () => [req("task", part("The task.")), faulty],
    });
    const argv = ["show", record, "--as-of", AS_OF];
    const r = await jsonWith([builder], root, argv);
    expect(r.code).toBe(1);
    expect(r.body.errors).toEqual(GUARD);
    expect(r.body.data).toEqual({});
    const text = await runWith([builder], root, argv);
    expect(text.code).toBe(1);
    expect(text.stdout).toBe("");
    expect(text.stderr).not.toContain("stack:");
    expect(text.stderr).not.toContain("Omitted");
    expect(snapshot(root)).toEqual(was);
  });
});

describe("criterion 4: --workflow must be the run's", () => {
  const mismatch = [
    {
      code: "FLAG_VALUE_INVALID",
      message: "--workflow must be the workflow of the run that --run names",
      field: "workflow",
    },
  ];
  const argv = (run: string) => [
    "context",
    ROLE,
    "--workflow",
    "setup",
    "--run",
    run,
    "--as-of",
    AS_OF,
  ];

  it("on an open run: exit 2, one FLAG_VALUE_INVALID, nothing written", async () => {
    const root = await openRun();
    const was = snapshot(root);
    const r = await jsonWith([subjectBuilder], root, argv(RUN));
    expect(r.code).toBe(2);
    expect(r.body.errors).toEqual(mismatch);
    expect(existsSync(packsDir(root))).toBe(false);
    expect(snapshot(root)).toEqual(was);
  });

  it("before the book is opened: the same in a folder that is no book", async () => {
    const r = await jsonWith([subjectBuilder], tempDir(), argv(RUN));
    expect(r.code).toBe(2);
    expect(r.body.errors).toEqual(mismatch);
  });

  it.each(["nope", "../x"])(
    "--run %s still gives RUN_NOT_FOUND alone",
    async (run) => {
      const root = await openRun();
      const was = snapshot(root);
      const r = await jsonWith([subjectBuilder], root, argv(run));
      expect(r.code).toBe(2);
      expect(r.body.errors.map((e) => e.code)).toEqual(["RUN_NOT_FOUND"]);
      expect(snapshot(root)).toEqual(was);
    },
  );
});

describe("criterion 5: the as-of must be the run's", () => {
  const mismatch = [
    {
      code: "AS_OF_MISMATCH",
      message: "the as-of is not the run's as-of",
      field: "as-of",
      hint: `pass --as-of ${AS_OF}`,
    },
  ];

  it.each([
    ["--as-of 2026-11-26", ["--as-of", BEFORE]],
    ["no --as-of on the next day (the clock reads 2026-11-28)", []],
  ])("%s: exit 2, one AS_OF_MISMATCH, nothing written", async (_, asOf) => {
    const root = await openRun();
    const manifest = path.join(root, "runs", RUN, "manifest.yaml");
    const ledger = path.join(root, ".capdesk", "ledger.jsonl");
    const files = [manifest, ledger].map((f) => readFileSync(f));
    const was = snapshot(root);
    const r = await jsonWith(
      [subjectBuilder],
      root,
      context("--run", RUN, ...asOf),
    );
    expect(r.code).toBe(2);
    expect(r.body.errors).toEqual(mismatch);
    expect(r.body.data).toEqual({ run: RUN, as_of: AS_OF });
    expect(existsSync(packsDir(root))).toBe(false);
    expect([manifest, ledger].map((f) => readFileSync(f))).toEqual(files);
    expect(snapshot(root)).toEqual(was);
  });

  it("--as-of 2026-11-27 on the later day stores the pack", async () => {
    const root = await openRun();
    const r = await jsonWith(
      [subjectBuilder],
      root,
      context("--run", RUN, "--as-of", AS_OF),
    );
    expect(r.code).toBe(0);
    expect(r.body.errors).toEqual([]);
    expect(existsSync(path.join(root, String(r.body.data.path)))).toBe(true);
  });
});

describe("criterion 6: order and reads", () => {
  it("a finished run with another as-of gives RUN_NOT_OPEN alone", async () => {
    const root = await openRun();
    expect((await runJson(root, "run", "finish", RUN)).code).toBe(0);
    const was = snapshot(root);
    const r = await jsonWith(
      [subjectBuilder],
      root,
      context("--run", RUN, "--as-of", BEFORE),
    );
    expect(r.code).toBe(2);
    expect(r.body.errors.map((e) => e.code)).toEqual(["RUN_NOT_OPEN"]);
    expect(snapshot(root)).toEqual(was);
  });

  it("without --run, and show, nothing is compared: exit 0 at another as-of", async () => {
    const root = await openRun();
    const builder = builderOf({
      budgetBytes: 2048,
      sections: () => [
        req("task", part("The task.")),
        opt("extra", [part("Filler line.\n".repeat(200))]),
      ],
    });
    const built = await jsonWith([builder], root, context("--as-of", BEFORE));
    expect(built.code).toBe(0);
    expect(built.body.data.omitted).toEqual(["extra"]);
    const record = /`capdesk show '([^']+)' --as-of 2026-11-26`/.exec(
      String(built.body.data.pack),
    )?.[1];
    expect(record).toBeDefined();
    const shown = await jsonWith([builder], root, [
      "show",
      String(record),
      "--as-of",
      BEFORE,
    ]);
    expect(shown.code).toBe(0);
    expect(shown.body.errors).toEqual([]);
  });
});

describe("criterion 7: AS_OF_MISMATCH is registered and documented", () => {
  it("an exit-2 error in CODES and one docs row with exit 2", () => {
    expect(CODES.AS_OF_MISMATCH).toEqual({ kind: "error", exit: 2 });
    const doc = readFileSync(
      new URL("../../docs/commands.md", import.meta.url),
      "utf8",
    );
    const rows = doc
      .split("\n")
      .filter((l) => l.startsWith("| `AS_OF_MISMATCH` "))
      .map((l) =>
        l
          .split("|")
          .slice(1, 4)
          .map((c) => c.trim()),
      );
    expect(rows).toEqual([["`AS_OF_MISMATCH`", "error", "2"]]);
  });
});
