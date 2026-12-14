// CAP-086 QE (task cap086-qe): `capdesk ledger adopt` for the prices class,
// the cases the engineer's files do not hold. Each case names the criterion it
// breaks at. In-process through run() with the default registry; synthetic
// temp books only (AGENTS.md product invariants).
import { mkdirSync, readFileSync, symlinkSync, writeFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { run, type Io } from "../../src/cli/main.js";
import { ADOPT_ROWS } from "../../src/core/book/adopt.js";
import { doctor } from "../../src/core/book/doctor.js";
import { bareSha256 } from "../../src/core/book/ledger.js";
import { VERSION_FILE_MAX_BYTES } from "../../src/core/book/read.js";
import { stringifyBook } from "../../src/core/model/yaml.js";
import { readPricesFile } from "../../src/core/prices/file.js";
import { setPrice } from "../../src/core/prices/set.js";
import {
  commitCount,
  HOST,
  ledger,
  makeBook,
  NOW,
  snapshot,
  tempDir,
} from "../helpers/book.js";
import { testWrite } from "../helpers/doctor.js";
import { minimal, setList } from "../helpers/instruments.js";

const io: Io = {
  now: new Date(NOW),
  env: {},
  cwd: "/",
  host: HOST,
  pid: process.pid,
};

const APPROVAL = "adopt the owner's price edits (QE)";
/** Upper case, so it is also a valid instrument id (criterion 14 in values). */
const MARKER = "ZZMARKER-CAP086-QE";
const FILE = "prices/2026-11-27.yaml";
const NEW = "prices/2026-11-28.yaml";
const NEXT = "prices/2026-11-29.yaml";
const MAPPING = "imports/mappings/broker-a.yaml";

const HC =
  "correct the file, or restore it from git and add prices with capdesk prices set; then run the command again";
const CONFLICT = (file: string) => ({
  code: "PRICE_CONFLICT",
  message: "an existing price in this file was changed or removed",
  file,
  hint: "restore the file from git; add new prices with capdesk prices set",
});
const MASTER_FINDING = {
  code: "FILE_MODIFIED",
  message: "the file differs from its ledger entry",
  file: "instruments.yaml",
  hint: "restore it from git; ledger adopt cannot record a change to this file",
};

interface Problem {
  code: string;
  message: string;
  file?: string;
  line?: number;
  field?: string;
  hint?: string;
}

interface Body {
  ok: boolean;
  data: Record<string, unknown>;
  errors: Problem[];
}

const close = (instrument: string, value: string, currency = "EUR") => ({
  instrument,
  close: value,
  currency,
  source: "manual",
});
const rate = (base: string, value: string, quote = "EUR") => ({
  base,
  quote,
  rate: value,
  source: "manual",
});
const text = (closes: unknown[], fx: unknown[]) =>
  stringifyBook({ closes, fx });

const RECORDED = text(
  [close("C-ETF", "7"), close("ETF-WORLD", "101.25")],
  [rate("GBP", "1.15"), rate("USD", "0.9")],
);

/** A master with ETF-WORLD and C-ETF in EUR and B-ETF in USD. */
function master(): string {
  const root = makeBook();
  const r = setList(root, [
    minimal("ETF-WORLD"),
    { ...minimal("B-ETF"), currency: "USD" },
    minimal("C-ETF"),
  ]);
  if (!r.ok) throw new Error(JSON.stringify(r.errors));
  return root;
}

/** master() plus FILE ledgered and committed with RECORDED. */
function book(): string {
  const root = master();
  testWrite(root, { [FILE]: RECORDED });
  return root;
}

function put(root: string, rel: string, content: string | Uint8Array): void {
  mkdirSync(path.dirname(path.join(root, rel)), { recursive: true });
  writeFileSync(path.join(root, rel), content);
}

async function adopt(root: string, paths: string[], json = true) {
  const r = await run(
    [
      "ledger",
      "adopt",
      ...paths,
      "--approval",
      APPROVAL,
      "--book",
      root,
      ...(json ? ["--json"] : []),
    ],
    io,
  );
  return r;
}

/** Exit 2 with exactly `errors`, the book byte-identical. */
async function refuses(root: string, paths: string[], errors: unknown[]) {
  const before = snapshot(root);
  const r = await adopt(root, paths);
  expect(r.code).toBe(2);
  const body = JSON.parse(r.stdout) as Body;
  expect(body.errors).toEqual(errors);
  expect(snapshot(root)).toEqual(before);
  return body;
}

/** Exit 0: one entry, one adopt item per distinct path with the disk hash, one commit. */
async function accepts(root: string, paths: string[]) {
  const n = ledger(root).length;
  const commits = commitCount(root);
  const hex = paths.map((p) => bareSha256(readFileSync(path.join(root, p))));
  const r = await adopt(root, paths);
  const body = JSON.parse(r.stdout) as Body;
  expect(body.errors).toEqual([]);
  expect(r.code).toBe(0);
  const entries = ledger(root);
  expect(entries).toHaveLength(n + 1);
  expect(entries.at(-1)).toMatchObject({
    command: "ledger adopt",
    run: null,
    files: paths.map((p, i) => ({ op: "write", path: p, sha256: hex[i] })),
    approval: {
      items: paths.map((p, i) => ({
        kind: "adopt",
        id: `${p}@sha256:${hex[i] ?? ""}`,
      })),
    },
  });
  expect(commitCount(root)).toBe(commits + 1);
}

const ctx = (command: string) => ({
  command,
  profile: "interactive" as const,
  run: null,
  now: NOW,
  pid: process.pid,
  host: HOST,
});

describe("QE: an adopted file is a recorded file (stage 6 over an adopt entry)", () => {
  it("criteria 4 then 3: a new file with a comment in flow style is adopted, a close is added by hand, and it is adopted again; a later change is PRICE_CONFLICT", async () => {
    const root = master();
    put(
      root,
      NEW,
      `# hand typed\n{closes: [{instrument: ETF-WORLD, close: "101.25", currency: EUR, source: manual}], fx: []}\n`,
    );
    await accepts(root, [NEW]);
    put(
      root,
      NEW,
      `# hand typed\n{closes: [{instrument: ETF-WORLD, close: "101.25", currency: EUR, source: manual}, {instrument: C-ETF, close: "7", currency: EUR, source: manual}], fx: []}\n`,
    );
    await accepts(root, [NEW]);
    expect(doctor(root).errors).toEqual([]);
    put(
      root,
      NEW,
      `{closes: [{instrument: ETF-WORLD, close: "101.26", currency: EUR, source: manual}, {instrument: C-ETF, close: "7", currency: EUR, source: manual}], fx: []}\n`,
    );
    await refuses(root, [NEW], [CONFLICT(NEW)]);
  }, 30_000);
});

describe("QE: the reader accepts every file adopt accepts (Test notes, ADR-0011 gf-arch81)", () => {
  it.each([
    [
      "flow style, entries out of order",
      `{fx: [{base: USD, quote: EUR, rate: "0.9", source: manual}, {base: GBP, quote: EUR, rate: "1.15", source: manual}], closes: [{instrument: ETF-WORLD, close: "1", currency: EUR, source: manual}, {instrument: B-ETF, close: "2", currency: USD, source: manual}]}\n`,
      "C-ETF",
    ],
    [
      "a pair and its reverse",
      text([], [rate("USD", "0.9"), rate("EUR", "1.1", "USD")]),
      "ETF-WORLD",
    ],
    ["both lists empty", "closes: []\nfx: []\n", "ETF-WORLD"],
    [
      "a document marker, comments and keys out of schema order",
      `---\n# owner notes\ncloses:\n  - source: manual\n    currency: EUR\n    close: '3.5'\n    instrument: C-ETF\nfx: [] # none today\n`,
      "ETF-WORLD",
    ],
  ])(
    "%s: adopt exits 0, readPricesFile reads it, prices set adds %s to that date, doctor is clean",
    async (_, content, subject) => {
      const root = master();
      put(root, NEW, content);
      await accepts(root, [NEW]);
      expect(
        readPricesFile(root, "2026-11-28", VERSION_FILE_MAX_BYTES).ok,
      ).toBe(true);
      const set = setPrice(root, "2026-11-28", ctx("prices set"), {
        subject,
        value: "9",
        date: "2026-11-28",
        currency: "EUR",
      });
      expect(set.errors).toEqual([]);
      expect(set.ok).toBe(true);
      expect(doctor(root).errors).toEqual([]);
    },
    30_000,
  );

  it("stage 1: a leap day (prices/2028-02-29.yaml) is a real date and is adopted; prices/2027-02-29.yaml is the other row", async () => {
    const root = master();
    put(root, "prices/2028-02-29.yaml", text([close("C-ETF", "1")], []));
    await accepts(root, ["prices/2028-02-29.yaml"]);
    put(root, "prices/2027-02-29.yaml", text([close("C-ETF", "1")], []));
    await refuses(
      root,
      ["prices/2027-02-29.yaml"],
      [
        {
          code: "NOT_ADOPTABLE",
          message: ADOPT_ROWS.other.message,
          file: "prices/2027-02-29.yaml",
          hint: ADOPT_ROWS.other.hint,
        },
      ],
    );
  }, 30_000);
});

describe("QE: stage 7 compares entries, not layout", () => {
  it.each([
    [
      "recorded entries reordered, re-quoted and re-styled, one close added",
      `fx: [{base: USD, quote: EUR, rate: '0.9', source: manual}, {base: GBP, quote: EUR, rate: "1.15", source: manual}]\ncloses:\n  - {instrument: ETF-WORLD, close: '101.25', currency: EUR, source: manual}\n  - {instrument: B-ETF, close: "50", currency: USD, source: manual}\n  - {instrument: C-ETF, close: "7", currency: EUR, source: manual}\n`,
    ],
    ["only a comment added", `${RECORDED}# checked against the statement\n`],
  ])(
    "%s: accepted",
    async (_, content) => {
      const root = book();
      put(root, FILE, content);
      await accepts(root, [FILE]);
      expect(doctor(root).errors).toEqual([]);
    },
    30_000,
  );

  it.each([
    [
      "a recorded rate's quote changed (USD/EUR to USD/GBP)",
      text(
        [close("C-ETF", "7"), close("ETF-WORLD", "101.25")],
        [rate("GBP", "1.15"), rate("USD", "0.9", "GBP")],
      ),
    ],
    [
      "a recorded rate removed and the same rate added under its reverse pair",
      text(
        [close("C-ETF", "7"), close("ETF-WORLD", "101.25")],
        [rate("GBP", "1.15"), rate("EUR", "1.1111", "USD")],
      ),
    ],
  ])(
    "%s: PRICE_CONFLICT",
    async (_, content) => {
      const root = book();
      put(root, FILE, content);
      await refuses(root, [FILE], [CONFLICT(FILE)]);
    },
    30_000,
  );
});

describe("QE: one check, all or nothing, across prices paths (criterion 9, NFR-10)", () => {
  it("an addition and a conflict in one command: exactly the conflict, nothing adopted", async () => {
    const root = book();
    put(root, NEW, text([close("C-ETF", "1")], []));
    put(
      root,
      FILE,
      text(
        [close("C-ETF", "8"), close("ETF-WORLD", "101.25")],
        [rate("GBP", "1.15"), rate("USD", "0.9")],
      ),
    );
    await refuses(root, [NEW, FILE], [CONFLICT(FILE)]);
  }, 30_000);

  it("a new file, a modified file and a repeated argv path: one entry, two items, one commit", async () => {
    const root = book();
    put(root, NEW, text([close("C-ETF", "1")], [rate("USD", "0.91")]));
    put(
      root,
      FILE,
      text(
        [
          close("B-ETF", "50", "USD"),
          close("C-ETF", "7"),
          close("ETF-WORLD", "101.25"),
        ],
        [rate("GBP", "1.15"), rate("USD", "0.9")],
      ),
    );
    const n = ledger(root).length;
    const r = await adopt(root, [NEW, FILE, NEW]);
    expect(r.code).toBe(0);
    const last = ledger(root).at(-1) as {
      files: unknown[];
      approval: { items: { id: string }[] };
    };
    expect(ledger(root)).toHaveLength(n + 1);
    expect(last.files).toHaveLength(2);
    expect(last.approval.items.map((i) => i.id.split("@")[0])).toEqual([
      FILE,
      NEW,
    ]);
    expect(doctor(root).errors).toEqual([]);
  }, 30_000);

  it("the master fault is sorted by file among other errors: mapping, instruments.yaml, then a later prices path's own fault", async () => {
    const root = master();
    writeFileSync(path.join(root, "instruments.yaml"), "[ not yaml\n");
    put(root, MAPPING, "entries: []\n");
    put(root, NEW, text([close("ETF-WORLD", "1")], []));
    put(root, NEXT, "closes: [\n");
    await refuses(
      root,
      [NEXT, NEW, MAPPING],
      [
        {
          code: "NOT_ADOPTABLE",
          message: "adopting mapping files is not supported in this version",
          file: MAPPING,
          hint: "restore it from git, or move it out of the book, then run the command again",
        },
        MASTER_FINDING,
        {
          code: "YAML_MALFORMED",
          message: "the prices file is not valid YAML",
          file: NEXT,
          line: 2,
          hint: HC,
        },
      ],
    );
  }, 30_000);

  it("instruments.yaml in argv with the master fault: only its own row, no second instruments.yaml error", async () => {
    const root = master();
    writeFileSync(path.join(root, "instruments.yaml"), "[ not yaml\n");
    put(root, NEW, text([close("ETF-WORLD", "1")], []));
    await refuses(
      root,
      [NEW, "instruments.yaml"],
      [
        {
          code: "NOT_ADOPTABLE",
          message: ADOPT_ROWS.master.message,
          file: "instruments.yaml",
          hint: ADOPT_ROWS.master.hint,
        },
      ],
    );
  }, 30_000);
});

describe("QE: criterion 14 with the marker in values, not comments (NFR-14)", () => {
  const cases: [string, string, string | Uint8Array, Partial<Problem>][] = [
    [
      "the marker as an unknown instrument id",
      NEW,
      text([close(MARKER, "1")], []),
      { code: "INSTRUMENT_UNKNOWN", field: "closes[0].instrument" },
    ],
    [
      "the marker as a currency",
      NEW,
      text([close("ETF-WORLD", "1", MARKER)], []),
      { code: "VALUE_INVALID", field: "closes[0].currency" },
    ],
    [
      "the marker as a source",
      FILE,
      text(
        [
          close("C-ETF", "7"),
          { ...close("ETF-WORLD", "101.25"), source: MARKER },
        ],
        [rate("GBP", "1.15"), rate("USD", "0.9")],
      ),
      { code: "VALUE_INVALID", field: "closes[1].source" },
    ],
    [
      "the marker as an unknown key's value",
      NEW,
      stringifyBook({
        closes: [{ ...close("ETF-WORLD", "1"), note: MARKER }],
        fx: [],
      }),
      { code: "VALUE_INVALID", field: "closes[0].note" },
    ],
    [
      "the marker as a close value",
      NEW,
      text([close("ETF-WORLD", MARKER)], []),
      { code: "VALUE_INVALID", field: "closes[0].close" },
    ],
    [
      "the marker beside a byte that is not UTF-8",
      NEW,
      Buffer.concat([
        Buffer.from(`closes: [] # ${MARKER} `),
        Buffer.from([0xff]),
        Buffer.from("\nfx: []\n"),
      ]),
      { code: "YAML_MALFORMED", message: "the prices file is not valid UTF-8" },
    ],
    [
      "the marker after a YAML error",
      NEW,
      `closes: [\n  ${MARKER}: "\n`,
      { code: "YAML_MALFORMED" },
    ],
  ];

  it.each(cases)(
    "%s: exactly 1 error, file set, fixed ASCII text, no marker in --json or in the human output",
    async (_, file, content, want) => {
      const root = book();
      put(root, file, content);
      const before = snapshot(root);
      const json = await adopt(root, [file]);
      expect(json.code).toBe(2);
      const body = JSON.parse(json.stdout) as Body;
      expect(body.errors).toHaveLength(1);
      expect(body.errors[0]).toMatchObject({ ...want, file, hint: HC });
      for (const e of body.errors) {
        expect(e.message).toMatch(/^[\x20-\x7e]+$/);
        expect(e.hint ?? "").toMatch(/^[\x20-\x7e]+$/);
      }
      const human = await adopt(root, [file], false);
      expect(human.code).toBe(2);
      for (const out of [
        json.stdout,
        json.stderr,
        human.stdout,
        human.stderr,
      ]) {
        expect(out).not.toContain(MARKER);
      }
      expect(snapshot(root)).toEqual(before);
    },
    30_000,
  );
});

describe("QE: stage 2 does not follow a link (ADR-0011 gf-arch53 stage 2)", () => {
  it("an untracked prices/2026-11-28.yaml that is a symlink to a valid file outside the book: the not-regular row, nothing read, nothing adopted", async () => {
    const root = master();
    const outside = path.join(tempDir(), "target.yaml");
    writeFileSync(
      outside,
      `${text([close("ETF-WORLD", "1")], [])}# ${MARKER}\n`,
    );
    mkdirSync(path.join(root, "prices"), { recursive: true });
    symlinkSync(outside, path.join(root, NEW));
    const before = snapshot(root);
    const r = await adopt(root, [NEW]);
    expect(r.code).toBe(2);
    const body = JSON.parse(r.stdout) as Body;
    expect(body.errors).toHaveLength(1);
    expect(body.errors[0]).toMatchObject({
      code: "NOT_ADOPTABLE",
      file: NEW,
      hint: "restore it from git, or move it out of the book, then run the command again",
    });
    expect(body.errors[0]?.message).toMatch(
      /^this file is not a regular file that can be read( \([A-Z]+\))?$/,
    );
    expect(r.stdout + r.stderr).not.toContain(MARKER);
    expect(snapshot(root)).toEqual(before);
  });
});

describe("QE: NFR-04, the approval gate is unchanged for the prices class", () => {
  it("a valid addition with no --approval: exactly 1 APPROVAL_REQUIRED, the book byte-identical", async () => {
    const root = book();
    put(
      root,
      FILE,
      text(
        [
          close("B-ETF", "50", "USD"),
          close("C-ETF", "7"),
          close("ETF-WORLD", "101.25"),
        ],
        [rate("GBP", "1.15"), rate("USD", "0.9")],
      ),
    );
    const before = snapshot(root);
    const r = await run(
      ["ledger", "adopt", FILE, "--book", root, "--json"],
      io,
    );
    expect(r.code).toBe(2);
    expect((JSON.parse(r.stdout) as Body).errors.map((e) => e.code)).toEqual([
      "APPROVAL_REQUIRED",
    ]);
    expect(snapshot(root)).toEqual(before);
  }, 30_000);
});
