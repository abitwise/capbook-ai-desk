// CAP-017 T5: `capdesk positions import` through run() with DEFAULT_COMMANDS,
// criteria 1 to 15, 23 (CLI half), 24, 25, 26 and 30, plus the docs cells. Every
// refusal asserts the NFR-10 compare (file hashes, HEAD, commits and the ledger).
// Escape-set members are written as \u{...} only (CAP-058). Synthetic data only.
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { run } from "../../src/cli/main.js";
import { readLedger } from "../../src/core/book/ledger.js";
import { inEscapeSet } from "../../src/core/model/escape.js";
import { parseBook } from "../../src/core/model/yaml.js";
import { tempDir } from "../helpers/book.js";
import {
  apply,
  AS_OF,
  brief,
  cash,
  csv,
  dryRun,
  entry,
  headId,
  importArgv,
  importBook,
  inputFile,
  ioAt,
  MASTER,
  pos,
  runIn,
  state,
  type Envelope,
} from "../helpers/import-book.js";

const ADD =
  "capdesk instruments set .capdesk/scratch/instruments-add.yaml --dry-run";
const HINT_CELL =
  "add the instrument with the add command, or change the instrument cell to an id in the instrument master and run the retry command";
const UNKNOWN_ISIN = "ZZ9UNKNOWN01";
const sha256Hex = (b: Uint8Array) =>
  createHash("sha256").update(b).digest("hex");

/** A file's rows for A: ETF-WORLD by ISIN and EUR cash. */
const BASE_A = csv(pos("A", { isin: "ZZ0TEST00011" }), cash("A", "100.00"));
const BASE_B = csv(
  pos("B", { symbol: "EMKT" }, "7", "700.00"),
  cash("B", "5.00"),
);

/** A book with a head holding A and B. */
async function bookAB() {
  const root = importBook();
  expect((await apply(root, BASE_A, "A")).code).toBe(0);
  expect((await apply(root, BASE_B, "B")).code).toBe(0);
  return root;
}

/** A refused run: exit 2 and the book byte-identical. */
async function refused(
  root: string,
  run: () => Promise<{ code: number; body: Envelope }>,
) {
  const before = state(root);
  const r = await run();
  expect(r.code).toBe(2);
  expect(state(root)).toEqual(before);
  return r.body;
}

const draftOf = (u: Record<string, unknown>) =>
  parseBook(String(u.instrument_draft));

describe("criteria 1 and 2: one unmapped row, apply and dry run", () => {
  const file = csv(pos("A", { isin: UNKNOWN_ISIN }));

  it("criterion 1: the apply exits 2 with ROW_UNMAPPED, the full unmapped entry and the retry command", async () => {
    const root = await bookAB();
    const body = await refused(root, () => apply(root, file));
    expect(brief(body.errors)).toEqual(["ROW_UNMAPPED 2 instrument"]);
    expect(body.errors[0]?.file).toBe("import.csv");
    const [u] = body.data.unmapped as Record<string, unknown>[];
    expect(u).toEqual({
      line: 2,
      account: "A",
      identifiers: { isin: UNKNOWN_ISIN },
      currency: "EUR",
      reason: "NOT_IN_MASTER",
      instrument_draft: expect.any(String) as string,
      add_command: ADD,
      map_command: `capdesk positions import import.csv '--account=A' '--as-of=${AS_OF}' '--map=isin:${UNKNOWN_ISIN}=<instrument-id>' --dry-run`,
    });
    const draft = draftOf(u ?? {});
    expect(draft).toEqual({
      ok: true,
      value: [
        {
          id: null,
          name: null,
          type: null,
          currency: "EUR",
          sleeve: null,
          isin: UNKNOWN_ISIN,
        },
      ],
    });
    expect(body.data.retry_command).toBe(
      `capdesk positions import import.csv '--account=A' '--as-of=${AS_OF}' --dry-run`,
    );
    expect(body.data.errors_total).toBe(1);
  });

  it("criterion 1: an instrument-only row has map_command null, the fixed hint, and no map line in text mode", async () => {
    const root = importBook();
    const only = csv(pos("A", { instrument: "NOT-THERE" }));
    const body = await refused(root, () => dryRun(root, only));
    expect(brief(body.errors)).toEqual(["ROW_UNMAPPED 2 instrument"]);
    expect(body.errors[0]?.hint).toBe(HINT_CELL);
    const [u] = body.data.unmapped as Record<string, unknown>[];
    expect(u?.identifiers).toEqual({ instrument: "NOT-THERE" });
    expect(u?.reason).toBe("NOT_IN_MASTER");
    expect(u?.add_command).toBe(ADD);
    expect(u && "map_command" in u).toBe(true);
    expect(u?.map_command).toBeNull();
    const f = inputFile(only);
    const text = await runIn(
      f.cwd,
      importArgv(root, f.name, "A", "--dry-run"),
      false,
    );
    expect(text.code).toBe(2);
    expect(text.stderr).toContain("  unmapped: line 2, reason NOT_IN_MASTER\n");
    expect(text.stderr).toContain('  instrument: "NOT-THERE"\n');
    expect(text.stderr).not.toContain("  map: ");
  });

  it("criterion 2: the dry run gives the same errors and unmapped entries as the apply", async () => {
    const root = await bookAB();
    const a = await refused(root, () => apply(root, file));
    const d = await refused(root, () => dryRun(root, file));
    expect(d.errors).toEqual(a.errors);
    expect(d.data.unmapped).toEqual(a.data.unmapped);
  });
});

describe("criterion 3: a scoped apply", () => {
  it("replaces A's rows, keeps B byte-identical, stores the raw file once and records the approval", async () => {
    const root = await bookAB();
    const parentFile = readdirSync(path.join(root, "positions")).sort().at(-1);
    const parent = readFileSync(
      path.join(root, "positions", parentFile ?? ""),
      "utf8",
    );
    const file = csv(
      pos("A", { symbol: "EMKT" }, "3", "90.00"),
      cash("A", "12.00", "USD"),
    );
    const dry = await dryRun(root, file, "A", "--as-of", "2026-11-28");
    expect(dry.code).toBe(0);
    const before = readLedger(root).length;
    const f = inputFile(file);
    const r = await runIn(
      f.cwd,
      importArgv(
        root,
        f.name,
        "A",
        "--as-of",
        "2026-11-28",
        "--expect-head",
        String(dry.body.data.head),
        "--approval",
        "go ahead",
      ),
    );
    expect(r.code).toBe(0);
    const id = String(r.body?.data.id);
    expect(id).toBe(dry.body.data.id);
    const stored = readFileSync(
      path.join(root, String(r.body?.data.file)),
      "utf8",
    );
    const v = parseBook(stored);
    if (!v.ok) throw new Error("not YAML");
    const version = v.value as Record<string, unknown>;
    const raw = readFileSync(f.abs);
    expect(version.as_of).toBe("2026-11-28");
    expect(version.origin).toEqual({
      kind: "import",
      account: "A",
      file: `sha256:${sha256Hex(raw)}`,
      format: "csv",
      source: "generic",
    });
    expect(version.positions).toEqual([
      {
        account: "A",
        instrument: "ETF-EM",
        quantity: "3",
        cost_basis: "90.00",
        currency: "EUR",
      },
      {
        account: "B",
        instrument: "ETF-EM",
        quantity: "7",
        cost_basis: "700.00",
        currency: "EUR",
      },
    ]);
    expect(version.cash).toEqual([
      { account: "A", currency: "USD", amount: "12.00" },
      { account: "B", currency: "EUR", amount: "5.00" },
    ]);
    // B's entries are the parent's entries, byte for byte.
    // Each list item: its `  - ` line and the deeper lines under it.
    const bBlocks = (t: string) =>
      (t.match(/^ {2}- .*\n(?: {4}.*\n)*/gm) ?? []).filter((b) =>
        b.startsWith('  - "account": "B"\n'),
      );
    expect(bBlocks(stored)).toHaveLength(3);
    expect(bBlocks(stored)).toEqual(bBlocks(parent));
    const imports = readdirSync(path.join(root, "imports")).filter((n) =>
      n.endsWith(".csv"),
    );
    expect(imports).toContain(`${sha256Hex(raw).slice(0, 16)}.csv`);
    expect(
      readFileSync(
        path.join(root, "imports", `${sha256Hex(raw).slice(0, 16)}.csv`),
      ),
    ).toEqual(raw);
    const entries = readLedger(root);
    expect(entries).toHaveLength(before + 1);
    expect(entries.at(-1)?.approval).toEqual({
      instruction: "go ahead",
      items: [{ kind: "positions", id }],
      mode: "chat",
    });
  });
});

describe("criterion 4: HEAD_MOVED", () => {
  it("an apply with the old head after the head moved exits 2 and changes nothing", async () => {
    const root = await bookAB();
    const old = headId(root);
    expect(
      (await apply(root, csv(pos("A", { isin: "ZZ0TEST00011" }, "11")))).code,
    ).toBe(0);
    const f = inputFile(BASE_A);
    const body = await refused(root, () =>
      runIn(
        f.cwd,
        importArgv(
          root,
          f.name,
          "A",
          "--expect-head",
          String(old),
          "--approval",
          "ok",
        ),
      ).then((r) => ({ code: r.code, body: r.body as Envelope })),
    );
    expect(brief(body.errors)).toEqual(["HEAD_MOVED expect-head"]);
    expect(body.data).toEqual({});
  });
});

describe("criterion 5: NO_CHANGE", () => {
  it("the same file at the same as-of applies with NO_CHANGE and writes nothing; the dry run gives null id and diff", async () => {
    const root = await bookAB();
    const head = headId(root);
    const before = state(root);
    const r = await apply(root, BASE_A);
    expect(r.code).toBe(0);
    expect(r.body.warnings.map((w) => w.code)).toEqual(["NO_CHANGE"]);
    expect(r.body.data).toEqual({ id: null, file: null });
    expect(state(root)).toEqual(before);
    expect(
      readdirSync(path.join(root, "imports")).filter((n) => n.endsWith(".csv")),
    ).toHaveLength(2);
    const d = await dryRun(root, BASE_A);
    expect(d.code).toBe(0);
    expect(d.body.warnings.map((w) => w.code)).toEqual(["NO_CHANGE"]);
    expect(Object.keys(d.body.data).sort()).toEqual([
      "cash",
      "diff",
      "head",
      "id",
      "positions",
    ]);
    expect(d.body.data.head).toBe(head);
    expect(d.body.data.id).toBeNull();
    expect(d.body.data.diff).toBeNull();
    expect(d.body.data.positions).toEqual([
      {
        account: "A",
        instrument: "ETF-WORLD",
        quantity: "10",
        cost_basis: "1000.00",
        currency: "EUR",
      },
    ]);
    expect(d.body.data.cash).toEqual([
      { account: "A", currency: "EUR", amount: "100.00" },
    ]);
    expect(state(root)).toEqual(before);
  });
});

describe("criterion 6: CURRENCY_MISMATCH", () => {
  it("names the line, field currency and both currencies", async () => {
    const root = importBook();
    const body = await refused(root, () =>
      dryRun(
        root,
        csv(cash("A", "1.00"), pos("A", { symbol: "WRLD" }, "1", "1", "USD")),
      ),
    );
    expect(brief(body.errors)).toEqual(["CURRENCY_MISMATCH 3 currency"]);
    expect(body.errors[0]?.message).toContain("USD");
    expect(body.errors[0]?.message).toContain("EUR");
    expect(body.errors[0]?.file).toBe("import.csv");
  });
});

describe("criterion 7: three failing rows", () => {
  it("lists 2 ROW_UNMAPPED and 1 DECIMAL_INVALID in line order, with 2 unmapped entries", async () => {
    const root = importBook();
    const body = await refused(root, () =>
      dryRun(
        root,
        csv(
          pos("A", { isin: UNKNOWN_ISIN }),
          pos("A", { symbol: "WRLD" }, "abc"),
          pos("A", { symbol: "NOPE" }),
        ),
      ),
    );
    expect(brief(body.errors)).toEqual([
      "ROW_UNMAPPED 2 instrument",
      "DECIMAL_INVALID 3 quantity",
      "ROW_UNMAPPED 4 instrument",
    ]);
    for (const e of body.errors) expect(e.file).toBe("import.csv");
    expect((body.data.unmapped as unknown[]).length).toBe(2);
    expect(body.data.errors_total).toBe(3);
  });
});

describe("criterion 8: AMBIGUOUS_SYMBOL", () => {
  it("a symbol matching 2 instruments, with no resolving ISIN, gives a symbol map command", async () => {
    const root = importBook([
      entry("ETF-ONE", "ZZ0TEST00045", "TWIN"),
      entry("ETF-TWO", "ZZ0TEST00052", "TWIN"),
    ]);
    const body = await refused(root, () =>
      dryRun(root, csv(pos("A", { isin: UNKNOWN_ISIN, symbol: "TWIN" }))),
    );
    const [u] = body.data.unmapped as Record<string, unknown>[];
    expect(u?.reason).toBe("AMBIGUOUS_SYMBOL");
    expect(u?.map_command).toContain("'--map=symbol:TWIN=<instrument-id>'");
  });
});

describe("criterion 9: ROW_DUPLICATE across identifiers", () => {
  it("line 5 duplicates line 2 by symbol, line 7 is unmapped, in line order", async () => {
    const root = importBook();
    const body = await refused(root, () =>
      dryRun(
        root,
        csv(
          pos("A", { isin: "ZZ0TEST00011" }),
          pos("A", { symbol: "EMKT" }),
          cash("A", "1.00"),
          pos("A", { symbol: "WRLD" }),
          pos("A", { isin: "ZZ0TEST00037" }, "1", "1", "USD"),
          pos("A", { symbol: "NOPE" }),
        ),
      ),
    );
    expect(brief(body.errors)).toEqual([
      "ROW_DUPLICATE 5 instrument",
      "ROW_UNMAPPED 7 instrument",
    ]);
    expect(body.errors[0]?.message).toBe("same holding as line 2");
  });
});

describe("criterion 10: duplicate cash and another account", () => {
  it("gives ROW_DUPLICATE for the second EUR cash row and ROW_ACCOUNT_MISMATCH for B", async () => {
    const root = importBook();
    const body = await refused(root, () =>
      dryRun(
        root,
        csv(cash("A", "1.00"), cash("A", "2.00"), cash("B", "3.00")),
      ),
    );
    expect(brief(body.errors)).toEqual([
      "ROW_DUPLICATE 3 currency",
      "ROW_ACCOUNT_MISMATCH 4 account",
    ]);
  });
});

describe("criteria 11 and 12: usage from argv, no file opened", () => {
  const MISSING = "absent.csv";
  const usage = async (root: string, argv: string[]) => {
    const body = await refused(root, () =>
      runIn(tempDir(), argv).then((r) => ({
        code: r.code,
        body: r.body as Envelope,
      })),
    );
    return body;
  };

  it("criterion 11: no --account is exactly 1 FLAG_MISSING; --account '' exactly 1 FLAG_VALUE_INVALID", async () => {
    const root = importBook();
    const a = await usage(root, [
      "positions",
      "import",
      MISSING,
      "--dry-run",
      "--book",
      root,
    ]);
    expect(brief(a.errors)).toEqual(["FLAG_MISSING account"]);
    const b = await usage(root, [
      "positions",
      "import",
      MISSING,
      "--account",
      "",
      "--dry-run",
      "--book",
      root,
    ]);
    expect(brief(b.errors)).toEqual(["FLAG_VALUE_INVALID account"]);
    expect(a.data).toEqual({});
  });

  it("criterion 12: the apply without --expect-head is FLAG_MISSING expect-head; with --account absent too, both", async () => {
    const root = importBook();
    const a = await usage(root, [
      "positions",
      "import",
      MISSING,
      "--account",
      "A",
      "--approval",
      "ok",
      "--book",
      root,
    ]);
    expect(brief(a.errors)).toEqual(["FLAG_MISSING expect-head"]);
    const b = await usage(root, [
      "positions",
      "import",
      MISSING,
      "--approval",
      "ok",
      "--book",
      root,
    ]);
    expect(brief(b.errors)).toEqual([
      "FLAG_MISSING account",
      "FLAG_MISSING expect-head",
    ]);
    const c = await usage(root, [
      "positions",
      "import",
      MISSING,
      "--account",
      "A",
      "--dry-run",
      "--book",
      root,
    ]);
    expect(c.errors.map((e) => e.code)).not.toContain("FLAG_MISSING");
  });
});

describe("criterion 13: the cells step and resolution in one pass", () => {
  it("lists VALUE_INVALID on line 2 and ROW_UNMAPPED on line 5 only", async () => {
    const root = importBook();
    const body = await refused(root, () =>
      dryRun(
        root,
        csv(
          pos("A", { symbol: "WRLD" }, "0"),
          cash("A", "1.00"),
          pos("A", { symbol: "EMKT" }),
          pos("A", { isin: UNKNOWN_ISIN }),
        ),
      ),
    );
    expect(brief(body.errors)).toEqual([
      "VALUE_INVALID 2 quantity",
      "ROW_UNMAPPED 5 instrument",
    ]);
    for (const e of body.errors) expect(e.file).toBe("import.csv");
    expect(
      (body.data.unmapped as { line: number }[]).map((u) => u.line),
    ).toEqual([5]);
  });

  it("a row with a cell fault and an unknown ISIN gets only the cell fault", async () => {
    const root = importBook();
    const body = await refused(root, () =>
      dryRun(
        root,
        csv(
          pos("A", { isin: "ZZ9UNKNOWN99" }, "abc"),
          cash("A", "1.00"),
          pos("A", { symbol: "EMKT" }),
          pos("A", { isin: UNKNOWN_ISIN }),
        ),
      ),
    );
    expect(brief(body.errors)).toEqual([
      "DECIMAL_INVALID 2 quantity",
      "ROW_UNMAPPED 5 instrument",
    ]);
    expect(
      (body.data.unmapped as { line: number }[]).map((u) => u.line),
    ).toEqual([5]);
  });
});

describe("criterion 14: Windows-1252", () => {
  it("a 0xE9 byte before a comma on line 3 is exactly 1 CSV_ENCODING_UNSUPPORTED", async () => {
    const root = importBook();
    const text = csv(cash("A", "1.00"), "A,cash,,,,,,EUR,2.00");
    const bytes = Buffer.from(text, "latin1");
    const at = bytes.lastIndexOf(Buffer.from("A,cash,,,,,,EUR,2.00"));
    const bad = Buffer.concat([
      bytes.subarray(0, at),
      Buffer.from([0x41, 0xe9, 0x2c]),
      bytes.subarray(at + 2),
    ]);
    const body = await refused(root, () => dryRun(root, bad));
    expect(brief(body.errors)).toEqual(["CSV_ENCODING_UNSUPPORTED 3"]);
    expect(body.errors[0]?.file).toBe("import.csv");
    expect(body.errors[0]?.hint).toBe("export the file as UTF-8");
  });
});

describe("criterion 15: CASH_NEGATIVE", () => {
  const file = (amount: string) =>
    csv(
      pos("A", { symbol: "WRLD" }),
      cash("A", amount),
      pos("A", { symbol: "EMKT" }),
    );

  it("a -250.00 cash row warns once on the dry run and the apply, and is stored as written", async () => {
    const root = importBook();
    const before = state(root);
    const d = await dryRun(root, file("-250.00"));
    expect(d.code).toBe(0);
    expect(d.body.warnings).toEqual([
      {
        code: "CASH_NEGATIVE",
        message: "the cash amount is negative for account A in EUR",
        file: "import.csv",
        line: 3,
      },
    ]);
    expect(state(root)).toEqual(before);
    const a = await apply(root, file("-250.00"));
    expect(a.code).toBe(0);
    expect(a.body.warnings).toEqual(d.body.warnings);
    const stored = readFileSync(
      path.join(root, String(a.body.data.file)),
      "utf8",
    );
    expect(stored).toContain('"amount": "-250.00"');
  });

  it.each(["-0", "-0.0", "-0.00"])("%s is not negative", async (amount) => {
    const root = importBook();
    const d = await dryRun(root, file(amount));
    expect(d.code).toBe(0);
    expect(d.body.warnings).toEqual([]);
  });

  it("a refused import carries no CASH_NEGATIVE", async () => {
    const root = importBook();
    const body = await refused(root, () =>
      dryRun(
        root,
        csv(
          pos("A", { symbol: "WRLD" }),
          cash("A", "-250.00"),
          pos("A", { symbol: "NOPE" }),
        ),
      ),
    );
    expect(body.warnings).toEqual([]);
  });
});

describe("criterion 23: POSIX quoting, CLI half", () => {
  const RLO = "\u{202e}";
  const SYMBOL = `a'b $(id);~x${RLO}`;
  const NAME = "o'hara statement.csv";

  /** Runs `command` with capdesk a shell function printing its arguments NUL-separated. */
  const shellArgs = (command: string) =>
    execFileSync(
      "/bin/sh",
      [
        "-c",
        `capdesk() { for a in "$@"; do printf '%s\\0' "$a"; done; }\n${command}`,
      ],
      { encoding: "utf8" },
    )
      .split("\0")
      .slice(0, -1);

  it("each exact command reaches /bin/sh as the arguments the core meant", async () => {
    const root = importBook();
    const f = inputFile(csv(pos("A 1", { symbol: SYMBOL })), NAME);
    const argv = importArgv(root, NAME, "A 1", "--dry-run");
    const first = await runIn(f.cwd, argv);
    expect(first.code).toBe(2);
    const data = first.body?.data as Record<string, unknown>;
    const [u] = data.unmapped as Record<string, string>[];
    const retry = String(data.retry_command);
    expect(retry).toContain("'--account=A 1'");
    expect(u?.map_command).toContain(
      `'--map=symbol:a'\\''b $(id);~x${RLO}=<instrument-id>'`,
    );
    const base = [
      "positions",
      "import",
      NAME,
      "--account=A 1",
      `--as-of=${AS_OF}`,
    ];
    expect(shellArgs(retry)).toEqual([...base, "--dry-run"]);
    expect(shellArgs(String(u?.add_command))).toEqual([
      "instruments",
      "set",
      ".capdesk/scratch/instruments-add.yaml",
      "--dry-run",
    ]);
    expect(shellArgs(String(u?.map_command))).toEqual([
      ...base,
      `--map=symbol:${SYMBOL}=<instrument-id>`,
      "--dry-run",
    ]);
    const second = await runIn(f.cwd, argv);
    expect(second.stdout).toBe(first.stdout);
  });

  it("text mode prints the three commands with the value escape", async () => {
    const root = importBook();
    const f = inputFile(csv(pos("A 1", { symbol: SYMBOL })), NAME);
    const r = await runIn(
      f.cwd,
      importArgv(root, NAME, "A 1", "--dry-run"),
      false,
    );
    expect(r.code).toBe(2);
    expect(r.stderr).toContain(
      `  map: capdesk positions import 'o'\\''hara statement.csv'`,
    );
    expect(r.stderr).toContain("\\u{202e}");
    expect(r.stderr).not.toContain(RLO);
    expect(r.stderr).toContain(`  add: ${ADD}\n`);
    expect(r.stderr).toMatch(/^ {2}retry: capdesk positions import /m);
  });

  // G-1 (ADR-0007 Output, cap-017-arch2): `--<flag>=<value>` and `./` before a
  // dash-leading file, so the command round-trips with flags added to the end.
  /** The core's argv for `command` through /bin/sh, plus `--book` and `--json`. */
  const viaShell = (command: string, root: string) => [
    ...shellArgs(command),
    "--book",
    root,
    "--json",
  ];
  const outcome = (body: Envelope) => ({
    errors: body.errors.map((x) => `${x.code} ${x.line} ${x.field}`),
    reasons: (body.data.unmapped as { reason: string }[]).map((u) => u.reason),
  });

  it.each([
    ["account -A", "-A", "import.csv"],
    ["account --dry-run", "--dry-run", "import.csv"],
    ["file -f.csv", "A", "-f.csv"],
    ["file --", "A", "--"],
  ])(
    "%s: the retry command run through /bin/sh runs the same import, twice, with no double ./",
    async (_, account, name) => {
      const root = importBook();
      const f = inputFile(
        csv(
          pos(account, { isin: UNKNOWN_ISIN }),
          pos(account, { symbol: "WRLD" }),
        ),
        name,
      );
      const argv = [
        "positions",
        "import",
        `--account=${account}`,
        `--as-of=${AS_OF}`,
        "--book",
        root,
        "--dry-run",
        "--json",
        "--",
        name,
      ];
      const before = state(root);
      const first = await run(argv, ioAt(f.cwd));
      const one = JSON.parse(first.stdout) as Envelope;
      expect(first.code).toBe(2);
      expect(outcome(one).reasons).toEqual(["NOT_IN_MASTER"]);
      const retry = String(one.data.retry_command);
      const file = name.startsWith("-") ? `./${name}` : name;
      expect(shellArgs(retry)).toEqual([
        "positions",
        "import",
        file,
        `--account=${account}`,
        `--as-of=${AS_OF}`,
        "--dry-run",
      ]);
      const second = await run(viaShell(retry, root), ioAt(f.cwd));
      const two = JSON.parse(second.stdout) as Envelope;
      expect(second.code).toBe(2);
      expect(outcome(two)).toEqual(outcome(one));
      expect(two.errors[0]?.file).toBe(file);
      expect(two.data.retry_command).toBe(retry);
      const [u] = two.data.unmapped as Record<string, string>[];
      expect(shellArgs(String(u?.map_command))).toEqual([
        "positions",
        "import",
        file,
        `--account=${account}`,
        `--as-of=${AS_OF}`,
        `--map=isin:${UNKNOWN_ISIN}=<instrument-id>`,
        "--dry-run",
      ]);
      expect(state(root)).toEqual(before);
    },
  );
});

describe("criterion 24: YAML escaping of the account id", () => {
  it.each(["NO", "A\u{202e}B"])(
    "account %j is stored exactly, quoted, with no raw escape-set member",
    async (account) => {
      const root = importBook();
      const file = csv(pos(account, { symbol: "WRLD" }));
      const a = await apply(root, file, account);
      expect(a.code).toBe(0);
      const stored = readFileSync(
        path.join(root, String(a.body.data.file)),
        "utf8",
      );
      const parsed = parseBook(stored);
      if (!parsed.ok) throw new Error("not YAML");
      const v = parsed.value as { accounts: { account: string }[] };
      expect(v.accounts.map((x) => x.account)).toEqual([account]);
      expect(
        [...stored].some(
          (c) => inEscapeSet(c.codePointAt(0) ?? 0) && c !== "\n",
        ),
      ).toBe(false);
      if (account === "NO") expect(stored).toContain('"account": "NO"');
      const raw = readFileSync(a.file.abs);
      expect(
        readFileSync(
          path.join(root, "imports", `${sha256Hex(raw).slice(0, 16)}.csv`),
        ),
      ).toEqual(raw);
    },
  );
});

describe("criterion 25: the draft is accepted by instruments set", () => {
  it("a symbol cell NO gives a draft that instruments set --dry-run accepts, symbol the string NO", async () => {
    const root = importBook();
    const d = await dryRun(root, csv(pos("A", { symbol: "NO" })));
    expect(d.code).toBe(2);
    const [u] = d.body.data.unmapped as Record<string, unknown>[];
    const parsed = parseBook(String(u?.instrument_draft));
    if (!parsed.ok) throw new Error("draft is not YAML");
    const [draft] = parsed.value as Record<string, unknown>[];
    expect(draft?.symbol).toBe("NO");
    const filled = [
      {
        ...draft,
        id: "ETF-NO",
        name: "Synthetic NO",
        type: "etf",
        sleeve: "growth",
      },
    ];
    const scratch = path.join(root, ".capdesk/scratch/instruments-add.yaml");
    writeFileSync(scratch, JSON.stringify(filled));
    const r = await runIn(tempDir(), [
      "instruments",
      "set",
      scratch,
      "--dry-run",
      "--book",
      root,
    ]);
    expect(r.code).toBe(0);
    expect(r.body?.data.added).toEqual(["ETF-NO"]);
  });
});

describe("criterion 26: origin carries no free text (Compliance C5)", () => {
  const NAME = "Jane Doe ACC-1 statement.csv";
  const file = csv(pos("A", { symbol: "WRLD" }));

  it.each([
    [[], "generic"],
    [["--source", "broker-x"], "broker-x"],
  ])(
    "with %j the origin is exact and no name or path is stored",
    async (extra, source) => {
      const root = importBook();
      const f = inputFile(file, NAME);
      const before = readLedger(root).length;
      const r = await runIn(
        f.cwd,
        importArgv(
          root,
          path.join(f.cwd, NAME),
          "A",
          "--expect-head",
          "none",
          "--approval",
          "ok",
          ...extra,
        ),
      );
      expect(r.code).toBe(0);
      const stored = readFileSync(
        path.join(root, String(r.body?.data.file)),
        "utf8",
      );
      const v = parseBook(stored);
      if (!v.ok) throw new Error("not YAML");
      expect((v.value as { origin: unknown }).origin).toEqual({
        kind: "import",
        account: "A",
        file: `sha256:${sha256Hex(readFileSync(f.abs))}`,
        format: "csv",
        source,
      });
      const ledgerLines = readFileSync(
        path.join(root, ".capdesk/ledger.jsonl"),
        "utf8",
      ).split("\n");
      const newLine = ledgerLines[before] ?? "";
      for (const text of [
        stored,
        readFileSync(path.join(root, ".capdesk/state.yaml"), "utf8"),
        newLine,
      ]) {
        expect(text).not.toContain("Jane Doe ACC-1 statement");
        expect(text).not.toContain(f.cwd);
      }
    },
  );

  it.each([["Broker-X"], ["jane.doe"], ["-x"], [""], ["a".repeat(65)]])(
    "--source %j is exactly 1 FLAG_VALUE_INVALID field source",
    async (source) => {
      const root = importBook();
      const f = inputFile(file);
      const body = await refused(root, () =>
        runIn(
          f.cwd,
          importArgv(root, f.name, "A", "--dry-run", `--source=${source}`),
        ).then((r) => ({
          code: r.code,
          body: r.body as Envelope,
        })),
      );
      expect(brief(body.errors)).toEqual(["FLAG_VALUE_INVALID source"]);
    },
  );

  it("--source -x as a separate value is exactly 1 FLAG_VALUE_INVALID field source", async () => {
    const root = importBook();
    const f = inputFile(file);
    const body = await refused(root, () =>
      runIn(
        f.cwd,
        importArgv(root, f.name, "A", "--dry-run", "--source", "-x"),
      ).then((r) => ({
        code: r.code,
        body: r.body as Envelope,
      })),
    );
    expect(brief(body.errors)).toEqual(["FLAG_VALUE_INVALID source"]);
  });

  it("--source of exactly 64 a passes, and is in the retry command when given", async () => {
    const root = importBook();
    const d = await dryRun(root, file, "A", "--source", "a".repeat(64));
    expect(d.code).toBe(0);
    const bad = await dryRun(
      root,
      csv(pos("A", { symbol: "NOPE" })),
      "A",
      "--source",
      "broker-x",
    );
    expect(bad.body.data.retry_command).toBe(
      `capdesk positions import import.csv '--account=A' '--source=broker-x' '--as-of=${AS_OF}' --dry-run`,
    );
  });
});

describe("criterion 30: the first import and --expect-head none", () => {
  it("the dry run gives head none; the apply with none writes 0001 with parent null", async () => {
    const root = importBook();
    const d = await dryRun(root, BASE_A);
    expect(d.code).toBe(0);
    expect(d.body.data.head).toBe("none");
    const before = readLedger(root).length;
    const a = await apply(root, BASE_A);
    expect(a.code).toBe(0);
    const id = String(a.body.data.id);
    expect(a.body.data.file).toBe(`positions/0001-${id.slice(7, 23)}.yaml`);
    const v = parseBook(
      readFileSync(path.join(root, String(a.body.data.file)), "utf8"),
    );
    expect(v.ok && (v.value as { parent: unknown }).parent).toBeNull();
    expect(headId(root)).toBe(id);
    expect(readLedger(root)).toHaveLength(before + 1);
  });

  it("none against a head H, and H against no head, are each exactly 1 HEAD_MOVED", async () => {
    const root = await bookAB();
    const h = String(headId(root));
    const f = inputFile(BASE_A);
    const run = (r: string, head: string) => () =>
      runIn(
        f.cwd,
        importArgv(r, f.name, "A", "--expect-head", head, "--approval", "ok"),
      ).then((x) => ({
        code: x.code,
        body: x.body as Envelope,
      }));
    expect(brief((await refused(root, run(root, "none"))).errors)).toEqual([
      "HEAD_MOVED expect-head",
    ]);
    const empty = importBook();
    expect(brief((await refused(empty, run(empty, h))).errors)).toEqual([
      "HEAD_MOVED expect-head",
    ]);
    expect(existsSync(path.join(empty, "positions"))).toBe(true);
  }, 10_000);
});

describe("docs/commands.md cells (criterion 14, T1)", () => {
  const doc = readFileSync(
    new URL("../../docs/commands.md", import.meta.url),
    "utf8",
  );
  const commandsCell = (code: string) => {
    const line = doc.split("\n").find((l) => l.startsWith(`| \`${code}\` `));
    return line?.split("|")[4] ?? "";
  };
  it.each([
    "CASH_NEGATIVE",
    "COLUMN_DUPLICATE",
    "COLUMN_MISSING",
    "COLUMN_UNKNOWN",
    "CSV_ENCODING_UNSUPPORTED",
    "CSV_MALFORMED",
    "CSV_SEPARATOR_UNSUPPORTED",
    "HEAD_MOVED",
    "ROW_UNMAPPED",
    "DECIMAL_INVALID",
    "VALUE_INVALID",
    "VALUE_MISSING",
    "FLAG_NOT_APPLICABLE",
    "FILE_MISSING",
    "FILE_MODIFIED",
    "CURRENCY_MISMATCH",
    "AS_OF_BEFORE_HEAD",
    "ROW_DUPLICATE",
    "ROW_ACCOUNT_MISMATCH",
    "NO_CHANGE",
  ])("%s lists positions import", (code) => {
    expect(commandsCell(code)).toContain("`positions import`");
  });

  it("has a positions import section naming the four reasons", () => {
    const at = doc.indexOf("### `positions import");
    expect(at).toBeGreaterThan(-1);
    const section = doc.slice(at, doc.indexOf("\n## ", at));
    for (const reason of [
      "NOT_IN_MASTER",
      "AMBIGUOUS_ISIN",
      "AMBIGUOUS_SYMBOL",
      "IDENTIFIERS_DISAGREE",
    ]) {
      expect(section).toContain(reason);
    }
  });

  it("keeps the MASTER fixture synthetic: every ISIN starts with ZZ", () => {
    for (const e of MASTER) expect(String(e.isin)).toMatch(/^ZZ/);
  });
});
