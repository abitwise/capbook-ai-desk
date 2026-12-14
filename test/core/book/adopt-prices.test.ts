// CAP-086 T1 and T2: the bounded HEAD blob read (headBlobWithin) and the prices
// class stages through checkAdoptPaths on real temp books (ADR-0011 gf-arch52,
// gf-arch53, gf-arch81, cap-086-arch2). Findings are synthetic, as in
// adopt.test.ts; the master, the files and HEAD are real. Small bounds are
// passed as the check's parameter. Synthetic ids and values only.
import { chmodSync, mkdirSync, statSync, writeFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  ADOPT_ROWS,
  checkAdoptPaths,
  type AdoptInputs,
} from "../../../src/core/book/adopt.js";
import { PRICES_ROWS } from "../../../src/core/book/adopt-prices.js";
import { headBlobWithin } from "../../../src/core/book/git.js";
import { bareSha256 } from "../../../src/core/book/ledger.js";
import { VERSION_FILE_MAX_BYTES } from "../../../src/core/book/read.js";
import type { Finding } from "../../../src/core/book/scan.js";
import {
  PARSE_WORK_MAX,
  parseWork,
  stringifyBook,
} from "../../../src/core/model/yaml.js";
import { git, makeBook, tempDir } from "../../helpers/book.js";
import { mkfifo, testWrite } from "../../helpers/doctor.js";
import { minimal, setList } from "../../helpers/instruments.js";
import { mostEntriesWithin } from "../../helpers/policy.js";

const NEW = "prices/2026-11-28.yaml";
const FILE = "prices/2026-11-27.yaml";
const config = new TextEncoder().encode("schema: 1\n");
const HC = PRICES_ROWS.faultHint;

const finding = (code: Finding["code"], file: string): Finding => ({
  code,
  message: "m",
  file,
  hint: "h",
  blocking: true,
});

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

/** A book whose master holds ETF-WORLD in EUR and B-ETF in USD. */
function book(): string {
  const root = makeBook();
  const r = setList(root, [
    minimal("ETF-WORLD"),
    { ...minimal("B-ETF"), currency: "USD" },
  ]);
  if (!r.ok) throw new Error(JSON.stringify(r.errors));
  return root;
}

function put(root: string, rel: string, content: string | Uint8Array): void {
  mkdirSync(path.dirname(path.join(root, rel)), { recursive: true });
  writeFileSync(path.join(root, rel), content);
}

/** checkAdoptPaths over untracked `paths` (or the findings given). */
function check(
  root: string,
  paths: string[],
  findings: Finding[] = paths.map((p) => finding("FILE_UNTRACKED", p)),
  inputs: Partial<AdoptInputs> = {},
) {
  return checkAdoptPaths(root, paths, findings, config, inputs);
}

const errorsOf = (r: ReturnType<typeof check>) => (r.ok ? [] : r.errors);

const row = (file: string, r: { message: string; hint: string }) => ({
  code: "NOT_ADOPTABLE",
  file,
  ...r,
});

describe("T1: headBlobWithin, given a committed 100-byte file", () => {
  function repo(): string {
    const dir = tempDir();
    git(dir, "init", "-q");
    writeFileSync(path.join(dir, "a.txt"), "x".repeat(99) + "\n");
    mkdirSync(path.join(dir, "d"));
    writeFileSync(path.join(dir, "d", "b.txt"), "b\n");
    git(dir, "add", "a.txt", "d/b.txt");
    git(
      dir,
      "-c",
      "user.name=test",
      "-c",
      "user.email=test@example.invalid",
      "commit",
      "-q",
      "-m",
      "c",
    );
    return dir;
  }

  it("maxBytes 100 gives the blob; 99 gives too-large; a path not in HEAD is absent; a directory is other", () => {
    const dir = repo();
    const got = headBlobWithin(dir, "a.txt", 100);
    expect(got.state).toBe("blob");
    expect(got.state === "blob" ? got.bytes.toString() : "").toBe(
      "x".repeat(99) + "\n",
    );
    expect(headBlobWithin(dir, "a.txt", 99)).toEqual({ state: "too-large" });
    expect(headBlobWithin(dir, "nope.txt", 100)).toEqual({ state: "absent" });
    expect(headBlobWithin(dir, "d", 100)).toEqual({ state: "other" });
  });

  it("an unborn HEAD (init, no commit) gives failed", () => {
    const dir = tempDir();
    git(dir, "init", "-q");
    expect(headBlobWithin(dir, "a.txt", 100)).toEqual({ state: "failed" });
  });
});

describe("stage 1: the filename date", () => {
  it.each(["prices/2026-02-30.yaml", "prices/9999-99-99.yaml"])(
    "%s: the other row, and a FIFO at that name is never opened",
    (file) => {
      const root = book();
      mkdirSync(path.join(root, "prices"), { recursive: true });
      mkfifo(path.join(root, file));
      expect(errorsOf(check(root, [file]))).toEqual([
        row(file, ADOPT_ROWS.other),
      ]);
    },
  );
});

describe("stage 2: the bounded read", () => {
  it("a FIFO, a directory, a file over the bound and a mode-000 file", () => {
    const root = book();
    mkdirSync(path.join(root, "prices"), { recursive: true });
    const fifo = "prices/2026-01-01.yaml";
    mkfifo(path.join(root, fifo));
    const dir = "prices/2026-01-02.yaml";
    mkdirSync(path.join(root, dir));
    const big = "prices/2026-01-03.yaml";
    put(root, big, "x".repeat(65));
    const locked = "prices/2026-01-04.yaml";
    put(root, locked, text([], []));
    chmodSync(path.join(root, locked), 0o000);
    try {
      expect(
        errorsOf(
          check(root, [fifo, dir, big, locked], undefined, { maxBytes: 64 }),
        ),
      ).toEqual([
        row(fifo, PRICES_ROWS.notRegular),
        row(dir, PRICES_ROWS.notRegular),
        row(big, PRICES_ROWS.tooLarge(64)),
        row(locked, {
          message: `${PRICES_ROWS.notRegular.message} (EACCES)`,
          hint: PRICES_ROWS.notRegular.hint,
        }),
      ]);
    } finally {
      chmodSync(path.join(root, locked), 0o644);
    }
  });

  it("the too-large row names the bound it was given", () => {
    expect(PRICES_ROWS.tooLarge(VERSION_FILE_MAX_BYTES)).toEqual({
      message: "this file is larger than 16777216 bytes",
      hint: "the limit is 16777216 bytes; restore it from git, or move it out of the book",
    });
  });
});

describe("stage 3: decode and parse", () => {
  it("not UTF-8; not valid YAML (with a line)", () => {
    const root = book();
    put(root, NEW, Buffer.from([0x63, 0x3a, 0x20, 0xff, 0x0a]));
    const other = "prices/2026-11-29.yaml";
    put(root, other, "closes: [\n");
    const [utf8, yaml] = errorsOf(check(root, [NEW, other]));
    expect(utf8).toEqual({
      code: "YAML_MALFORMED",
      message: "the prices file is not valid UTF-8",
      file: NEW,
      hint: HC,
    });
    expect(yaml).toMatchObject({
      code: "YAML_MALFORMED",
      message: "the prices file is not valid YAML",
      file: other,
      hint: HC,
    });
    expect(typeof yaml?.line).toBe("number");
  });

  it("over the parse-work budget within the bound: YAML_MALFORMED with no line", () => {
    const make = (n: number) => `[${"[],".repeat(n)}]\n`;
    const count = (t: string) => parseWork(t, Number.MAX_SAFE_INTEGER);
    const body = make(mostEntriesWithin(make, count, PARSE_WORK_MAX) + 1);
    expect(count(body)).toBeGreaterThan(PARSE_WORK_MAX);
    expect(Buffer.byteLength(body)).toBeLessThanOrEqual(VERSION_FILE_MAX_BYTES);
    const root = book();
    put(root, NEW, body);
    expect(errorsOf(check(root, [NEW]))).toEqual([
      {
        code: "YAML_MALFORMED",
        message: "the prices file needs more parse work than the limit allows",
        file: NEW,
        hint: HC,
      },
    ]);
  }, 120_000);
});

const LONG = "k".repeat(70);

describe("stage 4: the shape, one row each", () => {
  it.each([
    [
      "the empty file",
      "",
      "VALUE_INVALID",
      undefined,
      "the prices file is not a YAML map",
    ],
    [
      "a list at the root",
      "[]\n",
      "VALUE_INVALID",
      undefined,
      "the prices file is not a YAML map",
    ],
    [
      "closes: [] alone",
      "closes: []\n",
      "VALUE_MISSING",
      "fx",
      "a required value is missing or empty",
    ],
    [
      "closes null",
      stringifyBook({ closes: null, fx: [] }),
      "VALUE_MISSING",
      "closes",
      "a required value is missing or empty",
    ],
    [
      "closes not a list",
      stringifyBook({ closes: {}, fx: [] }),
      "VALUE_INVALID",
      "closes",
      "the value must be a list",
    ],
    [
      "fx not a list",
      stringifyBook({ closes: [], fx: "x" }),
      "VALUE_INVALID",
      "fx",
      "the value must be a list",
    ],
    [
      "a close not a map",
      stringifyBook({ closes: ["x"], fx: [] }),
      "VALUE_INVALID",
      "closes[0]",
      "the value must be a map",
    ],
    [
      "instrument missing",
      text([{ close: "1", currency: "EUR", source: "manual" }], []),
      "VALUE_MISSING",
      "closes[0].instrument",
      "a required value is missing or empty",
    ],
    [
      "instrument empty",
      text([close("", "1")], []),
      "VALUE_MISSING",
      "closes[0].instrument",
      "a required value is missing or empty",
    ],
    [
      "instrument a number",
      text([{ ...close("X", "1"), instrument: 7 }], []),
      "VALUE_INVALID",
      "closes[0].instrument",
      "the value must be a string",
    ],
    [
      "instrument lower case",
      text([close("etf", "1")], []),
      "VALUE_INVALID",
      "closes[0].instrument",
      "the value must be an instrument id: a capital or a digit, then capitals, digits, '.', '_' or '-'",
    ],
    [
      "close unquoted",
      "closes:\n  - instrument: ETF-WORLD\n    close: 101.25\n    currency: EUR\n    source: manual\nfx: []\n",
      "VALUE_INVALID",
      "closes[0].close",
      "the value must be a decimal string greater than 0, in quotes",
    ],
    [
      "close negative",
      text([close("ETF-WORLD", "-1")], []),
      "VALUE_INVALID",
      "closes[0].close",
      "the value must be a decimal string greater than 0, in quotes",
    ],
    [
      "currency lower case",
      text([close("ETF-WORLD", "1", "eur")], []),
      "VALUE_INVALID",
      "closes[0].currency",
      "the value must be an ISO 4217 code, three capitals",
    ],
    [
      "source missing",
      text([{ instrument: "ETF-WORLD", close: "1", currency: "EUR" }], []),
      "VALUE_MISSING",
      "closes[0].source",
      "a required value is missing or empty",
    ],
    [
      "an unknown close key",
      text([{ ...close("ETF-WORLD", "1"), note: "x" }], []),
      "VALUE_INVALID",
      "closes[0].note",
      "unknown key; allowed keys: instrument, close, currency, source",
    ],
    [
      "a 70-code-point unknown key",
      text([{ ...close("ETF-WORLD", "1"), [LONG]: "x" }], []),
      "VALUE_INVALID",
      `closes[0].${"k".repeat(64)}...`,
      "unknown key (key cut to 64 code points); allowed keys: instrument, close, currency, source",
    ],
    [
      "a rate not a map",
      stringifyBook({ closes: [], fx: [1] }),
      "VALUE_INVALID",
      "fx[0]",
      "the value must be a map",
    ],
    [
      "quote missing",
      text([], [{ base: "USD", rate: "1", source: "manual" }]),
      "VALUE_MISSING",
      "fx[0].quote",
      "a required value is missing or empty",
    ],
    [
      "rate zero",
      text([], [rate("USD", "0.0")]),
      "VALUE_INVALID",
      "fx[0].rate",
      "the value must be a decimal string greater than 0, in quotes",
    ],
    [
      "rate source provider",
      text([], [{ ...rate("USD", "1"), source: "provider" }]),
      "VALUE_INVALID",
      "fx[0].source",
      "the value must be manual",
    ],
    [
      "a repeated pair",
      text([], [rate("USD", "1"), rate("USD", "2")]),
      "VALUE_INVALID",
      "fx[1]",
      "the pair already has a rate earlier in this file",
    ],
    [
      "an unknown rate key",
      text([], [{ ...rate("USD", "1"), at: "x" }]),
      "VALUE_INVALID",
      "fx[0].at",
      "unknown key; allowed keys: base, quote, rate, source",
    ],
    [
      "an unknown root key",
      stringifyBook({ closes: [], fx: [], extra: 1 }),
      "VALUE_INVALID",
      "extra",
      "unknown key; allowed keys: closes, fx",
    ],
  ])("%s", (_, content, code, field, message) => {
    const root = book();
    put(root, NEW, content);
    expect(errorsOf(check(root, [NEW]))).toEqual([
      {
        code,
        message,
        file: NEW,
        ...(field === undefined ? {} : { field }),
        hint: HC,
      },
    ]);
  });
});

describe("stage 4: the first fault in the S3 order (P-5)", () => {
  it.each([
    [
      "a repeated instrument with a bad close: the instrument",
      text([close("ETF-WORLD", "1"), close("ETF-WORLD", "0")], []),
      "closes[1].instrument",
    ],
    [
      "a root unknown key before closes: closes first",
      `extra: 1\n${stringifyBook({ closes: [close("ETF-WORLD", "0")], fx: [] })}`,
      "closes[0].close",
    ],
    [
      "a repeated pair with a bad rate: the pair",
      text([], [rate("USD", "1"), rate("USD", "0")]),
      "fx[1]",
    ],
    [
      "a bad close before a bad rate: the close",
      text([close("ETF-WORLD", "0")], [rate("usd", "1")]),
      "closes[0].close",
    ],
  ])("%s", (_, content, field) => {
    const root = book();
    put(root, NEW, content);
    const errors = errorsOf(check(root, [NEW]));
    expect(errors).toHaveLength(1);
    expect(errors[0]?.field).toBe(field);
  });
});

describe("stage 5: the master fault", () => {
  it("two valid prices paths and a master that does not parse: 1 error at instruments.yaml, sorted by file", () => {
    const root = book();
    put(root, "instruments.yaml", "[ not yaml\n");
    put(root, FILE, text([close("ETF-WORLD", "1")], []));
    put(root, NEW, text([close("ETF-WORLD", "2")], []));
    const paths = ["z.txt", "a.txt", FILE, NEW];
    const errors = errorsOf(check(root, paths));
    expect(errors.map((e) => [e.code, e.file])).toEqual([
      ["NOT_ADOPTABLE", "a.txt"],
      ["FILE_MODIFIED", "instruments.yaml"],
      ["NOT_ADOPTABLE", "z.txt"],
    ]);
    expect(errors[1]?.message).toBe("the instrument master is not valid YAML");
  });

  it("instruments.yaml also an argv path: only its own row", () => {
    const root = book();
    put(root, "instruments.yaml", "[ not yaml\n");
    put(root, NEW, text([close("ETF-WORLD", "2")], []));
    const findings = [
      finding("FILE_MODIFIED", "instruments.yaml"),
      finding("FILE_UNTRACKED", NEW),
    ];
    expect(errorsOf(check(root, ["instruments.yaml", NEW], findings))).toEqual([
      row("instruments.yaml", ADOPT_ROWS.master),
    ]);
  });

  it("D-086-1 option A: a pending finding at instruments.yaml is the master fault, as doctor gives it, without internal fields", () => {
    const root = book();
    put(root, NEW, text([close("ETF-WORLD", "2")], []));
    const pending: Finding = {
      code: "FILE_MODIFIED",
      message: "the file differs from its ledger entry",
      file: "instruments.yaml",
      hint: "restore it from git; ledger adopt cannot record a change to this file",
      blocking: true,
      raw: Buffer.from("x"),
    };
    expect(
      errorsOf(check(root, [NEW], [pending, finding("FILE_UNTRACKED", NEW)])),
    ).toEqual([
      {
        code: "FILE_MODIFIED",
        message: "the file differs from its ledger entry",
        file: "instruments.yaml",
        hint: "restore it from git; ledger adopt cannot record a change to this file",
      },
    ]);
  });

  it("an FX-only file skips stage 5: accepted with the master finding pending", () => {
    const root = book();
    const bytes = text([], [rate("USD", "0.9")]);
    put(root, NEW, bytes);
    const got = check(
      root,
      [NEW],
      [
        finding("FILE_MISSING", "instruments.yaml"),
        finding("FILE_UNTRACKED", NEW),
      ],
    );
    expect(got.ok).toBe(true);
    expect(got.ok ? [...got.changes.keys()] : []).toEqual([NEW]);
  });
});

describe("stages 6 and 7: the recorded entries and additions only", () => {
  const RECORDED = text([close("ETF-WORLD", "101.25")], [rate("USD", "0.9")]);

  /** A book with FILE recorded and committed, then `edit` written by hand. */
  function edited(edit: string, recorded = RECORDED) {
    const root = book();
    testWrite(root, { [FILE]: recorded });
    put(root, FILE, edit);
    const findings = [finding("FILE_MODIFIED", FILE)];
    const hashes = new Map([[FILE, bareSha256(recorded)]]);
    return { root, findings, hashes };
  }

  it("a modified path with an empty recorded map fails closed", () => {
    const { root, findings } = edited(
      text(
        [close("ETF-WORLD", "101.25")],
        [rate("USD", "0.9"), rate("GBP", "1.1")],
      ),
    );
    expect(errorsOf(check(root, [FILE], findings))).toEqual([
      row(FILE, PRICES_ROWS.notRecorded),
    ]);
  });

  it("P-2: HEAD's blob has the ledgered hash but is not valid YAML: fails closed, never PRICE_CONFLICT", () => {
    const broken = "closes: [\n";
    const { root, findings, hashes } = edited(
      text([close("ETF-WORLD", "101.25")], [rate("USD", "0.9")]),
      broken,
    );
    expect(
      errorsOf(check(root, [FILE], findings, { recorded: hashes })),
    ).toEqual([row(FILE, PRICES_ROWS.notRecorded)]);
  });

  it("a recorded rate changed: PRICE_CONFLICT", () => {
    const { root, findings, hashes } = edited(
      text([close("ETF-WORLD", "101.25")], [rate("USD", "0.91")]),
    );
    expect(
      errorsOf(check(root, [FILE], findings, { recorded: hashes })),
    ).toEqual([
      {
        code: "PRICE_CONFLICT",
        file: FILE,
        ...PRICES_ROWS.conflict,
      },
    ]);
  });

  it("a rate added, every recorded entry unchanged: accepted with the bytes on disk", () => {
    const edit = text(
      [close("ETF-WORLD", "101.25")],
      [rate("GBP", "1.1"), rate("USD", "0.9")],
    );
    const { root, findings, hashes } = edited(edit);
    const got = check(root, [FILE], findings, { recorded: hashes });
    expect(got.ok).toBe(true);
    expect(
      got.ok ? Buffer.from(got.changes.get(FILE) ?? []).toString() : "",
    ).toBe(edit);
    expect(got.ok ? got.items : []).toEqual([
      { kind: "adopt", id: `${FILE}@sha256:${bareSha256(edit)}` },
    ]);
  });

  it("HEAD's blob over the bound fails closed", () => {
    const { root, findings, hashes } = edited(
      `{closes: [{instrument: ETF-WORLD, close: "101.25", currency: EUR, source: manual}], fx: [{base: USD, quote: EUR, rate: "0.9", source: manual}]}\n`,
    );
    const n = Buffer.byteLength(RECORDED) - 1;
    // One bound covers both reads: the disk file fits, HEAD's blob does not.
    expect(statSync(path.join(root, FILE)).size).toBeLessThanOrEqual(n);
    expect(
      errorsOf(
        check(root, [FILE], findings, { recorded: hashes, maxBytes: n }),
      ),
    ).toEqual([row(FILE, PRICES_ROWS.notRecorded)]);
  });
});
