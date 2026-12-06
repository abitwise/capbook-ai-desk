// CAP-017 T6: `positions import` rules through run() with DEFAULT_COMMANDS:
// criteria 31 to 35, the 0-byte file, the B5 warning order and the B7 `field`
// values (Tech Lead plan f5ca42ca). Every refusal asserts the NFR-10 compare.
// Every run passes --as-of (NFR-01). Synthetic data only.
import {
  appendFileSync,
  readdirSync,
  readFileSync,
  writeFileSync,
} from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { readLedger } from "../../src/core/book/ledger.js";
import { parseBook } from "../../src/core/model/yaml.js";
import {
  apply,
  brief,
  cash,
  csv,
  dryRun,
  entry,
  HEADER,
  headId,
  importArgv,
  importBook,
  inputFile,
  pos,
  runIn,
  state,
  type Envelope,
} from "../helpers/import-book.js";

async function refused(
  root: string,
  run: () => Promise<{ code: number; body?: Envelope }>,
) {
  const before = state(root);
  const r = await run();
  expect(r.code).toBe(2);
  expect(state(root)).toEqual(before);
  return r.body as Envelope;
}

const at = (d: string) => ["--as-of", d];

/** The stored head version, parsed. */
function headVersion(root: string): Record<string, unknown> {
  const id = String(headId(root));
  const file = readdirSync(path.join(root, "positions")).find((n) =>
    n.endsWith(`-${id.slice(7, 23)}.yaml`),
  );
  const parsed = parseBook(
    readFileSync(path.join(root, "positions", String(file)), "utf8"),
  );
  if (!parsed.ok) throw new Error("not YAML");
  return parsed.value as Record<string, unknown>;
}

/** Rows and accounts entry of one account in a parsed version. */
function accountOf(v: Record<string, unknown>, account: string) {
  const mine = (r: { account: string }) => r.account === account;
  return {
    entry: (v.accounts as { account: string }[]).filter(mine),
    positions: (v.positions as { account: string }[]).filter(mine),
    cash: (v.cash as { account: string }[]).filter(mine),
  };
}

const A_ROWS = csv(
  pos("A", { isin: "ZZ0TEST00011" }),
  pos("A", { symbol: "EMKT" }, "4", "80.00"),
  cash("A", "100.00"),
);
const B_ROWS = csv(pos("B", { symbol: "BUSD" }, "2", "20.00", "USD"));

/** A at 2026-06-30 (2 positions, 1 cash), then B at 2026-07-15 (top-level as_of). */
async function book31() {
  const root = importBook();
  expect((await apply(root, A_ROWS, "A", ...at("2026-06-30"))).code).toBe(0);
  expect((await apply(root, B_ROWS, "B", ...at("2026-07-15"))).code).toBe(0);
  return root;
}

describe("criterion 31: AS_OF_BEFORE_HEAD against the account's own as_of", () => {
  const changed = csv(pos("A", { isin: "ZZ0TEST00011" }, "99"));

  it("an earlier as-of is exactly 1 AS_OF_BEFORE_HEAD on the dry run and the apply", async () => {
    const root = await book31();
    const d = await refused(root, () =>
      dryRun(root, changed, "A", ...at("2026-06-29")),
    );
    expect(brief(d.errors)).toEqual(["AS_OF_BEFORE_HEAD as-of"]);
    const a = await refused(root, () =>
      apply(root, changed, "A", ...at("2026-06-29")),
    );
    expect(brief(a.errors)).toEqual(["AS_OF_BEFORE_HEAD as-of"]);
    expect(a.data).toEqual({});
  });

  it("row faults with an early as-of give only the row faults", async () => {
    const root = await book31();
    const d = await refused(root, () =>
      dryRun(
        root,
        csv(pos("A", { isin: "ZZ0TEST00011" }, "abc")),
        "A",
        ...at("2026-06-29"),
      ),
    );
    expect(brief(d.errors)).toEqual(["DECIMAL_INVALID 2 quantity"]);
  });

  it("an equal as-of passes and the apply writes one new version", async () => {
    const root = await book31();
    const d = await dryRun(root, changed, "A", ...at("2026-06-30"));
    expect(d.code).toBe(0);
    expect(d.body.errors).toEqual([]);
    const before = readLedger(root).length;
    expect((await apply(root, changed, "A", ...at("2026-06-30"))).code).toBe(0);
    expect(readLedger(root)).toHaveLength(before + 1);
  });

  it("a later as-of before B's: the diff shows A's as_of only, and B is carried byte-identical", async () => {
    const root = await book31();
    const parent = headVersion(root);
    const d = await dryRun(root, changed, "A", ...at("2026-07-01"));
    expect(d.code).toBe(0);
    const diff = d.body.data.diff as {
      accounts: { added: unknown[]; removed: unknown[]; changed: unknown[] };
    };
    expect(diff.accounts).toEqual({
      added: [],
      removed: [],
      changed: [
        {
          account: "A",
          from: { account: "A", as_of: "2026-06-30" },
          to: { account: "A", as_of: "2026-07-01" },
        },
      ],
    });
    expect(JSON.stringify(diff)).not.toContain('"B"');
    expect((await apply(root, changed, "A", ...at("2026-07-01"))).code).toBe(0);
    const child = headVersion(root);
    expect(accountOf(child, "B")).toEqual(accountOf(parent, "B"));
    expect(accountOf(child, "B").entry).toEqual([
      { account: "B", as_of: "2026-07-15" },
    ]);
    expect(child.as_of).toBe("2026-07-01");
  });
});

describe("criterion 32: rows with more than one identifier", () => {
  const MASTER = [
    entry("INS-I", "ZZ0TESTI0001", "S2"),
    entry("INS-J", "ZZ0TESTJ0002", "SJ"),
    entry("INS-K", undefined, "SK"),
    entry("INS-L", "ZZ0TESTL0003", "SL"),
    entry("INS-I2", undefined, "S2"),
  ];
  const NEW = "ZZ9TESTN0009";
  const HINT_CELL =
    "add the instrument with the add command, or change the instrument cell to an id in the instrument master and run the retry command";
  const HINT_DISAGREE =
    "the row's identifiers name different instruments in the instrument master; correct the row or the instrument master and run the retry command";
  const HINT_AMBIGUOUS =
    "the identifier matches more than one instrument in the instrument master; bind it to one with the map command, then run the retry command";
  type Ids = { instrument?: string; isin?: string; symbol?: string };
  const cases: [string, Ids, string, string | null, string | null][] = [
    // case, row, outcome (reason or mapped id), map kind, hint
    [
      "a",
      { instrument: "INS-X", isin: "ZZ0TESTI0001" },
      "NOT_IN_MASTER",
      null,
      HINT_CELL,
    ],
    [
      "b",
      { instrument: "INS-I", isin: "ZZ0TESTJ0002" },
      "IDENTIFIERS_DISAGREE",
      null,
      HINT_DISAGREE,
    ],
    ["c", { isin: NEW, symbol: "SK" }, "INS-K", null, null],
    [
      "d",
      { isin: NEW, symbol: "SL" },
      "IDENTIFIERS_DISAGREE",
      null,
      HINT_DISAGREE,
    ],
    [
      "e",
      { isin: "ZZ0TESTI0001", symbol: "SJ" },
      "IDENTIFIERS_DISAGREE",
      null,
      HINT_DISAGREE,
    ],
    ["f", { isin: "ZZ0TESTI0001", symbol: "S2" }, "INS-I", null, null],
    ["g", { isin: "ZZ0TESTI0001", symbol: "NOWHERE" }, "INS-I", null, null],
    [
      "h",
      { isin: NEW, symbol: "S2" },
      "AMBIGUOUS_SYMBOL",
      "symbol",
      HINT_AMBIGUOUS,
    ],
    ["i", { instrument: "INS-i" }, "NOT_IN_MASTER", null, HINT_CELL],
  ];

  it.each(cases)("case %s", async (_, ids, outcome, kind, hint) => {
    const root = importBook(MASTER);
    const before = state(root);
    const d = await dryRun(root, csv(pos("A", ids)));
    expect(state(root)).toEqual(before);
    const cells = Object.values(ids);
    for (const p of [...d.body.errors, ...d.body.warnings]) {
      for (const cell of cells) {
        expect(p.message).not.toContain(cell);
        expect(p.hint ?? "").not.toContain(cell);
      }
    }
    if (outcome.startsWith("INS-")) {
      expect(d.code).toBe(0);
      expect(
        (d.body.data.positions as { instrument: string }[]).map(
          (r) => r.instrument,
        ),
      ).toEqual([outcome]);
      return;
    }
    expect(d.code).toBe(2);
    expect(brief(d.body.errors)).toEqual(["ROW_UNMAPPED 2 instrument"]);
    expect(d.body.errors[0]?.hint).toBe(hint);
    const unmapped = d.body.data.unmapped as Record<string, unknown>[];
    expect(unmapped).toHaveLength(1);
    expect(unmapped[0]?.reason).toBe(outcome);
    expect(typeof unmapped[0]?.add_command).toBe("string");
    if (kind === null) expect(unmapped[0]?.map_command).toBeNull();
    else expect(unmapped[0]?.map_command).toContain(`'--map=${kind}:`);
  });
});

describe("G-2: a repeated master id (ADR-0014 step 2, cap-017-arch2)", () => {
  const HINT_ID =
    "the instrument master holds more than one entry with the id this row maps to; restore the instrument master from git and run the retry command";

  /** The default master plus an unledgered second ETF-WORLD entry in USD. */
  function twinBook() {
    const root = importBook();
    appendFileSync(
      path.join(root, "instruments.yaml"),
      "- id: ETF-WORLD\n  name: Twin\n  type: etf\n  currency: USD\n  isin: ZZ0TEST00094\n  symbol: WRLDU\n",
    );
    return root;
  }

  it.each([
    ["the instrument cell", { instrument: "ETF-WORLD" }, "EUR"],
    ["the isin", { isin: "ZZ0TEST00094" }, "USD"],
    ["the symbol", { symbol: "WRLDU" }, "USD"],
  ])(
    "by %s: ROW_UNMAPPED AMBIGUOUS_ID, map_command null, the fixed hint, OUT_OF_BAND_PENDING, book unchanged",
    async (_, ids, currency) => {
      const root = twinBook();
      const body = await refused(root, () =>
        dryRun(root, csv(pos("A", ids, "1", "1.00", currency))),
      );
      expect(body.errors.map((e) => [e.code, e.line, e.hint])).toEqual([
        ["ROW_UNMAPPED", 2, HINT_ID],
      ]);
      const [u] = body.data.unmapped as Record<string, unknown>[];
      expect(u?.reason).toBe("AMBIGUOUS_ID");
      expect(u?.map_command).toBeNull();
      expect(typeof u?.add_command).toBe("string");
      expect(body.warnings.map((w) => w.code)).toContain("OUT_OF_BAND_PENDING");
    },
  );

  it("a row on a unique id in the same book still maps; the apply is refused by the scan before the row check", async () => {
    const root = twinBook();
    const file = csv(pos("A", { isin: "ZZ0TEST00029" }));
    const before = state(root);
    const d = await dryRun(root, file);
    expect(d.code).toBe(0);
    expect(d.body.errors).toEqual([]);
    expect(d.body.warnings.map((w) => w.code)).toContain("OUT_OF_BAND_PENDING");
    expect(state(root)).toEqual(before);
    const a = await refused(root, () =>
      apply(root, csv(pos("A", { instrument: "ETF-WORLD" }))),
    );
    expect(a.errors.length).toBeGreaterThan(0);
    expect(a.errors.map((e) => e.code)).not.toContain("ROW_UNMAPPED");
    expect(a.data).not.toHaveProperty("unmapped");
    expect(a.warnings.map((w) => w.code)).toContain("OUT_OF_BAND_PENDING");
  });
});

describe("criterion 33: --expect-head forms, from argv", () => {
  const ABSENT = "absent.csv";
  const usage = async (root: string, ...extra: string[]) =>
    refused(root, () =>
      runIn(path.dirname(root), importArgv(root, ABSENT, "A", ...extra)),
    );

  it("on a dry run any non-empty value is exactly 1 FLAG_NOT_APPLICABLE; no file is opened", async () => {
    const root = importBook();
    expect((await apply(root, A_ROWS)).code).toBe(0);
    for (const value of [String(headId(root)), "none"]) {
      const body = await usage(root, "--dry-run", "--expect-head", value);
      expect(brief(body.errors)).toEqual(["FLAG_NOT_APPLICABLE expect-head"]);
    }
  });

  it("on the apply a malformed value is exactly 1 FLAG_VALUE_INVALID", async () => {
    const root = importBook();
    expect((await apply(root, A_ROWS)).code).toBe(0);
    const id = String(headId(root));
    for (const value of [
      id.slice(7, 23),
      `sha256:${id.slice(7).toUpperCase()}`,
      `sha256:${id.slice(7, 70)}`,
      "NONE",
    ]) {
      const body = await usage(
        root,
        "--expect-head",
        value,
        "--approval",
        "ok",
      );
      expect(brief(body.errors)).toEqual(["FLAG_VALUE_INVALID expect-head"]);
    }
  });

  it("an empty value is exactly 1 FLAG_VALUE_INVALID on the dry run and the apply", async () => {
    const root = importBook();
    for (const extra of [["--dry-run"], ["--approval", "ok"]]) {
      const body = await usage(root, ...extra, "--expect-head", "");
      expect(brief(body.errors)).toEqual(["FLAG_VALUE_INVALID expect-head"]);
    }
  });
});

describe("criterion 34: a header-only file", () => {
  const EMPTY = `${HEADER}\n`;

  it("dry run lists A's 3 rows as removed and A's as_of changed; the apply keeps A with no rows and B as it was", async () => {
    const root = await book31();
    const parent = headVersion(root);
    const d = await dryRun(root, EMPTY, "A", ...at("2026-07-01"));
    expect(d.code).toBe(0);
    expect(d.body.errors).toEqual([]);
    expect(d.body.warnings).toEqual([]);
    const diff = d.body.data.diff as Record<
      string,
      { added: unknown[]; removed: { account: string }[]; changed: unknown[] }
    >;
    expect(diff.positions?.removed.map((r) => r.account)).toEqual(["A", "A"]);
    expect(diff.cash?.removed.map((r) => r.account)).toEqual(["A"]);
    expect(diff.positions?.added).toEqual([]);
    expect(diff.accounts?.changed).toHaveLength(1);
    expect(JSON.stringify(diff)).not.toContain('"B"');
    const a = await apply(root, EMPTY, "A", ...at("2026-07-01"));
    expect(a.code).toBe(0);
    const child = headVersion(root);
    expect(accountOf(child, "A")).toEqual({
      entry: [{ account: "A", as_of: "2026-07-01" }],
      positions: [],
      cash: [],
    });
    expect(accountOf(child, "B")).toEqual(accountOf(parent, "B"));
    const imports = readdirSync(path.join(root, "imports")).filter((n) =>
      n.endsWith(".csv"),
    );
    expect(imports).toHaveLength(3);
  });

  it("a head without A gets A with no rows; A with no rows at the same as-of is NO_CHANGE", async () => {
    const root = importBook();
    expect((await apply(root, B_ROWS, "B", ...at("2026-07-01"))).code).toBe(0);
    expect((await apply(root, EMPTY, "A", ...at("2026-07-01"))).code).toBe(0);
    expect(accountOf(headVersion(root), "A")).toEqual({
      entry: [{ account: "A", as_of: "2026-07-01" }],
      positions: [],
      cash: [],
    });
    const before = state(root);
    const again = await apply(root, EMPTY, "A", ...at("2026-07-01"));
    expect(again.code).toBe(0);
    expect(again.body.warnings.map((w) => w.code)).toEqual(["NO_CHANGE"]);
    expect(state(root)).toEqual(before);
  });
});

describe("criterion 35: a book file the import reads cannot be read", () => {
  const NO_ROW_KEYS = (data: Record<string, unknown>) => {
    for (const key of ["errors_total", "unmapped", "retry_command"]) {
      expect(Object.hasOwn(data, key)).toBe(false);
    }
  };

  it("a master that is not YAML: the dry run's only error is FILE_MODIFIED, position or cash-only rows; the apply is refused by the scan", async () => {
    const root = importBook();
    expect((await apply(root, A_ROWS)).code).toBe(0);
    writeFileSync(path.join(root, "instruments.yaml"), "[unclosed\n");
    for (const file of [A_ROWS, csv(cash("A", "1.00"))]) {
      const body = await refused(root, () => dryRun(root, file));
      expect(body.errors.map((e) => `${e.code} ${e.file}`)).toEqual([
        "FILE_MODIFIED instruments.yaml",
      ]);
      expect(body.warnings.map((w) => w.code)).toContain("OUT_OF_BAND_PENDING");
      NO_ROW_KEYS(body.data);
    }
    const a = await refused(root, () => apply(root, A_ROWS));
    expect(a.warnings.map((w) => w.code)).toContain("OUT_OF_BAND_PENDING");
    NO_ROW_KEYS(a.data);
  });

  it("a head version that is not YAML: the dry run's only error is the head reader's FILE_*; the apply is refused by the scan", async () => {
    const root = importBook();
    expect((await apply(root, A_ROWS)).code).toBe(0);
    const id = String(headId(root));
    const file = readdirSync(path.join(root, "positions")).find((n) =>
      n.includes(id.slice(7, 23)),
    );
    writeFileSync(path.join(root, "positions", String(file)), "[unclosed\n");
    const body = await refused(root, () => dryRun(root, A_ROWS));
    expect(body.errors).toHaveLength(1);
    expect(body.errors[0]?.code).toMatch(/^FILE_(MODIFIED|MISSING)$/);
    NO_ROW_KEYS(body.data);
    const a = await refused(root, () => apply(root, A_ROWS));
    expect(a.warnings.map((w) => w.code)).toContain("OUT_OF_BAND_PENDING");
  });
});

describe("the 0-byte file", () => {
  it("is one CSV_MALFORMED on line 1 with the row-check data keys", async () => {
    const root = importBook();
    const body = await refused(root, () => dryRun(root, ""));
    expect(body.errors).toEqual([
      {
        code: "CSV_MALFORMED",
        message: "the file is empty: no header row",
        file: "import.csv",
        line: 1,
      },
    ]);
    expect(body.data).toEqual({
      errors_total: 1,
      unmapped: [],
      retry_command:
        "capdesk positions import import.csv '--account=A' '--as-of=2026-11-27' --dry-run",
    });
  });
});

describe("B5: warning order", () => {
  const FILE = csv(pos("A", { symbol: "WRLD" }), cash("A", "-250.00"));

  it("NO_CHANGE with a negative cash row gives [CASH_NEGATIVE, NO_CHANGE] on the dry run and the apply", async () => {
    const root = importBook();
    expect((await apply(root, FILE)).code).toBe(0);
    const d = await dryRun(root, FILE);
    expect(d.body.warnings.map((w) => w.code)).toEqual([
      "CASH_NEGATIVE",
      "NO_CHANGE",
    ]);
    const a = await apply(root, FILE);
    expect(a.code).toBe(0);
    expect(a.body.warnings.map((w) => w.code)).toEqual([
      "CASH_NEGATIVE",
      "NO_CHANGE",
    ]);
  });

  it("with an out-of-band edit the dry run gives [OUT_OF_BAND_PENDING, CASH_NEGATIVE, NO_CHANGE]", async () => {
    const root = importBook();
    expect((await apply(root, FILE)).code).toBe(0);
    writeFileSync(path.join(root, ".gitattributes"), "* -text\n# edited\n");
    const d = await dryRun(root, FILE);
    expect(d.code).toBe(0);
    expect(d.body.warnings.map((w) => w.code)).toEqual([
      "OUT_OF_BAND_PENDING",
      "CASH_NEGATIVE",
      "NO_CHANGE",
    ]);
  });

  it("AS_OF_BEFORE_HEAD with a negative cash row carries no CASH_NEGATIVE", async () => {
    const root = importBook();
    expect((await apply(root, FILE, "A", ...at("2026-11-27"))).code).toBe(0);
    const body = await refused(root, () =>
      dryRun(root, FILE, "A", ...at("2026-11-26")),
    );
    expect(brief(body.errors)).toEqual(["AS_OF_BEFORE_HEAD as-of"]);
    expect(body.warnings).toEqual([]);
  });
});

describe("B7: field values and the holdings step on one row", () => {
  it("a row gets CURRENCY_MISMATCH then ROW_DUPLICATE; the first row of a key is the earliest, even with a currency fault", async () => {
    const root = importBook();
    const body = await refused(root, () =>
      dryRun(
        root,
        csv(
          pos("A", { symbol: "WRLD" }, "1", "1", "USD"),
          pos("A", { isin: "ZZ0TEST00011" }),
          pos("A", { isin: "ZZ0TEST00011" }, "2", "2", "USD"),
          pos("A", { symbol: "WRLD" }),
        ),
      ),
    );
    expect(brief(body.errors)).toEqual([
      "CURRENCY_MISMATCH 2 currency",
      "ROW_DUPLICATE 3 instrument",
      "CURRENCY_MISMATCH 4 currency",
      "ROW_DUPLICATE 4 instrument",
      "ROW_DUPLICATE 5 instrument",
    ]);
    expect(
      body.errors
        .filter((e) => e.code === "ROW_DUPLICATE")
        .map((e) => e.message),
    ).toEqual([
      "same holding as line 2",
      "same holding as line 2",
      "same holding as line 2",
    ]);
    expect(body.errors.find((e) => e.code === "ROW_DUPLICATE")?.hint).toBe(
      "keep one row per holding; rows are never summed",
    );
  });

  it("text mode with an unmapped row prints only labelled lines after the problem lines", async () => {
    const root = importBook();
    const f = inputFile(csv(pos("A", { isin: "ZZ9UNKNOWN01" })));
    const r = await runIn(
      f.cwd,
      importArgv(root, f.name, "A", "--dry-run"),
      false,
    );
    expect(r.code).toBe(2);
    for (const line of r.stderr.split("\n").slice(0, -1)) {
      expect(line).toMatch(/^(capdesk: [A-Z_]+: | {2}[a-z]+: )/);
    }
  });
});
