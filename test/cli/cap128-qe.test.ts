// CAP-128 QE (cap128-qe): the gaps the engineer's cases leave against the ticket's
// acceptance criteria and NFR lines. A hand-edited instruments.yaml that repeats an
// instrument id, through run() with DEFAULT_COMMANDS (ADR-0006 cap-128-arch, R1).
// - NFR-01: M3 against M4, and M5, for every criterion 3 reader; text mode M1/M2.
// - Criterion 3(b): `policy set --dry-run --instruments`, and S1 to S3 first there.
// - Criterion 3(c): the refusal comes before unknowns.yaml, the policy head and the
//   draft are read.
// - Criterion 3(d): row faults before the master read are not listed; cash-only and
//   header-only files reach the master read too.
// - Criterion 2: the read order around the instruments.yaml step (state.yaml, the
//   policy version, the prices/ listing).
// - Criterion 5 / NFR-10: a refused read takes no lock (a held lock does not change
//   the answer and stays as it was); the owner's repair draft is refused by the scan.
// - Criterion 7 at the CLI: a block-style YAML hand edit, one id quoted and one plain.
// Every run compares the book before and after (NFR-10). Synthetic ids only.
import { chmodSync, readdirSync, rmSync, writeFileSync } from "node:fs";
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
  cash,
  csv,
  HEADER,
  pos as row,
  state,
  type Envelope,
} from "../helpers/import-book.js";

const THE_ERROR = {
  code: "FILE_MODIFIED",
  message: "the instrument master holds an instrument id more than once",
  file: "instruments.yaml",
  hint: "restore the file from git; positions/*, policy/* and state.yaml cannot be adopted",
};

const SCAN_WARNING = {
  code: "OUT_OF_BAND_PENDING",
  message: "FILE_MODIFIED: the file differs from its ledger entry",
  file: "instruments.yaml",
  hint: "restore it from git; ledger adopt cannot record a change to this file",
};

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

/** The ledgered book, then instruments.yaml hand-edited to `text`. */
function bookWith(text: string): string {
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
  writeFileSync(path.join(root, "instruments.yaml"), text);
  return root;
}
const freshBook = (m: Master) => bookWith(`${JSON.stringify(MASTERS[m])}\n`);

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

function workDir(files: Record<string, string>): Io {
  const cwd = tempDir();
  for (const [name, text] of Object.entries(files)) {
    writeFileSync(path.join(cwd, name), text);
  }
  return { now: new Date(NOW), env: {}, cwd, host: HOST, pid: process.pid };
}

async function unchanged(
  root: string,
  argv: string[],
  files: Record<string, string> = {},
  json = true,
) {
  const before = state(root);
  const r = await run(
    [...argv, ...(json ? ["--json"] : []), "--book", root],
    workDir(files),
  );
  expect(state(root)).toEqual(before);
  return {
    code: r.code,
    stdout: r.stdout,
    stderr: r.stderr,
    body: json ? (JSON.parse(r.stdout) as Envelope) : undefined,
  };
}

function expectReadRefusal(
  r: { code: number; body?: Envelope },
  data: Record<string, unknown> = {},
) {
  expect(r.code).toBe(2);
  expect(r.body?.errors).toEqual([THE_ERROR]);
  expect(r.body?.warnings).toEqual([SCAN_WARNING]);
  expect(r.body?.data).toEqual(data);
}

function expectNoPick(stdout: string) {
  expect(stdout).not.toMatch(
    /FX-A|"s[129]"|EUR|USD|AMBIGUOUS_ID|unmapped|SLEEVE_IN_USE/,
  );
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
const POLICY_DATA = { errors_total: 1 };

/** Every criterion 3 reader and form, plus the policy set --dry-run --instruments form. */
const READERS: [string, string[], Record<string, string>, object][] = [
  ["compute", COMPUTE, {}, {}],
  ["policy validate (head)", ["policy", "validate"], {}, POLICY_DATA],
  [
    "policy validate <file>",
    ["policy", "validate", "p.yaml"],
    POLICY_FILE,
    POLICY_DATA,
  ],
  [
    "policy validate <file> --instruments <draft>",
    ["policy", "validate", "p.yaml", "--instruments", "d.yaml"],
    { ...POLICY_FILE, ...DRAFT_C },
    POLICY_DATA,
  ],
  [
    "policy set <file> --dry-run",
    ["policy", "set", "p.yaml", "--dry-run"],
    POLICY_FILE,
    POLICY_DATA,
  ],
  [
    "policy set <file> --dry-run --instruments <draft>",
    ["policy", "set", "p.yaml", "--dry-run", "--instruments", "d.yaml"],
    { ...POLICY_FILE, ...DRAFT_C },
    POLICY_DATA,
  ],
  [
    "instruments set --dry-run (draft without FX-A)",
    ["instruments", "set", "d.yaml", "--dry-run"],
    DRAFT_C,
    {},
  ],
  [
    "instruments set --dry-run (draft with FX-A)",
    ["instruments", "set", "d.yaml", "--dry-run"],
    DRAFT_A,
    {},
  ],
  [
    "positions import --dry-run (instrument cell)",
    IMPORT_DRY,
    one({ instrument: "FX-A" }),
    {},
  ],
];

describe("QE NFR-01: M3 against M4, and M5, for every reader", () => {
  it.each(READERS)(
    "%s: M3 and M4 byte-equal, M5 the same refusal",
    async (_, argv, files, data) => {
      const out: string[] = [];
      for (const m of ["M3", "M4", "M5"] as const) {
        const r = await unchanged(book(m), argv, files);
        expectReadRefusal(r, data as Record<string, unknown>);
        expectNoPick(r.stdout);
        out.push(r.stdout);
      }
      expect(out[0]).toBe(out[1]);
      // M5's s9 is not a policy sleeve: the answer is still the error, not SLEEVE_IN_USE.
      expect(out[2]).toBe(out[0]);
    },
    15_000,
  );
});

describe("QE NFR-01: text mode, M1 against M2, for every reader", () => {
  it.each(READERS)(
    "%s: exit 2, stdout and stderr byte-equal, the message shown, no pick",
    async (_, argv, files) => {
      const a = await unchanged(book("M1"), argv, files, false);
      const b = await unchanged(book("M2"), argv, files, false);
      expect([a.code, b.code]).toEqual([2, 2]);
      expect(a.stdout).toBe(b.stdout);
      expect(a.stderr).toBe(b.stderr);
      const all = `${a.stdout}${a.stderr}`;
      expect(all).toContain(THE_ERROR.message);
      expect(all).not.toMatch(/FX-A|AMBIGUOUS_ID|SLEEVE_IN_USE/);
    },
    10_000,
  );
});

describe("QE criterion 3(b): policy set --dry-run --instruments, and earlier stages first", () => {
  it("over M1, M2 and M6: the read refusal, M1 and M2 byte-equal", async () => {
    const argv = [
      "policy",
      "set",
      "p.yaml",
      "--dry-run",
      "--instruments",
      "d.yaml",
    ];
    const out: string[] = [];
    for (const m of ["M1", "M2", "M6"] as const) {
      const r = await unchanged(book(m), argv, { ...POLICY_FILE, ...DRAFT_A });
      expectReadRefusal(r, POLICY_DATA);
      expectNoPick(r.stdout);
      out.push(r.stdout);
    }
    expect(out[0]).toBe(out[1]);
  }, 15_000);

  it.each<[string, Record<string, string>, string]>([
    ["S1, the file read", {}, "INPUT_FILE_UNREADABLE"],
    ["S2, the parse", { "p.yaml": "a: [\n" }, "YAML_MALFORMED"],
    ["S3, the shape", { "p.yaml": "schema: 1\n" }, "VALUE_MISSING"],
  ])(
    "policy set <file> --dry-run with an %s fault over M1: that fault first",
    async (_, files, code) => {
      const r = await unchanged(
        book("M1"),
        ["policy", "set", "p.yaml", "--dry-run"],
        files,
      );
      expect(r.code).toBe(2);
      expect(r.body?.errors[0]?.code).toBe(code);
      expect(r.body?.errors.map((e) => e.message)).not.toContain(
        THE_ERROR.message,
      );
    },
    10_000,
  );
});

describe("QE criterion 3(c): instruments set --dry-run refuses before unknowns.yaml, the policy head and the draft", () => {
  const ARGV = ["instruments", "set", "d.yaml", "--dry-run"];

  it("the draft is not read: a missing draft still gets the error", async () => {
    const r = await unchanged(book("M1"), ARGV, {});
    expectReadRefusal(r);
  });

  it("the draft is not read: a malformed draft still gets the error", async () => {
    const r = await unchanged(book("M1"), ARGV, { "d.yaml": "- [\n" });
    expectReadRefusal(r);
  });

  it("unknowns.yaml is not read: a broken unknowns list still gets the error", async () => {
    const root = freshBook("M1");
    writeFileSync(path.join(root, "unknowns.yaml"), "- [\n");
    const r = await unchanged(root, ARGV, DRAFT_C);
    expect(r.code).toBe(2);
    expect(r.body?.errors).toEqual([THE_ERROR]);
    expect(r.body?.data).toEqual({});
  });

  it("the policy head is not read: a missing policy version still gets the error", async () => {
    const root = freshBook("M1");
    for (const n of readdirSync(path.join(root, "policy"))) {
      rmSync(path.join(root, "policy", n));
    }
    const r = await unchanged(root, ARGV, DRAFT_C);
    expect(r.code).toBe(2);
    expect(r.body?.errors).toEqual([THE_ERROR]);
    expect(r.body?.data).toEqual({});
  });
});

describe("QE criterion 3(d): positions import --dry-run, other files that reach the master read", () => {
  it.each<[string, Record<string, string>]>([
    [
      "a row with a bad decimal",
      { "import.csv": csv(row("A", { instrument: "FX-A" }, "x", "1.00")) },
    ],
    [
      "a row for another account",
      { "import.csv": csv(row("B", { instrument: "FX-A" }, "1", "1.00")) },
    ],
    [
      "a row naming an instrument in no master entry",
      { "import.csv": csv(row("A", { instrument: "FX-Z" }, "1", "1.00")) },
    ],
    ["a cash-only file", { "import.csv": csv(cash("A", "10.00")) }],
    ["a header-only file", { "import.csv": `${HEADER}\n` }],
  ])(
    "%s over M1 and M2: only the error, M1 and M2 byte-equal",
    async (_, files) => {
      const a = await unchanged(book("M1"), IMPORT_DRY, files);
      const b = await unchanged(book("M2"), IMPORT_DRY, files);
      expectReadRefusal(a);
      expectNoPick(a.stdout);
      expect(a.stdout).toBe(b.stdout);
    },
    10_000,
  );
});

describe("QE criterion 2: compute's read order around the instruments.yaml step", () => {
  it("state.yaml comes first: a missing state.yaml is its own fault", async () => {
    const root = freshBook("M1");
    rmSync(path.join(root, ".capdesk/state.yaml"));
    const r = await unchanged(root, COMPUTE);
    expect(r.code).toBe(2);
    expect(r.body?.errors.map((e) => [e.code, e.file])).toEqual([
      ["FILE_MISSING", ".capdesk/state.yaml"],
    ]);
  });

  it("the policy version comes first: a missing policy version is its own fault", async () => {
    const root = freshBook("M1");
    for (const n of readdirSync(path.join(root, "policy"))) {
      rmSync(path.join(root, "policy", n));
    }
    const r = await unchanged(root, COMPUTE);
    expect(r.code).toBe(2);
    expect(r.body?.errors.map((e) => e.code)).toEqual(["FILE_MISSING"]);
    expect(r.body?.errors.map((e) => e.message)).not.toContain(
      THE_ERROR.message,
    );
    expect(r.body?.data).toHaveProperty("missing.policy");
  });

  // The suite refuses to run as root (test/helpers/no-root.ts), so mode 000 holds here.
  async function computeOverShutPrices(text: string) {
    const root = bookWith(text);
    const dir = path.join(root, "prices");
    const before = state(root);
    chmodSync(dir, 0o000);
    try {
      const r = await run([...COMPUTE, "--json", "--book", root], workDir({}));
      return { code: r.code, body: JSON.parse(r.stdout) as Envelope };
    } finally {
      chmodSync(dir, 0o755);
      expect(state(root)).toEqual(before);
    }
  }

  it("control: over unique ids, an unlistable prices/ is the prices listing fault", async () => {
    const r = await computeOverShutPrices(
      `${JSON.stringify([inst("FX-A", "s1"), inst("FX-B", "s2")])}\n`,
    );
    expect(r.code).toBe(2);
    expect(r.body.errors.map((e) => [e.code, e.file])).toEqual([
      ["FILE_MODIFIED", "prices"],
    ]);
  });

  it("the prices/ listing comes after: over M1 an unlistable prices/ is not reached", async () => {
    const r = await computeOverShutPrices(`${JSON.stringify(MASTERS.M1)}\n`);
    expect(r.code).toBe(2);
    expect(r.body.errors).toEqual([THE_ERROR]);
  });
});

describe("QE NFR-10: a refused read takes no lock", () => {
  // A lock a live process holds: this test process, on the test host.
  const holdLock = (root: string) =>
    writeFileSync(
      path.join(root, ".capdesk/lock"),
      `${JSON.stringify({ host: HOST, pid: process.pid })}\n`,
    );

  it("control: the held lock refuses a writer with BOOK_LOCKED", async () => {
    const root = bookWith(
      `${JSON.stringify([inst("FX-A", "s1"), inst("FX-B", "s2")])}\n`,
    );
    holdLock(root);
    const r = await unchanged(root, [
      "prices",
      "set",
      "FX-A",
      "1.00",
      "--date",
      AS_OF,
      "--currency",
      "EUR",
    ]);
    expect(r.code).not.toBe(0);
    expect(r.body?.errors.map((e) => e.code)).toEqual(["BOOK_LOCKED"]);
  });

  it.each(READERS)(
    "%s over M1 with a live lock held: the error, not BOOK_LOCKED; the lock untouched",
    async (_, argv, files, data) => {
      const root = freshBook("M1");
      holdLock(root);
      const r = await unchanged(root, argv, files);
      expect(r.code).toBe(2);
      expect(r.body?.errors).toEqual([THE_ERROR]);
      expect(r.body?.data).toEqual(data);
      expect(r.stdout).not.toContain("BOOK_LOCKED");
    },
  );
});

describe("QE criterion 5: the owner's repair draft is refused by the scan, not the read", () => {
  it("instruments set <draft naming FX-A> --approval over M1: the scan FILE_MODIFIED, nothing written", async () => {
    const root = book("M1");
    const r = await unchanged(
      root,
      ["instruments", "set", "d.yaml", "--approval", "approved"],
      DRAFT_A,
    );
    expect(r.code).toBe(2);
    expect(r.body?.errors).toEqual([
      {
        code: "FILE_MODIFIED",
        message: "the file differs from its ledger entry",
        file: "instruments.yaml",
        hint: "restore it from git; ledger adopt cannot record a change to this file",
      },
    ]);
    expect(r.body?.warnings.at(-1)?.code).toBe("OUT_OF_BAND_PENDING");
    expect(r.body?.data).toEqual({});
  });
});

describe("QE criterion 7 at the CLI: a block-style YAML hand edit", () => {
  const yaml = (first: string, second: string) =>
    [
      `- id: ${first}`,
      "  name: n",
      "  type: fund",
      "  currency: EUR",
      "  sleeve: s1",
      "- id: FX-B",
      "  name: n",
      "  type: fund",
      "  currency: EUR",
      "  sleeve: s2",
      `- id: ${second}`,
      "  name: n",
      "  type: fund",
      "  currency: EUR",
      "  sleeve: s2",
      "",
    ].join("\n");

  it.each([
    ["plain and plain", "FX-A", "FX-A"],
    ["plain and double-quoted", "FX-A", '"FX-A"'],
    ["single-quoted and plain", "'FX-A'", "FX-A"],
  ])("%s ids: compute gives the read refusal", async (_, first, second) => {
    const r = await unchanged(bookWith(yaml(first, second)), COMPUTE);
    expectReadRefusal(r);
    expectNoPick(r.stdout);
  });

  it("FX-A and FX-A. are two ids: compute answers (exit 0 or 1), no repeat error", async () => {
    const r = await unchanged(bookWith(yaml("FX-A", "FX-A.")), COMPUTE);
    expect(r.body?.errors.map((e) => e.message)).not.toContain(
      THE_ERROR.message,
    );
    expect(r.code).not.toBe(2);
  });
});
