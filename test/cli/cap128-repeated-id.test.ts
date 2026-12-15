// CAP-128 T3: a hand-edited instruments.yaml that repeats an instrument id, through
// run() with DEFAULT_COMMANDS (ADR-0006 cap-128-arch, R1; Architect decision
// 2abdd2f9). Criteria 1 (the answer does not depend on entry order), 2 (`compute`),
// 3 (every other master reader) and 5 (the applies stay refused by the step 2a scan,
// pinned at the base). Every run compares the book before and after: file list and
// bytes, HEAD, the commit count and the ledger (NFR-10). Synthetic ids only.
import { readdirSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { run, type Io } from "../../src/cli/main.js";
import { HOST, NOW, tempDir } from "../helpers/book.js";
import {
  AS_OF,
  close,
  computeBook,
  inst,
  policyOf,
  pos as holding,
} from "../helpers/compute-book.js";
import {
  csv,
  headId,
  pos as row,
  state,
  type Envelope,
} from "../helpers/import-book.js";

const HINT =
  "restore the file from git; positions/*, policy/* and state.yaml cannot be adopted";

/** The error (CAP-128 Scope): fixed text, no field, line or data. */
const THE_ERROR = {
  code: "FILE_MODIFIED",
  message: "the instrument master holds an instrument id more than once",
  file: "instruments.yaml",
  hint: HINT,
};

/** The read-side scan warning for the hand edit, and nothing more. */
const SCAN_WARNING = {
  code: "OUT_OF_BAND_PENDING",
  message: "FILE_MODIFIED: the file differs from its ledger entry",
  file: "instruments.yaml",
  hint: "restore it from git; ledger adopt cannot record a change to this file",
};

/** The second FX-A entry of M6: its own currency, isin and symbol. */
const TWIN_USD = {
  ...inst("FX-A", "s2", "USD"),
  isin: "ZZ0T128A2",
  symbol: "FXAU",
};

const MASTERS = {
  M1: [inst("FX-A", "s1"), inst("FX-B", "s2"), inst("FX-A", "s2")],
  M2: [inst("FX-A", "s2"), inst("FX-B", "s2"), inst("FX-A", "s1")],
  M3: [inst("FX-A", "s1"), inst("FX-B", "s2"), inst("FX-A")],
  M4: [inst("FX-A"), inst("FX-B", "s2"), inst("FX-A", "s1")],
  M5: [inst("FX-A", "s1"), inst("FX-B", "s2"), inst("FX-A", "s9")],
  M6: [inst("FX-A", "s1"), inst("FX-B", "s2"), TWIN_USD],
};
type Master = keyof typeof MASTERS;

const POLICY = policyOf([
  ["s1", 0.5],
  ["s2", 0.5],
]);

/** The ledgered book, then instruments.yaml hand-edited to `m`. */
function freshBook(m: Master): string {
  const root = computeBook({
    instruments: [inst("FX-A", "s1"), inst("FX-B", "s2")],
    positions: [holding("FX-A", "1"), holding("FX-B", "1")],
    policy: POLICY,
    prices: {
      [AS_OF]: {
        closes: [close("FX-A", "60.00"), close("FX-B", "40.00")],
        fx: [],
      },
    },
  });
  writeFileSync(
    path.join(root, "instruments.yaml"),
    `${JSON.stringify(MASTERS[m])}\n`,
  );
  return root;
}

// A refused run leaves the book as it was (asserted on every run), so within one
// test the runs share one book per master; tempDir removes it after the test.
const cache = new Map<Master, string>();
afterEach(() => cache.clear());
function book(m: Master): string {
  let root = cache.get(m);
  if (root === undefined) {
    root = freshBook(m);
    cache.set(m, root);
  }
  return root;
}

/** One working directory per run, the same names in every one (byte compares). */
function workDir(files: Record<string, string>): Io {
  const cwd = tempDir();
  for (const [name, text] of Object.entries(files)) {
    writeFileSync(path.join(cwd, name), text);
  }
  return { now: new Date(NOW), env: {}, cwd, host: HOST, pid: process.pid };
}

/** run() over `root`, the book compared before and after. */
async function unchanged(
  root: string,
  argv: string[],
  files: Record<string, string> = {},
  json = true,
) {
  const before = state(root);
  const end = argv.includes("--") ? argv.indexOf("--") : argv.length;
  const args = json
    ? [...argv.slice(0, end), "--json", ...argv.slice(end)]
    : argv;
  const r = await run([...args, "--book", root], workDir(files));
  expect(state(root)).toEqual(before);
  return {
    code: r.code,
    stdout: r.stdout,
    stderr: r.stderr,
    body: json ? (JSON.parse(r.stdout) as Envelope) : undefined,
  };
}

/** The read refusal (CAP-128 acceptance criteria). */
function expectReadRefusal(
  r: { code: number; body?: Envelope },
  data: Record<string, unknown> = {},
) {
  expect(r.code).toBe(2);
  expect(r.body?.errors).toEqual([THE_ERROR]);
  expect(r.body?.warnings).toEqual([SCAN_WARNING]);
  expect(r.body?.data).toEqual(data);
}

/** No output names a currency, sleeve or mapping for FX-A. */
function expectNoPick(stdout: string) {
  expect(stdout).not.toMatch(/FX-A|"s[129]"|EUR|USD|AMBIGUOUS_ID|unmapped/);
}

const COMPUTE = ["compute", "--as-of", AS_OF];
const POLICY_FILE = { "p.yaml": `${JSON.stringify(POLICY)}\n` };
const DRAFT_C = { "d.yaml": `${JSON.stringify([inst("FX-C", "s1")])}\n` };
const DRAFT_A = { "d.yaml": `${JSON.stringify([inst("FX-A", "s1")])}\n` };
const one = (ids: { instrument?: string; isin?: string; symbol?: string }) => ({
  "import.csv": csv(row("A", ids, "1", "1.00", "EUR")),
});
const IMPORT = ["positions", "import", "import.csv", "--account", "A"];
const IMPORT_DRY = [...IMPORT, "--as-of", AS_OF, "--dry-run"];

describe("criterion 5: the applies stay refused by the scan; nothing is written (pinned at the base)", () => {
  const SCAN_ERROR = {
    code: "FILE_MODIFIED",
    message: "the file differs from its ledger entry",
    file: "instruments.yaml",
    hint: "restore it from git; ledger adopt cannot record a change to this file",
  };

  /** The writer's OUT_OF_BAND_PENDING: the only warning, and so the last. */
  const WRITER_WARNING = {
    code: "OUT_OF_BAND_PENDING",
    message: "nothing was written: changes made outside capdesk are pending",
    hint: "run capdesk doctor and follow the hint of each listed path: record an allowed edit with capdesk ledger adopt <path>, restore a changed or deleted file from git, or move a new file out of the book; then run the command again",
  };

  it.each<[string, string[], Record<string, string>]>([
    [
      "policy set <file> --approval",
      ["policy", "set", "p.yaml", "--approval", "approved"],
      POLICY_FILE,
    ],
    [
      "instruments set <draft> --approval",
      ["instruments", "set", "d.yaml", "--approval", "approved"],
      DRAFT_C,
    ],
    [
      "positions import <file> --account A",
      [...IMPORT, "--as-of", AS_OF, "--approval", "approved"],
      one({ instrument: "FX-A" }),
    ],
    [
      "prices set FX-A 1.00",
      ["prices", "set", "FX-A", "1.00", "--date", AS_OF, "--currency", "EUR"],
      {},
    ],
  ])("%s over M1: one scan FILE_MODIFIED, exit 2", async (_, argv, files) => {
    const root = book("M1");
    const extra =
      argv[0] === "positions" ? ["--expect-head", String(headId(root))] : [];
    const r = await unchanged(root, [...argv, ...extra], files);
    expect(r.code).toBe(2);
    expect(r.body?.errors).toEqual([SCAN_ERROR]);
    expect(r.body?.warnings).toEqual([WRITER_WARNING]);
    expect(r.body?.data).toEqual({});
  });
});

describe("criterion 1: the order of the entries does not change the answer", () => {
  it.each<[Master, Master]>([
    ["M1", "M2"],
    ["M3", "M4"],
  ])(
    "%s against %s: equal bytes, exit 2, JSON and text",
    async (a, b) => {
      const ja = await unchanged(book(a), COMPUTE);
      const jb = await unchanged(book(b), COMPUTE);
      expect([ja.code, jb.code]).toEqual([2, 2]);
      expect(ja.stdout).toBe(jb.stdout);
      const ta = await unchanged(book(a), COMPUTE, {}, false);
      const tb = await unchanged(book(b), COMPUTE, {}, false);
      expect([ta.code, tb.code]).toEqual([2, 2]);
      expect(ta.stdout).toBe(tb.stdout);
      expect(ta.stderr).toBe(tb.stderr);
    },
    10_000,
  );
});

describe("criterion 2: compute refuses the master", () => {
  it.each<Master>(["M1", "M2", "M3", "M4", "M5"])(
    "%s: the read refusal, no figure",
    async (m) => {
      const r = await unchanged(book(m), COMPUTE);
      expectReadRefusal(r);
      expect(r.stdout).not.toMatch(/weight|breach|no_sleeve|"s[129]"/);
    },
  );

  it("the refusal is at the instruments.yaml step: a later prices fault is not reached", async () => {
    const root = freshBook("M1");
    writeFileSync(path.join(root, `prices/${AS_OF}.yaml`), "closes: [\n");
    const r = await unchanged(root, COMPUTE);
    expect(r.code).toBe(2);
    expect(r.body?.errors).toEqual([THE_ERROR]);
  });

  it("the refusal is at the instruments.yaml step: an earlier positions fault comes first", async () => {
    const root = freshBook("M1");
    const id = String(headId(root));
    const file = readdirSync(path.join(root, "positions")).find((n) =>
      n.endsWith(`-${id.slice(7, 23)}.yaml`),
    );
    rmSync(path.join(root, "positions", String(file)));
    const r = await unchanged(root, COMPUTE);
    expect(r.code).toBe(2);
    expect(r.body?.errors.map((e) => e.code)).toEqual(["FILE_MISSING"]);
    expect(r.body?.data).toHaveProperty("missing");
  });
});

describe("criterion 3: every other master reader refuses the same way", () => {
  const POLICY_DATA = { errors_total: 1 };
  const cases: [string, string[], Record<string, string>, object][] = [
    [
      "(a) policy validate on the head",
      ["policy", "validate"],
      {},
      POLICY_DATA,
    ],
    [
      "(a) policy validate <file>",
      ["policy", "validate", "p.yaml"],
      POLICY_FILE,
      POLICY_DATA,
    ],
    [
      "(a) policy validate <file> --instruments <draft>",
      ["policy", "validate", "p.yaml", "--instruments", "d.yaml"],
      { ...POLICY_FILE, ...DRAFT_C },
      POLICY_DATA,
    ],
    [
      "(b) policy set <file> --dry-run",
      ["policy", "set", "p.yaml", "--dry-run"],
      POLICY_FILE,
      POLICY_DATA,
    ],
    [
      "(c) instruments set --dry-run, a draft that does not name FX-A",
      ["instruments", "set", "d.yaml", "--dry-run"],
      DRAFT_C,
      {},
    ],
    [
      "(c) instruments set --dry-run, a draft that names FX-A",
      ["instruments", "set", "d.yaml", "--dry-run"],
      DRAFT_A,
      {},
    ],
    [
      "(d) positions import --dry-run by the instrument cell",
      IMPORT_DRY,
      one({ instrument: "FX-A" }),
      {},
    ],
  ];

  it.each(cases)(
    "%s: the read refusal over M1, M2 and M6; M1 and M2 byte-equal",
    async (_, argv, files, data) => {
      const out: string[] = [];
      for (const m of ["M1", "M2", "M6"] as const) {
        const r = await unchanged(book(m), argv, files);
        expectReadRefusal(r, data as Record<string, unknown>);
        expectNoPick(r.stdout);
        out.push(r.stdout);
      }
      expect(out[0]).toBe(out[1]);
    },
    15_000,
  );

  it.each([
    ["isin", { isin: "ZZ0T128A2" }],
    ["symbol", { symbol: "FXAU" }],
  ])(
    "(d) positions import --dry-run by the second entry's %s over M6: the read refusal",
    async (_, ids) => {
      const r = await unchanged(book("M6"), IMPORT_DRY, one(ids));
      expectReadRefusal(r);
      expectNoPick(r.stdout);
    },
  );

  it("(d) a file that fails the header stage keeps its COLUMN_* fault", async () => {
    const r = await unchanged(book("M1"), IMPORT_DRY, {
      "import.csv": "account,type,instrument\nA,position,FX-A\n",
    });
    expect(r.code).toBe(2);
    expect(r.body?.errors.length).toBeGreaterThan(0);
    for (const e of r.body?.errors ?? []) expect(e.code).toMatch(/^COLUMN_/);
  });

  it.each<[string, Record<string, string>, string]>([
    ["S1, the file read", {}, "INPUT_FILE_UNREADABLE"],
    ["S2, the parse", { "p.yaml": "a: [\n" }, "YAML_MALFORMED"],
    ["S3, the shape", { "p.yaml": "schema: 1\n" }, "VALUE_MISSING"],
  ])(
    "(a) policy validate <file> with an %s fault over M1: that fault first",
    async (_, files, code) => {
      const r = await unchanged(
        book("M1"),
        ["policy", "validate", "p.yaml"],
        files,
      );
      expect(r.code).toBe(2);
      expect(r.body?.errors[0]?.code).toBe(code);
      expect(r.body?.errors.map((e) => e.message)).not.toContain(
        THE_ERROR.message,
      );
    },
  );
});
