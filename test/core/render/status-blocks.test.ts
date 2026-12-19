// CAP-046: the pure bodies of `changes`, `stale` and `inbox` (ADR-0010, ADR-0036
// decisions 2 and 3; the Tech Lead plan 56dab4a4 fixes the texts). Criteria 1, 3,
// 4, 5, 8, 9, 19 and 21 in unit form. Outside characters are built from code
// points. Synthetic ids and values only.
import { describe, expect, it } from "vitest";
import type { ComputeData } from "../../../src/core/compute/figures.js";
import { diffVersions } from "../../../src/core/positions/diff.js";
import type {
  CashRow,
  PositionRow,
} from "../../../src/core/positions/version.js";
import {
  changesBody,
  inboxBody,
  staleBody,
} from "../../../src/core/render/blocks.js";
import { cashRow, pos, versionOf } from "../../helpers/compute-book.js";
import { assertSafeBody } from "../../helpers/render-body.js";

const BASE = `sha256:0123456789abcdef${"0".repeat(48)}`;
const HEAD = `sha256:${"f".repeat(64)}`;
const D = "2026-11-20";
const BS = String.fromCharCode(92);
const HOSTILE = `a|b\nc${String.fromCodePoint(0x202e)}`;
const SAFE = `a${BS}|b${BS}x0ac${BS}u{202e}`;

type Rows = [positions: PositionRow[], cash: CashRow[], asOf?: string];
const changes = (base: Rows, head: Rows) =>
  changesBody(
    BASE,
    diffVersions(versionOf(...base), versionOf(...head), {
      base: BASE,
      other: HEAD,
    }),
  );

type Part = Pick<ComputeData, "prices" | "accounts" | "unvalued">;
const stale = (over: Partial<Part>) =>
  staleBody({
    base_currency: "EUR",
    prices: { closes: [], fx: [] },
    accounts: [],
    unvalued: { positions: [], cash: [] },
    ...over,
  } as unknown as ComputeData);

const closeOf = (
  instrument: string,
  currency = "EUR",
  age = 7,
  old = false,
) => ({
  instrument,
  date: D,
  close: "1.00",
  currency,
  source: "manual" as const,
  age,
  stale: old,
});
const rateOf = (base: string, age = 7, old = false) => ({
  base,
  quote: "EUR",
  date: D,
  rate: "1.1",
  source: "manual" as const,
  age,
  stale: old,
});
const lines = (...l: string[]) => l.map((x) => `${x}\n`).join("");

describe("changes", () => {
  it("no base, and a base that is the head, are one fixed line", () => {
    expect(changesBody(null, null)).toBe(
      "No earlier status pack; nothing to compare.\n",
    );
    expect(changesBody(BASE, null)).toBe("No change since 0123456789abcdef.\n");
  });

  it("only an account date moved: no position or cash change", () => {
    expect(
      changes([[pos("X", "1")], [], "2026-11-01"], [[pos("X", "1")], []]),
    ).toBe("No position or cash change since 0123456789abcdef.\n");
  });

  it("added, removed and changed rows; only a field that differs reads from -> to", () => {
    expect(
      changes(
        [
          [pos("GONE", "1"), pos("KEEP", "12.5", "A", "100.00"), pos("S", "1")],
          [cashRow("100.00"), cashRow("5", "USD")],
        ],
        [
          [pos("KEEP", "12.50", "A", "90.00"), pos("NEW", "2"), pos("S", "1")],
          [cashRow("90.00"), cashRow("7", "GBP")],
        ],
      ),
    ).toBe(
      lines(
        "Changes since 0123456789abcdef:",
        "",
        "| Change | Account | Instrument | Quantity | Cost basis | Currency |",
        "| --- | --- | --- | --- | --- | --- |",
        "| added | A | NEW | 2 | 1.00 | EUR |",
        "| removed | A | GONE | 1 | 1.00 | EUR |",
        "| changed | A | KEEP | 12.5 -> 12.50 | 100.00 -> 90.00 | EUR |",
        "",
        "| Change | Account | Currency | Amount |",
        "| --- | --- | --- | --- |",
        "| added | A | GBP | 7 |",
        "| removed | A | USD | 5 |",
        "| changed | A | EUR | 100.00 -> 90.00 |",
      ),
    );
  });

  it("an empty table is left out", () => {
    const cashOnly = changes([[], [cashRow("1")]], [[], [cashRow("2")]]);
    expect(cashOnly).not.toContain("Instrument");
    expect(cashOnly).toContain("| changed | A | EUR | 1 -> 2 |\n");
    const positionsOnly = changes([[], []], [[pos("X", "1")], []]);
    expect(positionsOnly).not.toContain("Amount");
    expect(positionsOnly).toContain("| added | A | X | 1 | 1.00 | EUR |\n");
  });
});

describe("stale", () => {
  it("ok, stale and missing rows, each table sorted by its key; a negative age as it is", () => {
    expect(
      stale({
        prices: {
          closes: [closeOf("B"), closeOf("D", "EUR", 8, true)],
          fx: [rateOf("GBP"), rateOf("USD", 8, true)],
        },
        unvalued: {
          positions: [{ ...pos("C", "1"), reason: "PRICE_NEVER" }],
          cash: [{ ...cashRow("1", "JPY"), reason: "FX_NEVER" }],
        },
        accounts: [
          { account: "A", as_of: "2026-11-30", age: -3, stale: false },
          { account: "B", as_of: "2026-10-12", age: 46, stale: true },
        ],
      }),
    ).toBe(
      lines(
        "| Instrument | Close date | Age (days) | Status |",
        "| --- | --- | --- | --- |",
        "| B | 2026-11-20 | 7 | ok |",
        "| C | none | none | missing |",
        "| D | 2026-11-20 | 8 | stale |",
        "",
        "| Rate | Rate date | Age (days) | Status |",
        "| --- | --- | --- | --- |",
        "| GBP/EUR | 2026-11-20 | 7 | ok |",
        "| JPY/EUR | none | none | missing |",
        "| USD/EUR | 2026-11-20 | 8 | stale |",
        "",
        "| Account | Positions as of | Age (days) | Status |",
        "| --- | --- | --- | --- |",
        "| A | 2026-11-30 | -3 | ok |",
        "| B | 2026-10-12 | 46 | stale |",
      ),
    );
  });

  it("an instrument held twice with no price, and a currency missing for a close and for cash, show once", () => {
    const body = stale({
      prices: { closes: [closeOf("U", "USD")], fx: [] },
      unvalued: {
        positions: [
          { ...pos("N", "1", "A"), reason: "PRICE_NEVER" },
          { ...pos("N", "2", "B"), reason: "PRICE_NEVER" },
          // The row's own currency is not the close's: the close's counts.
          { ...pos("U", "1", "A", "1.00", "CHF"), reason: "FX_NEVER" },
        ],
        cash: [{ ...cashRow("1", "USD"), reason: "FX_NEVER" }],
      },
    });
    expect(body.split("\n").filter((l) => l.endsWith("| missing |"))).toEqual([
      "| N | none | none | missing |",
      "| USD/EUR | none | none | missing |",
    ]);
  });

  it("a FIGURE_OUT_OF_RANGE row keeps its close's date and is not missing", () => {
    const body = stale({
      prices: { closes: [closeOf("X")], fx: [] },
      unvalued: {
        positions: [{ ...pos("X", "1"), reason: "FIGURE_OUT_OF_RANGE" }],
        cash: [{ ...cashRow("1e22"), reason: "FIGURE_OUT_OF_RANGE" }],
      },
    });
    expect(body).toContain("| X | 2026-11-20 | 7 | ok |\n");
    expect(body).not.toContain("missing");
  });

  it("no row at all is one fixed line", () => {
    expect(stale({})).toBe("No holding, rate or account to check.\n");
  });
});

describe("inbox", () => {
  it("always holds both counts", () => {
    expect(inboxBody(0, 0)).toBe(
      lines(
        "| Inbox | Count |",
        "| --- | --- |",
        "| Open unknowns | 0 |",
        "| Unvalued holdings | 0 |",
      ),
    );
    expect(inboxBody(2, 1)).toContain(
      "| Open unknowns | 2 |\n| Unvalued holdings | 1 |\n",
    );
  });
});

describe("criterion 8: outside text only through mdInline", () => {
  it("a hostile account id keeps every row on one line with its own pipes", () => {
    const changed = changes(
      [[pos("X", "1", HOSTILE)], [cashRow("1", "EUR", HOSTILE)]],
      [[pos("X", "2", HOSTILE)], [cashRow("2", "EUR", HOSTILE)]],
    );
    assertSafeBody(changed);
    expect(changed).toContain(`| changed | ${SAFE} | X | 1 -> 2 |`);
    expect(changed).toContain(`| changed | ${SAFE} | EUR | 1 -> 2 |\n`);
    const old = stale({
      accounts: [{ account: HOSTILE, as_of: D, age: 7, stale: false }],
    });
    assertSafeBody(old);
    expect(old).toContain(`| ${SAFE} | 2026-11-20 | 7 | ok |\n`);
    assertSafeBody(inboxBody(1, 1));
  });
});
