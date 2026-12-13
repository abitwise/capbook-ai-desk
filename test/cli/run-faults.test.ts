// CAP-024 T5: the run commands' refusals on ledgered faults, through run().
// Criteria 4 (RUN_NOT_FOUND), 14 (the selection read fault), 15 (group order), 18
// (the reader table rows written with their ledger entry, so step 2a finds
// nothing pending) and the ADR-0030 decision 4 `runs`-is-a-file case. Every
// refusal carries the NFR-10 compare. The seam rows are in run-seams.test.ts.
import { readFileSync, rmdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { VERSION_FILE_MAX_BYTES } from "../../src/core/book/read.js";
import { PARSE_WORK_MAX, parseWork } from "../../src/core/model/yaml.js";
import { makeBook } from "../helpers/book.js";
import { AS_OF, before } from "../helpers/compute-book.js";
import { testWrite } from "../helpers/doctor.js";
import { mostEntriesWithin } from "../helpers/policy.js";
import {
  AFTER,
  crit12Book,
  manifestOf,
  refused,
  runJson,
  start,
} from "../helpers/run-book.js";

const HINT =
  "restore the file from git; positions/*, policy/* and state.yaml cannot be adopted";
const MANIFEST = "runs/0001-status/manifest.yaml";
const codes = (ps: { code: string }[]) => ps.map((p) => p.code);

const NOT_FOUND = {
  code: "RUN_NOT_FOUND",
  message: "the book has no run with this id",
  field: "id",
  hint: "list the runs with capdesk run status",
};

describe("criterion 4: an unknown run id", () => {
  it("0002-status on a book holding 0001-status: run finish and run status give exactly RUN_NOT_FOUND", async () => {
    const root = makeBook();
    await start(root);
    for (const cmd of ["finish", "status"]) {
      const body = await refused(root, "run", cmd, "0002-status");
      expect(body.errors).toEqual([NOT_FOUND]);
      expect(body.data).toEqual({ run: "0002-status" });
    }
  });

  it.each(["../x", "0001-other", "1-status"])(
    "malformed %s: run finish gives the same single RUN_NOT_FOUND",
    async (id) => {
      const root = makeBook();
      await start(root);
      const body = await refused(root, "run", "finish", id);
      expect(body.errors).toEqual([NOT_FOUND]);
      expect(body.data).toEqual({ run: id });
    },
  );
});

describe("criterion 14: a fault in the selection read refuses run start", () => {
  it("a ledgered prices file on or before d that is not YAML: compute's single error, nothing written", async () => {
    const root = crit12Book();
    testWrite(root, { [`prices/${before(3)}.yaml`]: "closes: [\n" });
    const c = await runJson(root, "compute", "--as-of", AS_OF);
    const want = {
      code: "FILE_MODIFIED",
      message: "the prices file is not valid YAML",
      file: `prices/${before(3)}.yaml`,
      hint: HINT,
    };
    expect(c.body.errors).toEqual([want]);
    const body = await refused(
      root,
      "run",
      "start",
      "--workflow",
      "status",
      "--dispatch",
      "role-load",
      "--as-of",
      AS_OF,
    );
    expect(body.errors).toEqual([want]);
  });

  it("the damaged file dated after d: run start exits 0 and prices equals compute's", async () => {
    const root = crit12Book();
    testWrite(root, { [`prices/${AFTER}.yaml`]: "closes: [\n" });
    const c = await runJson(root, "compute", "--as-of", AS_OF);
    expect(c.code).toBe(0);
    expect((await start(root)).code).toBe(0);
    expect(manifestOf(root, "0001-status").prices).toBe(
      (c.body.data.inputs as { prices: string }).prices,
    );
  });

  it("instruments.yaml damaged: run start exits 0 with the id recorded before, compute exits 2", async () => {
    const root = crit12Book();
    await start(root);
    await runJson(root, "run", "finish", "0001-status");
    const was = manifestOf(root, "0001-status").prices;
    testWrite(root, { "instruments.yaml": "[\n" });
    expect((await runJson(root, "compute", "--as-of", AS_OF)).code).toBe(2);
    expect((await start(root)).code).toBe(0);
    expect(manifestOf(root, "0002-status").prices).toBe(was);
  });

  it("the prices file damaged by hand: OUT_OF_BAND_PENDING naming it, no selection-read error", async () => {
    const root = crit12Book();
    writeFileSync(path.join(root, `prices/${before(3)}.yaml`), "closes: [\n");
    const body = await refused(
      root,
      "run",
      "start",
      "--workflow",
      "status",
      "--dispatch",
      "role-load",
      "--as-of",
      AS_OF,
    );
    expect(codes(body.warnings)).toEqual(["OUT_OF_BAND_PENDING"]);
    expect(body.errors.map((e) => e.file)).toEqual([
      `prices/${before(3)}.yaml`,
    ]);
    expect(body.errors[0]?.message).not.toBe(
      "the prices file is not valid YAML",
    );
  });
});

describe("criterion 15: DISPATCH_REQUIRED comes before the selection read", () => {
  it("config auto, no --dispatch, a damaged prices file: exactly DISPATCH_REQUIRED", async () => {
    const root = crit12Book();
    testWrite(root, { [`prices/${before(3)}.yaml`]: "closes: [\n" });
    const body = await refused(
      root,
      "run",
      "start",
      "--workflow",
      "status",
      "--as-of",
      AS_OF,
    );
    expect(codes(body.errors)).toEqual(["DISPATCH_REQUIRED"]);
  });
});

/** The parse-work fixture: at most 16777216 bytes, parse work over PARSE_WORK_MAX. */
function overWork(): string {
  const make = (n: number) => `[${"[],".repeat(n)}]\n`;
  const count = (t: string) => parseWork(t, Number.MAX_SAFE_INTEGER);
  const text = make(mostEntriesWithin(make, count, PARSE_WORK_MAX) + 1);
  expect(count(text)).toBeGreaterThan(PARSE_WORK_MAX);
  expect(Buffer.byteLength(text)).toBeLessThanOrEqual(VERSION_FILE_MAX_BYTES);
  return text;
}

describe("criterion 18: the reader table, rows written with their ledger entry", () => {
  const real = (root: string) =>
    readFileSync(path.join(root, MANIFEST), "utf8");
  const rows: [string, (root: string) => string | Uint8Array][] = [
    [
      `the run manifest is larger than ${VERSION_FILE_MAX_BYTES} bytes`,
      () => new Uint8Array(VERSION_FILE_MAX_BYTES + 1).fill(0x20),
    ],
    [
      "the run manifest is not valid UTF-8",
      () => Uint8Array.from([0x5b, 0xff, 0x5d, 0x0a]),
    ],
    ["the run manifest is not valid YAML", () => "run: [\n"],
    [
      "the run manifest is not valid YAML",
      (root) =>
        real(root).replace(
          '"workflow": "status"',
          '"workflow": &w "status"\n"x": *w',
        ),
    ],
    [
      "the run manifest does not fit the manifest schema",
      (root) => `${real(root)}"extra": 1\n`,
    ],
    [
      "the run manifest does not fit the manifest schema",
      (root) =>
        real(root).replace('"run": "0001-status"', '"run": "0002-status"'),
    ],
    ["the run manifest needs more parse work than the limit allows", overWork],
  ];

  it.each(rows)(
    "%s: run finish and run status give exactly that FILE_MODIFIED, the book unchanged",
    async (message, make) => {
      const root = makeBook();
      await start(root);
      testWrite(root, { [MANIFEST]: make(root) });
      for (const cmd of ["finish", "status"]) {
        const body = await refused(root, "run", cmd, "0001-status");
        expect(body.errors).toEqual([
          { code: "FILE_MODIFIED", message, file: MANIFEST, hint: HINT },
        ]);
      }
    },
    120_000,
  );
});

describe("ADR-0030 decision 4: runs is a ledgered regular file", () => {
  it("run start gives exactly 1 PATH_REFUSED and the book is unchanged", async () => {
    const root = makeBook();
    rmdirSync(path.join(root, "runs")); // init's empty folder, not ledgered
    testWrite(root, { runs: "not a folder\n" });
    const body = await refused(
      root,
      "run",
      "start",
      "--workflow",
      "status",
      "--dispatch",
      "role-load",
    );
    expect(body.errors).toEqual([
      expect.objectContaining({
        code: "PATH_REFUSED",
        message: "path refused: a parent on the path is not a directory",
        file: "runs/0001-status/manifest.yaml",
      }),
    ]);
  });
});
