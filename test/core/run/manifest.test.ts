// CAP-024 T2: the run manifest module (ADR-0030 decisions 4 to 6). The next run
// number, the run id form, the one reader's table and the schema's `prices`
// invariant, at the core. Files are placed directly: the reader is not a writer,
// so no step 2a runs here (the CLI rows with ledgered files are in
// test/cli/run-faults.test.ts).
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { VERSION_FILE_MAX_BYTES } from "../../../src/core/book/read.js";
import { PARSE_WORK_MAX, parseWork } from "../../../src/core/model/yaml.js";
import {
  listRuns,
  manifestText,
  nextRunNumber,
  readManifest,
  runIds,
  type Manifest,
} from "../../../src/core/run/manifest.js";
import { makeBook, tempDir } from "../../helpers/book.js";
import { mostEntriesWithin } from "../../helpers/policy.js";
import { start } from "../../helpers/run-book.js";

const HINT =
  "restore the file from git; positions/*, policy/* and state.yaml cannot be adopted";
const FILE = "runs/0001-status/manifest.yaml";
const ID = `sha256:${"a".repeat(64)}`;

const base: Manifest = {
  run: "0001-status",
  workflow: "status",
  status: "open",
  started_at: "2026-11-28T12:00:00.000Z",
  finished_at: null,
  outcome_reasons: [],
  reason: null,
  as_of: "2026-11-27",
  profile: "interactive",
  dispatch_mode: "role-load",
  dispatch_forced: false,
  harness: null,
  model: null,
  core_version: "0.0.0",
  kit_version: null,
  policy: ID,
  positions: ID,
  prices: ID,
  roles: [],
  artifacts: [],
  proposals: [],
  verdicts: [],
};

function placed(text: string | Uint8Array): string {
  const root = tempDir();
  mkdirSync(path.join(root, "runs/0001-status"), { recursive: true });
  writeFileSync(path.join(root, FILE), text);
  return root;
}

const fault = (message: string) => ({
  ok: false,
  errors: [{ code: "FILE_MODIFIED", message, file: FILE, hint: HINT }],
});

describe("the next run number (decision 4)", () => {
  it("0001-status and 0007-x give 0008; none gives 0001; wider numbers count", () => {
    expect(nextRunNumber(["0001-status", "0007-x"])).toBe("0008");
    expect(nextRunNumber([])).toBe("0001");
    expect(nextRunNumber(["x", "12-status", "00009-a"])).toBe("0010");
    expect(nextRunNumber(["99999-setup"])).toBe("100000");
  });

  it("listRuns: a missing runs/ and a runs/ that is a file hold no runs", () => {
    const missing = tempDir();
    expect(listRuns(missing)).toEqual({ ok: true, names: [] });
    const file = tempDir();
    writeFileSync(path.join(file, "runs"), "x\n");
    expect(listRuns(file)).toEqual({ ok: true, names: [] });
    const dirs = tempDir();
    mkdirSync(path.join(dirs, "runs/0001-status"), { recursive: true });
    mkdirSync(path.join(dirs, "runs/0007-x"));
    const listed = listRuns(dirs);
    expect(listed).toEqual({ ok: true, names: ["0001-status", "0007-x"] });
    expect(nextRunNumber(listed.ok ? listed.names : [])).toBe("0008");
  });

  it("runIds keeps the id form, ascending by number", () => {
    expect(
      runIds(["10000-setup", "0002-update", "0007-x", "0001-status", "a"]),
    ).toEqual(["0001-status", "0002-update", "10000-setup"]);
  });
});

describe("the run id form (decision 5)", () => {
  it.each(["../x", "0001-other", "1-status", "0001-status/..", ""])(
    "%j: RUN_NOT_FOUND, field id, data.run the id",
    (id) => {
      expect(readManifest(tempDir(), id)).toEqual({
        ok: false,
        errors: [
          {
            code: "RUN_NOT_FOUND",
            message: "the book has no run with this id",
            field: "id",
            hint: "list the runs with capdesk run status",
          },
        ],
        data: { run: id },
      });
    },
  );

  it("a well-formed id with no manifest, or an empty run folder: RUN_NOT_FOUND", () => {
    const root = tempDir();
    expect(readManifest(root, "0001-status").ok).toBe(false);
    mkdirSync(path.join(root, "runs/0001-status"), { recursive: true });
    expect(readManifest(root, "0001-status")).toMatchObject({
      data: { run: "0001-status" },
    });
  });
});

describe("the reader table (decision 6)", () => {
  it("a written manifest reads back unchanged", async () => {
    const root = makeBook();
    await start(root);
    const read = readManifest(root, "0001-status");
    expect(read.ok).toBe(true);
    if (read.ok) {
      expect(manifestText(read.manifest)).toBe(
        readFileSync(path.join(root, FILE), "utf8"),
      );
    }
  });

  it.each([
    [
      `the run manifest is larger than ${VERSION_FILE_MAX_BYTES} bytes`,
      new Uint8Array(VERSION_FILE_MAX_BYTES + 1).fill(0x20),
    ],
    [
      "the run manifest is not valid UTF-8",
      Uint8Array.from([0x5b, 0xff, 0x5d, 0x0a]),
    ],
    ["the run manifest is not valid YAML", "run: [\n"],
    [
      "the run manifest is not valid YAML",
      manifestText(base).replace(
        '"harness": null',
        '"harness": &h "x"\n"model2": *h',
      ),
    ],
    [
      "the run manifest does not fit the manifest schema",
      `${manifestText(base)}"extra": 1\n`,
    ],
    [
      "the run manifest does not fit the manifest schema",
      manifestText({ ...base, run: "0002-status" }),
    ],
    [
      "the run manifest does not fit the manifest schema",
      manifestText({ ...base, positions: null }),
    ],
    [
      "the run manifest does not fit the manifest schema",
      manifestText({ ...base, prices: null }),
    ],
  ] as const)("%s", (message, text) => {
    expect(readManifest(placed(text), "0001-status")).toEqual(fault(message));
  });

  it("a directory at the manifest path: not a regular file", () => {
    const root = tempDir();
    mkdirSync(path.join(root, FILE), { recursive: true });
    expect(readManifest(root, "0001-status")).toEqual(
      fault("the run manifest is not a regular file"),
    );
  });

  it("at most 16777216 bytes over PARSE_WORK_MAX: the P4 message", () => {
    const make = (n: number) => `[${"[],".repeat(n)}]\n`;
    const count = (t: string) => parseWork(t, Number.MAX_SAFE_INTEGER);
    const text = make(mostEntriesWithin(make, count, PARSE_WORK_MAX) + 1);
    expect(count(text)).toBeGreaterThan(PARSE_WORK_MAX);
    expect(readManifest(placed(text), "0001-status")).toEqual(
      fault("the run manifest needs more parse work than the limit allows"),
    );
  }, 60_000);

  it("the schema accepts null heads with null prices", () => {
    const m = { ...base, policy: null, positions: null, prices: null };
    expect(readManifest(placed(manifestText(m)), "0001-status")).toEqual({
      ok: true,
      manifest: m,
    });
  });
});
