// CAP-017 T4: the import core (src/core/positions/import.ts), in-process. The
// unit layer beneath the CLI criteria: identifier resolution (ADR-0014
// cap-017-arch) as a pure function, the row-check stage order with the master
// read placed after the header stage (B6), the 200 cut and its unmapped
// entries, the 64-code-point cut, the per-reason hints and map kinds, the draft,
// expectHead, and AMBIGUOUS_ISIN over an out-of-band master. Synthetic data only.
import { appendFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it, vi } from "vitest";
import type { InstrumentEntry } from "../../../src/core/instruments/master.js";
import {
  expectHead,
  importPositions,
  resolveRows,
  type ImportInput,
} from "../../../src/core/positions/import.js";
import type { CsvRow } from "../../../src/core/positions/rows.js";
import { parseBook } from "../../../src/core/model/yaml.js";
import type { CliResult } from "../../../src/core/result.js";
import { HOST, NOW, snapshot, tempDir } from "../../helpers/book.js";
import { csv, HEADER, importBook, pos } from "../../helpers/import-book.js";

const spy = vi.hoisted(() => ({ master: 0 }));
vi.mock("../../../src/core/instruments/master.js", async (importOriginal) => {
  const real =
    await importOriginal<
      typeof import("../../../src/core/instruments/master.js")
    >();
  return {
    ...real,
    readMaster: (...a: Parameters<typeof real.readMaster>) => {
      spy.master++;
      return real.readMaster(...a);
    },
  };
});

const e = (id: string, isin?: string, symbol?: string): InstrumentEntry => ({
  id,
  name: id,
  type: "etf",
  currency: "EUR",
  ...(isin === undefined ? {} : { isin }),
  ...(symbol === undefined ? {} : { symbol }),
});

const row = (ids: Partial<CsvRow>): CsvRow => ({
  line: 2,
  account: "A",
  type: "position",
  currency: "EUR",
  quantity: "1",
  cost_basis: "1",
  ...ids,
});

describe("resolveRows (ADR-0014, a row with more than one identifier)", () => {
  const I = e("I", "ISIN-I", "S2");
  const J = e("J", "ISIN-J", "SJ");
  const K = e("K", undefined, "SK");
  const L = e("L", "ISIN-L", "SL");
  const I2 = e("I2", undefined, "S2");
  const master = [I, J, K, L, I2];
  const out = (ids: Partial<CsvRow>) => {
    const [r] = resolveRows([row(ids)], master);
    return r?.ok === true ? r.entry.id : r?.reason;
  };

  it.each([
    ["a", { instrument: "X", isin: "ISIN-I" }, "NOT_IN_MASTER"],
    ["b", { instrument: "I", isin: "ISIN-J" }, "IDENTIFIERS_DISAGREE"],
    ["c", { isin: "NEW", symbol: "SK" }, "K"],
    ["d", { isin: "NEW", symbol: "SL" }, "IDENTIFIERS_DISAGREE"],
    ["e", { isin: "ISIN-I", symbol: "SJ" }, "IDENTIFIERS_DISAGREE"],
    ["f", { isin: "ISIN-I", symbol: "S2" }, "I"],
    ["g", { isin: "ISIN-I", symbol: "NOWHERE" }, "I"],
    ["h", { isin: "NEW", symbol: "S2" }, "AMBIGUOUS_SYMBOL"],
    ["i", { instrument: "i" }, "NOT_IN_MASTER"],
  ])("case %s", (_, ids, expected) => {
    expect(out(ids)).toBe(expected);
  });

  it("single identifiers: exact compare, never trimmed or folded", () => {
    expect(out({ instrument: "I" })).toBe("I");
    expect(out({ instrument: " I" })).toBe("NOT_IN_MASTER");
    expect(out({ isin: "ISIN-J" })).toBe("J");
    expect(out({ isin: "isin-j" })).toBe("NOT_IN_MASTER");
    expect(out({ symbol: "SK" })).toBe("K");
    expect(out({ symbol: "S2" })).toBe("AMBIGUOUS_SYMBOL");
    expect(out({ isin: "NEW" })).toBe("NOT_IN_MASTER");
  });

  it("an instrument cell must agree with a symbol that names another instrument", () => {
    expect(out({ instrument: "I", symbol: "SJ" })).toBe("IDENTIFIERS_DISAGREE");
    expect(out({ instrument: "I", symbol: "S2" })).toBe("I");
    expect(out({ instrument: "K", isin: "NEW" })).toBe("K");
    expect(out({ instrument: "I", isin: "NEW" })).toBe("IDENTIFIERS_DISAGREE");
  });

  it("two entries sharing an ISIN (an out-of-band master) give AMBIGUOUS_ISIN, before the symbol", () => {
    const twin = [e("P", "DUP", "SP"), e("Q", "DUP", "SQ")];
    const [r] = resolveRows([row({ isin: "DUP", symbol: "SP" })], twin);
    expect(r).toEqual({ ok: false, reason: "AMBIGUOUS_ISIN" });
  });

  it("a repeated id (an out-of-band master) gives AMBIGUOUS_ID by cell, isin and symbol; a unique id still maps (ADR-0014 step 2, cap-017-arch2)", () => {
    const twin = [
      e("D", "ISIN-D1", "SD1"),
      { ...e("D", "ISIN-D2", "SD2"), currency: "USD" },
      e("U", "ISIN-U", "SU"),
    ];
    const got = (ids: Partial<CsvRow>) => {
      const [r] = resolveRows([row(ids)], twin);
      return r?.ok === true ? r.entry.id : r?.reason;
    };
    expect(got({ instrument: "D" })).toBe("AMBIGUOUS_ID");
    expect(got({ instrument: "D", isin: "ISIN-D1" })).toBe("AMBIGUOUS_ID");
    expect(got({ isin: "ISIN-D1" })).toBe("AMBIGUOUS_ID");
    expect(got({ isin: "ISIN-D2" })).toBe("AMBIGUOUS_ID");
    expect(got({ symbol: "SD2" })).toBe("AMBIGUOUS_ID");
    expect(got({ isin: "NEW", symbol: "SD1" })).toBe("AMBIGUOUS_ID");
    expect(got({ instrument: "U" })).toBe("U");
    expect(got({ isin: "ISIN-U", symbol: "SU" })).toBe("U");
    const shared = [e("D", undefined, "SX"), e("D", undefined, "SX")];
    const [r] = resolveRows([row({ symbol: "SX" })], shared);
    expect(r).toEqual({ ok: false, reason: "AMBIGUOUS_SYMBOL" });
  });
});

const ctx = {
  command: "positions import",
  profile: "interactive" as const,
  run: null,
  now: NOW,
  pid: process.pid,
  host: HOST,
};

function input(content: string | Uint8Array, account = "A"): ImportInput {
  const cwd = tempDir();
  writeFileSync(path.join(cwd, "in.csv"), content);
  return {
    given: "in.csv",
    absPath: path.join(cwd, "in.csv"),
    account,
    source: undefined,
    asOf: "2026-11-27",
  };
}

const dry = (root: string, i: ImportInput): CliResult =>
  importPositions(root, ctx, undefined, i, { dryRun: true });

const codes = (r: CliResult) => r.errors.map((x) => x.code);

describe("the row check order (B6)", () => {
  it("an input fault, a CSV fault and a header fault never read the master", () => {
    const root = importBook();
    for (const [content, code] of [
      [new Uint8Array(0), "CSV_MALFORMED"],
      ["account;type\n", "CSV_SEPARATOR_UNSUPPORTED"],
      ["account,type,currency,bogus\n", "COLUMN_UNKNOWN"],
    ] as const) {
      spy.master = 0;
      const r = dry(root, input(content));
      expect(codes(r)).toEqual([code]);
      expect(spy.master).toBe(0);
      expect(r.data.errors_total).toBe(1);
    }
    spy.master = 0;
    const missing = dry(root, { ...input(""), absPath: "/nonexistent/x" });
    expect(codes(missing)).toEqual(["INPUT_FILE_UNREADABLE"]);
    expect(spy.master).toBe(0);
  });

  it("a broken master is the only error, even beside cell faults, with no row-check data", () => {
    const root = importBook();
    writeFileSync(path.join(root, "instruments.yaml"), "[x\n");
    const before = snapshot(root);
    for (const content of [
      csv(pos("A", { symbol: "WRLD" }, "abc")),
      `${HEADER}\n`,
      csv("A,cash,,,,,,EUR,1.00"),
    ]) {
      const r = dry(root, input(content));
      expect(r.errors.map((x) => `${x.code} ${x.file}`)).toEqual([
        "FILE_MODIFIED instruments.yaml",
      ]);
      expect(r.data).toEqual({});
    }
    expect(snapshot(root)).toEqual(before);
  });

  it("the master is read once for a file that reaches the rows stage", () => {
    const root = importBook();
    spy.master = 0;
    expect(dry(root, input(`${HEADER}\n`)).ok).toBe(true);
    expect(spy.master).toBe(1);
  });
});

describe("the 200 cut", () => {
  it("250 unmapped rows give the first 200 errors, 200 entries in the same lines, and errors_total 250", () => {
    const root = importBook();
    const rows = Array.from({ length: 250 }, (_, i) =>
      pos("A", { isin: `ZZ9N${String(i).padStart(8, "0")}` }),
    );
    const r = dry(root, input(csv(...rows)));
    expect(r.errors).toHaveLength(200);
    expect(r.data.errors_total).toBe(250);
    const lines = r.errors.map((x) => x.line);
    expect(lines).toEqual(Array.from({ length: 200 }, (_, i) => i + 2));
    expect((r.data.unmapped as { line: number }[]).map((u) => u.line)).toEqual(
      lines,
    );
  });

  it("the cut counts errors, not rows: unmapped entries follow only the kept ROW_UNMAPPED errors", () => {
    const root = importBook();
    const rows = Array.from({ length: 150 }, (_, i) =>
      i % 2 === 0
        ? pos("A", { isin: `ZZ9N${String(i).padStart(8, "0")}` })
        : pos("A", { symbol: "WRLD" }, "abc", "x"),
    );
    const r = dry(root, input(csv(...rows)));
    // 75 unmapped rows (1 error each) and 75 rows with 2 cell faults each.
    expect(r.data.errors_total).toBe(225);
    expect(r.errors).toHaveLength(200);
    const kept = r.errors.filter((x) => x.code === "ROW_UNMAPPED").length;
    expect((r.data.unmapped as unknown[]).length).toBe(kept);
  });
});

describe("COLUMN_UNKNOWN echo cut at 64 code points", () => {
  const unknown = (name: string) => {
    const root = importBook();
    const r = dry(root, input(`account,type,currency,${name}\n`));
    const [err] = r.errors;
    return err;
  };

  it("cuts a 100-code-point name to 64 and says so", () => {
    const err = unknown("n".repeat(100));
    expect(err?.field).toBe(`${"n".repeat(64)}...`);
    expect(err?.message).toBe("unknown column (name cut to 64 code points)");
  });

  it("keeps a 64-code-point name whole, with no cut text", () => {
    const err = unknown("n".repeat(64));
    expect(err?.field).toBe("n".repeat(64));
    expect(err?.message).toBe("unknown column");
  });

  it("counts astral code points, never splitting a surrogate pair", () => {
    const smile = "\u{1F600}";
    const err = unknown(smile.repeat(100));
    expect(err?.field).toBe(`${smile.repeat(64)}...`);
    expect(err?.field?.length).toBe(128 + 3);
  });
});

describe("hints, map kinds and the draft per reason", () => {
  const MASTER = [
    {
      id: "ETF-ONE",
      name: "n",
      type: "etf",
      currency: "EUR",
      isin: "ZZ0T1",
      symbol: "TWIN",
    },
    {
      id: "ETF-TWO",
      name: "n",
      type: "etf",
      currency: "EUR",
      isin: "ZZ0T2",
      symbol: "TWIN",
    },
  ];
  const one = (ids: {
    instrument?: string;
    isin?: string;
    symbol?: string;
  }) => {
    const root = importBook(MASTER);
    const r = dry(root, input(csv(pos("A", ids))));
    const [u] = r.data.unmapped as Record<string, unknown>[];
    return { err: r.errors[0], u };
  };

  it("NOT_IN_MASTER with an isin and a symbol binds the isin", () => {
    const { err, u } = one({ isin: "ZZ9X", symbol: "NOSYM" });
    expect(err?.hint).toBe(
      "add the instrument with the add command, or bind the identifier to an instrument in the instrument master with the map command, then run the retry command",
    );
    expect(u?.map_command).toBe(
      "capdesk positions import in.csv '--account=A' '--as-of=2026-11-27' '--map=isin:ZZ9X=<instrument-id>' --dry-run",
    );
  });

  it("NOT_IN_MASTER with a symbol only binds the symbol", () => {
    expect(one({ symbol: "NOSYM" }).u?.map_command).toContain(
      "'--map=symbol:NOSYM=<instrument-id>'",
    );
  });

  it("AMBIGUOUS_SYMBOL has the ambiguity hint", () => {
    const { err, u } = one({ symbol: "TWIN" });
    expect(u?.reason).toBe("AMBIGUOUS_SYMBOL");
    expect(err?.hint).toBe(
      "the identifier matches more than one instrument in the instrument master; bind it to one with the map command, then run the retry command",
    );
  });

  it("a row with an instrument cell and NOT_IN_MASTER has map_command null even with an isin", () => {
    const { u } = one({ instrument: "NOPE", isin: "ZZ9X" });
    expect(u?.map_command).toBeNull();
    expect(u?.identifiers).toEqual({ instrument: "NOPE", isin: "ZZ9X" });
  });

  it("the draft is stringifyBook YAML with id, name, type and sleeve null and the row's identifiers", () => {
    const { u } = one({ isin: "ZZ9X", symbol: "NOSYM" });
    expect(String(u?.instrument_draft)).toBe(
      '- "id": null\n  "name": null\n  "type": null\n  "currency": "EUR"\n  "sleeve": null\n  "isin": "ZZ9X"\n  "symbol": "NOSYM"\n',
    );
    expect(parseBook(String(u?.instrument_draft)).ok).toBe(true);
  });

  // OUT_OF_BAND_PENDING comes from the CLI's scan, so the CLI half asserts it.
  it("AMBIGUOUS_ID: map_command null, the fixed hint and an unchanged book", () => {
    const root = importBook(MASTER);
    const file = path.join(root, "instruments.yaml");
    appendFileSync(
      file,
      "- id: ETF-ONE\n  name: n\n  type: etf\n  currency: USD\n  isin: ZZ0T9\n  symbol: ONEU\n",
    );
    const before = snapshot(root);
    const r = dry(
      root,
      input(
        csv(
          pos("A", { instrument: "ETF-ONE" }),
          pos("A", { isin: "ZZ0T9" }, "1", "1", "USD"),
          pos("A", { symbol: "ONEU" }, "1", "1", "USD"),
          pos("A", { isin: "ZZ0T2" }),
        ),
      ),
    );
    const unmapped = r.data.unmapped as Record<string, unknown>[];
    expect(unmapped.map((u) => [u.line, u.reason, u.map_command])).toEqual([
      [2, "AMBIGUOUS_ID", null],
      [3, "AMBIGUOUS_ID", null],
      [4, "AMBIGUOUS_ID", null],
    ]);
    expect(unmapped[0]?.add_command).toBe(
      "capdesk instruments set .capdesk/scratch/instruments-add.yaml --dry-run",
    );
    expect(r.errors.map((x) => [x.code, x.line, x.hint])).toEqual(
      [2, 3, 4].map((line) => [
        "ROW_UNMAPPED",
        line,
        "the instrument master holds more than one entry with the id this row maps to; restore the instrument master from git and run the retry command",
      ]),
    );
    expect(snapshot(root)).toEqual(before);
  });

  it("every ROW_UNMAPPED has field instrument", () => {
    expect(one({ symbol: "TWIN" }).err?.field).toBe("instrument");
  });
});

describe("expectHead", () => {
  it("compares the flag byte for byte with the positions head, none when there is none", () => {
    const root = importBook();
    expect(expectHead(root, "none")).toBeUndefined();
    expect(
      expectHead(root, `sha256:${"0".repeat(64)}`)?.map((x) => x.code),
    ).toEqual(["HEAD_MOVED"]);
  });

  it("a heads file that cannot be read returns the reader's error", () => {
    const root = importBook();
    writeFileSync(path.join(root, ".capdesk/state.yaml"), "[x\n");
    expect(expectHead(root, "none")?.map((x) => x.code)).toEqual([
      "FILE_MODIFIED",
    ]);
  });
});
