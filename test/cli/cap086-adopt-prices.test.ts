// CAP-086 T7: `capdesk ledger adopt` for the prices class (ADR-0011 gf-arch52
// B1 and Q2, gf-arch53, gf-arch81, cap-086-arch2). Criteria 1 to 5, 7, 9,
// 11 (a) to (g), 13 and 14, the FX-only case of the Test notes and the QE extra
// after criterion 3. In-process through run() with the default registry, except
// the FIFO (built CLI in a child with a 10 s SIGKILL timer) and the two small
// bounds (adoptPaths with limits.maxBytes). Synthetic temp books only.
import { spawnSync } from "node:child_process";
import {
  closeSync,
  constants,
  lstatSync,
  mkdirSync,
  openSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, describe, expect, it } from "vitest";
import { run, type Io } from "../../src/cli/main.js";
import { doctor } from "../../src/core/book/doctor.js";
import { bareSha256 } from "../../src/core/book/ledger.js";
import { adoptPaths } from "../../src/core/book/writer.js";
import { parseBook, stringifyBook } from "../../src/core/model/yaml.js";
import { setPrice } from "../../src/core/prices/set.js";
import {
  commitCount,
  git,
  HOST,
  ledger,
  makeBook,
  NOW,
  snapshot,
} from "../helpers/book.js";
import { fullSnapshot, mkfifo, testWrite } from "../helpers/doctor.js";
import { minimal, setList } from "../helpers/instruments.js";

const io: Io = {
  now: new Date(NOW),
  env: {},
  cwd: "/",
  host: HOST,
  pid: process.pid,
};

const APPROVAL = "adopt the owner's price edits";
const MARKER = "ZZMARKER-cap086-prices";
const FILE = "prices/2026-11-27.yaml";
const NEW = "prices/2026-11-28.yaml";
const MAPPING = "imports/mappings/broker-a.yaml";
const bin = fileURLToPath(new URL("../../dist/cli/index.js", import.meta.url));

const HC =
  "correct the file, or restore it from git and add prices with capdesk prices set; then run the command again";
const CONFLICT = {
  code: "PRICE_CONFLICT",
  message: "an existing price in this file was changed or removed",
  file: FILE,
  hint: "restore the file from git; add new prices with capdesk prices set",
};
const NOT_RECORDED = {
  code: "NOT_ADOPTABLE",
  message:
    "the recorded version of this prices file is not in git HEAD, so the edit cannot be checked",
  file: FILE,
  hint: "undo the hand edit, then add new prices with capdesk prices set",
};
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
  warnings: Problem[];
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

/** What the fixture records at FILE, as `prices set` writes it. */
const RECORDED = text([close("ETF-WORLD", "101.25")], [rate("USD", "0.9")]);
/** RECORDED with one close added for a known instrument. */
const ADDED = text(
  [close("B-ETF", "50", "USD"), close("ETF-WORLD", "101.25")],
  [rate("USD", "0.9")],
);

/** A book whose master holds ETF-WORLD and C-ETF in EUR and B-ETF in USD. */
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

/** A hand write; the marker sits in a YAML comment (NFR-14, criterion 14). */
function put(root: string, rel: string, content: string): void {
  mkdirSync(path.dirname(path.join(root, rel)), { recursive: true });
  writeFileSync(path.join(root, rel), `${content}# ${MARKER}\n`);
}

async function adopt(root: string, paths: string[]) {
  const r = await run(
    [
      "ledger",
      "adopt",
      ...paths,
      "--approval",
      APPROVAL,
      "--book",
      root,
      "--json",
    ],
    io,
  );
  return { code: r.code, body: JSON.parse(r.stdout) as Body, raw: r };
}

/** Criterion 14 on any refusal: `file` set, fixed ASCII text, no marker. */
function fixedText(errors: Problem[], out: string): void {
  for (const e of errors) {
    expect(e.file).toBeDefined();
    expect(e.message).toMatch(/^[\x20-\x7e]+$/);
    expect(e.hint ?? "").toMatch(/^[\x20-\x7e]+$/);
  }
  expect(out).not.toContain(MARKER);
}

/** Exit 2, exactly `errors`, the book byte-identical, criterion 14. */
async function refuses(root: string, paths: string[], errors: unknown[]) {
  const before = snapshot(root);
  const got = await adopt(root, paths);
  expect(got.code).toBe(2);
  expect(got.body.ok).toBe(false);
  expect(got.body.errors).toEqual(errors);
  expect(snapshot(root)).toEqual(before);
  fixedText(got.body.errors, got.raw.stdout + got.raw.stderr);
  return got;
}

/** Exit 0: one entry with the bytes on disk, run null, one adopt item per path. */
async function accepts(root: string, paths: string[]) {
  const n = ledger(root).length;
  const commits = commitCount(root);
  const hex = paths.map((p) => bareSha256(readFileSync(path.join(root, p))));
  const got = await adopt(root, paths);
  expect(got.code).toBe(0);
  expect(got.body.errors).toEqual([]);
  expect(got.body.data).toEqual({ seq: n + 1, adopted: paths });
  const entries = ledger(root);
  expect(entries).toHaveLength(n + 1);
  expect(entries.at(-1)).toMatchObject({
    command: "ledger adopt",
    run: null,
    files: paths.map((p, i) => ({ op: "write", path: p, sha256: hex[i] })),
    approval: {
      instruction: APPROVAL,
      items: paths.map((p, i) => ({
        kind: "adopt",
        id: `${p}@sha256:${hex[i] ?? ""}`,
      })),
    },
  });
  expect(commitCount(root)).toBe(commits + 1);
  expect(got.raw.stdout + got.raw.stderr).not.toContain(MARKER);
}

/** Applies adoptPaths with a small prices bound (tests only). */
function adoptWithin(root: string, paths: string[], maxBytes: number) {
  return adoptPaths(
    root,
    {
      command: "ledger adopt",
      profile: "interactive",
      run: null,
      now: NOW,
      pid: process.pid,
      host: HOST,
      approval: { input: { text: APPROVAL }, items: () => [] },
    },
    paths,
    { maxBytes },
  );
}

const fifos: string[] = [];
afterEach(() => {
  for (const fifo of fifos.splice(0)) {
    try {
      closeSync(openSync(fifo, constants.O_WRONLY | constants.O_NONBLOCK));
    } catch {
      // no reader left
    }
  }
});

describe("criteria 1, 2 and 13 (a): a recorded entry changed or removed is PRICE_CONFLICT", () => {
  it.each([
    [
      "criterion 1: a close changed",
      text([close("ETF-WORLD", "102")], [rate("USD", "0.9")]),
    ],
    ["criterion 2: a close removed", text([], [rate("USD", "0.9")])],
    [
      'criterion 13 (a): "101.25" edited to "101.250"',
      text([close("ETF-WORLD", "101.250")], [rate("USD", "0.9")]),
    ],
    [
      "a recorded rate changed",
      text([close("ETF-WORLD", "101.25")], [rate("USD", "0.91")]),
    ],
  ])("%s: exactly 1 PRICE_CONFLICT, no line or field", async (_, edit) => {
    const root = book();
    put(root, FILE, edit);
    const got = await refuses(root, [FILE], [CONFLICT]);
    expect(got.body.errors[0]).not.toHaveProperty("line");
    expect(got.body.errors[0]).not.toHaveProperty("field");
    expect(`${CONFLICT.message} ${CONFLICT.hint}`).not.toContain("--correct");
  });
});

describe("criteria 3 and 4: additions are adopted", () => {
  it("criterion 3: a close added to a recorded file: exit 0, one entry, one item, one commit, doctor clean; then prices set adds to that date", async () => {
    const root = book();
    put(root, FILE, ADDED);
    await accepts(root, [FILE]);
    expect(doctor(root).errors).toEqual([]);
    // QE extra: the reader accepts the adopted file.
    const set = setPrice(
      root,
      "2026-11-28",
      {
        command: "prices set",
        profile: "interactive",
        run: null,
        now: NOW,
        pid: process.pid,
        host: HOST,
      },
      { subject: "C-ETF", value: "7.5", date: "2026-11-27", currency: "EUR" },
    );
    expect(set.errors).toEqual([]);
    expect(set.ok).toBe(true);
  }, 30_000);

  it("criterion 4: a new valid prices file: exit 0 as in criterion 3", async () => {
    const root = master();
    put(root, NEW, text([close("B-ETF", "50", "USD")], [rate("USD", "0.9")]));
    await accepts(root, [NEW]);
    expect(doctor(root).errors).toEqual([]);
  });
});

describe("criterion 5: the recorded version not available fails closed", () => {
  it("(a) under git.autocommit false HEAD's blob differs from the ledgered hash", async () => {
    const root = book();
    testWrite(root, {
      ".capdesk/config.yaml": stringifyBook({
        schema: 1,
        approval_mode: "chat",
        dispatch: "auto",
        git: { autocommit: false },
      }),
    });
    const later = text(
      [close("C-ETF", "7"), close("ETF-WORLD", "101.25")],
      [rate("USD", "0.9")],
    );
    testWrite(root, { [FILE]: later });
    put(
      root,
      FILE,
      text(
        [
          close("B-ETF", "50", "USD"),
          close("C-ETF", "7"),
          close("ETF-WORLD", "101.25"),
        ],
        [rate("USD", "0.9")],
      ),
    );
    await refuses(root, [FILE], [NOT_RECORDED]);
  }, 30_000);

  it("(b) with .git removed", async () => {
    const root = book();
    put(root, FILE, ADDED);
    rmSync(path.join(root, ".git"), { recursive: true });
    await refuses(root, [FILE], [NOT_RECORDED]);
  });

  it("(c) with HEAD holding no blob at the path", async () => {
    const root = book();
    git(root, "rm", "-q", "--cached", FILE);
    git(
      root,
      "-c",
      "user.name=test",
      "-c",
      "user.email=test@example.invalid",
      "commit",
      "-q",
      "-m",
      "drop the prices file from HEAD",
    );
    put(root, FILE, ADDED);
    await refuses(root, [FILE], [NOT_RECORDED]);
  });

  it("(d) with HEAD's blob over the bound passed in (size(disk) <= N < size(blob))", () => {
    const root = master();
    const bases = [
      "AUD",
      "CAD",
      "CHF",
      "DKK",
      "GBP",
      "JPY",
      "NOK",
      "NZD",
      "SEK",
      "USD",
    ];
    const rates = bases.map((b) => rate(b, "1.5"));
    const recorded = text([close("ETF-WORLD", "101.25")], rates);
    testWrite(root, { [FILE]: recorded });
    // Compact flow style, so the disk file with one more close is shorter.
    const flow = (o: Record<string, string>) =>
      `{${Object.entries(o)
        .map(([k, v]) => `${k}: "${v}"`)
        .join(", ")}}`;
    const disk = `{closes: [${[close("B-ETF", "50", "USD"), close("ETF-WORLD", "101.25")].map(flow).join(", ")}], fx: [${rates.map(flow).join(", ")}]}\n`;
    writeFileSync(path.join(root, FILE), disk);
    const n = Buffer.byteLength(disk);
    expect(n).toBeLessThan(Buffer.byteLength(recorded));
    const before = snapshot(root);
    const got = adoptWithin(root, [FILE], n);
    expect(got.ok).toBe(false);
    expect(got.ok ? [] : got.errors).toEqual([NOT_RECORDED]);
    expect(snapshot(root)).toEqual(before);
  }, 30_000);
});

describe("criterion 7: the prices class faults", () => {
  it.each([
    [
      "a file that does not parse",
      NEW,
      "closes: [\n",
      { code: "YAML_MALFORMED", message: "the prices file is not valid YAML" },
    ],
    [
      "a close with no currency",
      NEW,
      stringifyBook({
        closes: [{ instrument: "ETF-WORLD", close: "1", source: "manual" }],
        fx: [],
      }),
      {
        code: "VALUE_MISSING",
        message: "a required value is missing or empty",
        field: "closes[0].currency",
      },
    ],
    [
      'close: "0"',
      NEW,
      text([close("ETF-WORLD", "0")], []),
      {
        code: "VALUE_INVALID",
        message: "the value must be a decimal string greater than 0, in quotes",
        field: "closes[0].close",
      },
    ],
    [
      "an instrument not in the master",
      NEW,
      text([close("ZZZ", "1")], []),
      {
        code: "INSTRUMENT_UNKNOWN",
        message: "the instrument is not in instruments.yaml",
        field: "closes[0].instrument",
      },
    ],
    [
      "source: provider",
      NEW,
      text([{ ...close("ETF-WORLD", "1"), source: "provider" }], []),
      {
        code: "VALUE_INVALID",
        message: "the value must be manual",
        field: "closes[0].source",
      },
    ],
    [
      "11 (c): a close currency other than the master's",
      NEW,
      text([close("B-ETF", "50", "EUR")], []),
      {
        code: "CURRENCY_MISMATCH",
        message: "the currency is not the instrument's currency in the master",
        field: "closes[0].currency",
      },
    ],
    [
      "11 (d): an instrument repeated in closes",
      NEW,
      text([close("ETF-WORLD", "1"), close("ETF-WORLD", "2")], []),
      {
        code: "VALUE_INVALID",
        message: "the instrument already has a close earlier in this file",
        field: "closes[1].instrument",
      },
    ],
    [
      "13 (b): a rate whose quote equals its base",
      NEW,
      text([], [rate("EUR", "1", "EUR")]),
      {
        code: "VALUE_INVALID",
        message: "the quote must differ from the base",
        field: "fx[0].quote",
      },
    ],
    [
      "13 (c): a rate whose base is eur",
      NEW,
      text([], [rate("eur", "1", "USD")]),
      {
        code: "VALUE_INVALID",
        message: "the value must be an ISO 4217 code, three capitals",
        field: "fx[0].base",
      },
    ],
  ])(
    "%s: exactly 1 error with the class fault hint",
    async (_, file, content, want) => {
      const root = master();
      put(root, file, content);
      const before = snapshot(root);
      const got = await adopt(root, [file]);
      expect(got.code).toBe(2);
      expect(got.body.errors).toHaveLength(1);
      const [e] = got.body.errors;
      expect(e).toMatchObject({ ...want, file, hint: HC });
      if (!("field" in want)) expect(e).not.toHaveProperty("field");
      expect(snapshot(root)).toEqual(before);
      fixedText(got.body.errors, got.raw.stdout + got.raw.stderr);
    },
  );

  it("prices/2026-02-30.yaml: the other row, no line or field", async () => {
    const root = master();
    const file = "prices/2026-02-30.yaml";
    put(root, file, text([close("ETF-WORLD", "1")], []));
    await refuses(
      root,
      [file],
      [
        {
          code: "NOT_ADOPTABLE",
          message: "this path cannot be adopted",
          file,
          hint: "restore it from git, or move it out of the book",
        },
      ],
    );
  });
});

describe("criterion 9: one check, all or nothing", () => {
  it("strategy.md edited validly, the criterion 1 conflict and an untracked mapping file: 2 errors, mapping then prices; nothing adopted", async () => {
    const root = book();
    testWrite(root, { "strategy.md": "# strategy\n" });
    writeFileSync(path.join(root, "strategy.md"), "# edited by hand\n");
    put(root, FILE, text([close("ETF-WORLD", "102")], [rate("USD", "0.9")]));
    put(root, MAPPING, "entries: []\n");
    await refuses(
      root,
      ["strategy.md", FILE, MAPPING],
      [
        {
          code: "NOT_ADOPTABLE",
          message: "adopting mapping files is not supported in this version",
          file: MAPPING,
          hint: "restore it from git, or move it out of the book, then run the command again",
        },
        CONFLICT,
      ],
    );
  }, 30_000);
});

describe("criterion 11: stages, order and the master", () => {
  it("(a) prices/2026-11-28.yaml as a FIFO: the not-regular row, and the command does not hang", () => {
    const root = master();
    const fifo = path.join(root, NEW);
    mkfifo(fifo);
    fifos.push(fifo);
    const bytesOf = () => {
      const { ".capdesk": _dir, ...rest } = fullSnapshot(root);
      void _dir;
      return rest;
    };
    const before = bytesOf();
    const head = git(root, "rev-parse", "HEAD");
    const started = Date.now();
    const r = spawnSync(
      process.execPath,
      [
        bin,
        "ledger",
        "adopt",
        NEW,
        "--approval",
        APPROVAL,
        "--book",
        root,
        "--json",
      ],
      { encoding: "utf8", timeout: 10_000, killSignal: "SIGKILL" },
    );
    expect(r.error).toBeUndefined();
    expect(r.signal).toBeNull();
    expect(Date.now() - started).toBeLessThan(10_000);
    expect(r.status).toBe(2);
    expect((JSON.parse(r.stdout) as Body).errors).toEqual([
      {
        code: "NOT_ADOPTABLE",
        message: "this file is not a regular file that can be read",
        file: NEW,
        hint: "restore it from git, or move it out of the book, then run the command again",
      },
    ]);
    expect(bytesOf()).toEqual(before);
    expect(git(root, "rev-parse", "HEAD")).toBe(head);
    expect(lstatSync(fifo).isFIFO()).toBe(true);
  }, 30_000);

  it("(b) a prices file over the bound passed in: the too-large row naming that bound", () => {
    const root = master();
    put(root, NEW, text([close("ETF-WORLD", "1")], []));
    const before = snapshot(root);
    const got = adoptWithin(root, [NEW], 64);
    expect(got.ok ? [] : got.errors).toEqual([
      {
        code: "NOT_ADOPTABLE",
        message: "this file is larger than 64 bytes",
        file: NEW,
        hint: "the limit is 64 bytes; restore it from git, or move it out of the book",
      },
    ]);
    expect(snapshot(root)).toEqual(before);
  });

  it("(e) the criterion 1 file with an unknown instrument added too: INSTRUMENT_UNKNOWN only", async () => {
    const root = book();
    put(
      root,
      FILE,
      text(
        [close("ETF-WORLD", "102"), close("ZZZ", "1")],
        [rate("USD", "0.9")],
      ),
    );
    await refuses(
      root,
      [FILE],
      [
        {
          code: "INSTRUMENT_UNKNOWN",
          message: "the instrument is not in instruments.yaml",
          file: FILE,
          field: "closes[1].instrument",
          hint: HC,
        },
      ],
    );
  });

  it("(f) instruments.yaml edited so it no longer parses, two valid prices paths with a close: exactly the scan's finding at instruments.yaml", async () => {
    const root = book();
    writeFileSync(path.join(root, "instruments.yaml"), "[ not yaml\n");
    put(root, FILE, ADDED);
    put(root, NEW, text([close("ETF-WORLD", "1")], []));
    await refuses(root, [FILE, NEW], [MASTER_FINDING]);
  });

  /** A hand edit of the ledgered master that adds NEW in GBP and still parses. */
  function addNew(root: string): void {
    const at = path.join(root, "instruments.yaml");
    const parsed = parseBook(readFileSync(at, "utf8"));
    if (!parsed.ok || !Array.isArray(parsed.value)) throw new Error("master");
    writeFileSync(
      at,
      stringifyBook([
        ...(parsed.value as unknown[]),
        { ...minimal("NEW"), currency: "GBP" },
      ]),
    );
  }

  it("(g) the master edited by hand to add NEW, an untracked file with a close for NEW: exactly the scan's finding at instruments.yaml", async () => {
    const root = master();
    addNew(root);
    put(root, NEW, text([close("NEW", "3", "GBP")], []));
    const got = await refuses(root, [NEW], [MASTER_FINDING]);
    expect(got.body.errors[0]).not.toHaveProperty("blocking");
  });

  it("Test notes: with the (g) master edit pending, an FX-only file skips stage 5 and is adopted; doctor still lists the master", async () => {
    const root = master();
    addNew(root);
    put(root, NEW, text([], [rate("USD", "0.9")]));
    await accepts(root, [NEW]);
    expect(doctor(root).errors.map((e) => [e.code, e.file])).toEqual([
      ["FILE_MODIFIED", "instruments.yaml"],
    ]);
  });
});
