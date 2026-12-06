// CAP-014 QE (subtask cap-014-qe): checks the example book's README hand working line by
// line, and the look-through figures under ADR-0017 decision 10 (gf-arch85). book.test.ts
// checks the designed-state weights and V; the cases here cover what it leaves open:
// - each hand-working row, each worked weight to 6 dp, the drift line and the breach text;
// - the largest instrument at market and at cost;
// - the look-through table, under decision 10 and under the gap-excluded reading;
// - the decision-10 coverage share and the cash lines;
// - NFR-08 heuristics: no e-mail, no IBAN-shaped string, no real fund issuer name.
// All arithmetic is test-side, on synthetic data. CAP-022 and CAP-023 own compute's figures.
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { parseBook } from "../../src/core/model/yaml.js";
import { readCsv } from "../../src/core/positions/csv.js";
import { validateRows } from "../../src/core/positions/rows.js";

const REPO = fileURLToPath(new URL("../../", import.meta.url));
const BOOK = path.join(REPO, "examples/book");
const BASE = "EUR";

const read = (name: string): string =>
  readFileSync(path.join(BOOK, name), "utf8");
const readme = (): string => read("README.md");

function parsed(name: string): unknown {
  const r = parseBook(read(name));
  if (!r.ok) throw new Error(`${name} does not parse: ${r.reason}`);
  return r.value;
}

/** The lines of a README `## <title>` section, up to the next `## `. */
function section(title: string): string[] {
  const lines = readme().split("\n");
  const at = lines.indexOf(`## ${title}`);
  expect(at, `README has a "## ${title}" section`).toBeGreaterThanOrEqual(0);
  const rest = lines.slice(at + 1);
  const end = rest.findIndex((l) => l.startsWith("## "));
  return end === -1 ? rest : rest.slice(0, end);
}

/** The cells of a markdown table row, trimmed; [] for a non-row. */
const cells = (line: string): string[] =>
  line.startsWith("|") && line.endsWith("|")
    ? line
        .slice(1, -1)
        .split("|")
        .map((c) => c.trim())
    : [];

interface Entry {
  id: string;
  name: string;
  currency: string;
  sleeve: string;
  isin: string;
  exposures?: Record<string, Record<string, number>>;
}

const instruments = (): Entry[] => parsed("instruments.yaml") as Entry[];

interface Prices {
  closes: { instrument: string; close: string; currency: string }[];
  fx: { base: string; quote: string; rate: string }[];
}

const pricesFile = (): string => {
  const names = readdirSync(BOOK).filter((f) =>
    /^prices-\d{4}-\d{2}-\d{2}\.yaml$/.test(f),
  );
  expect(names).toHaveLength(1);
  return names[0] ?? "";
};
const prices = (): Prices => parsed(pricesFile()) as Prices;

/** One valued row: a position or a cash row, with its EUR value and EUR cost. */
interface Valued {
  letter: string;
  kind: "position" | "cash";
  id: string;
  sleeve: string;
  currency: string;
  quantity: string;
  close: string;
  rate: number;
  value: number;
  cost: number;
}

/** account-a.csv is account "A" in the README table, and so on. */
function book(): { rows: Valued[]; v: number } {
  const master = new Map(instruments().map((i) => [i.isin, i]));
  const p = prices();
  const close = new Map(p.closes.map((c) => [c.instrument, c]));
  // Only the direct pair to the base counts (ADR-0017 gf-arch81 pointer): no inversion.
  const rate = new Map(
    p.fx.filter((r) => r.quote === BASE).map((r) => [r.base, Number(r.rate)]),
  );
  const toBase = (c: string): number => (c === BASE ? 1 : (rate.get(c) ?? NaN));
  const rows: Valued[] = [];
  const csvs = readdirSync(BOOK)
    .filter((f) => /^account-[a-z]\.csv$/.test(f))
    .sort();
  expect(csvs.length).toBeGreaterThanOrEqual(2);
  for (const f of csvs) {
    const letter = (/^account-([a-z])\.csv$/.exec(f)?.[1] ?? "").toUpperCase();
    const table = readCsv(readFileSync(path.join(BOOK, f)));
    if (!table.ok) throw new Error(`${f} does not read`);
    const account =
      table.table.records[0]?.fields[table.table.header.indexOf("account")] ??
      "";
    const v = validateRows(table.table, account);
    if (!v.ok) throw new Error(`${f} does not validate`);
    for (const row of v.rows) {
      const r = toBase(row.currency);
      if (row.type === "cash") {
        const amount = Number(row.amount);
        rows.push({
          letter,
          kind: "cash",
          id: "cash",
          sleeve: "cash",
          currency: row.currency,
          quantity: "",
          close: "",
          rate: r,
          value: amount * r,
          cost: amount * r,
        });
        continue;
      }
      const i = master.get(row.isin ?? "");
      if (i === undefined) throw new Error(`${f}: isin not in the master`);
      const c = close.get(i.id);
      rows.push({
        letter,
        kind: "position",
        id: i.id,
        sleeve: i.sleeve,
        currency: row.currency,
        quantity: row.quantity ?? "",
        close: c?.close ?? "",
        rate: r,
        value: Number(row.quantity) * Number(c?.close) * r,
        cost: Number(row.cost_basis) * r,
      });
    }
  }
  return { rows, v: rows.reduce((a, r) => a + r.value, 0) };
}

const exposuresOf = (id: string): Entry["exposures"] =>
  instruments().find((i) => i.id === id)?.exposures;

/**
 * ADR-0017 decision 10 (gf-arch85): per name, the sum of value x share over the mapped
 * instruments. A gap (no map) adds 0 to every name. Cash adds to no sector or country
 * name; in currency it counts under its own currency.
 */
function names(axis: "sector" | "country" | "currency"): Map<string, number> {
  const t = new Map<string, number>();
  for (const r of book().rows) {
    if (r.kind === "cash") {
      if (axis === "currency")
        t.set(r.currency, (t.get(r.currency) ?? 0) + r.value);
      continue;
    }
    for (const [k, share] of Object.entries(exposuresOf(r.id)?.[axis] ?? {}))
      t.set(k, (t.get(k) ?? 0) + r.value * share);
  }
  return t;
}

const gapValue = (): number =>
  book()
    .rows.filter(
      (r) => r.kind === "position" && exposuresOf(r.id) === undefined,
    )
    .reduce((a, r) => a + r.value, 0);

const cashValue = (): number =>
  book()
    .rows.filter((r) => r.kind === "cash")
    .reduce((a, r) => a + r.value, 0);

const nonBase = (): number =>
  [...names("currency")]
    .filter(([k]) => k !== BASE)
    .reduce((a, [, x]) => a + x, 0);

const top = (axis: "sector" | "country"): [string, number] =>
  [...names(axis)].reduce((a, b) => (b[1] > a[1] ? b : a));

const r4 = (x: number): string => x.toFixed(4);
const cents = (x: number): string => x.toFixed(2);

describe("CAP-014 QE: the README hand working agrees with the inputs, row by row", () => {
  it("the hand-working table has one row per CSV row, with its quantity, close, rate and EUR value", () => {
    const rows = section("Hand working")
      .map(cells)
      .filter((c) => c.length === 7 && /^\d+\.\d{2}$/.test(c[6] ?? ""));
    const { rows: want } = book();
    expect(rows).toHaveLength(want.length);
    for (const w of want) {
      const label = w.kind === "cash" ? "cash" : `\`${w.id}\``;
      const hit = rows.filter((c) => c[0] === label && c[1] === w.letter);
      expect(hit, `${label} in account ${w.letter}`).toHaveLength(1);
      const c = hit[0] ?? [];
      expect(c[2]).toBe(w.sleeve);
      if (w.kind === "position") {
        expect(c[3]).toBe(w.quantity);
        expect(c[4]).toBe(`${w.close} ${w.currency}`);
      }
      expect(Number(c[5])).toBe(w.rate);
      expect(c[6]).toBe(cents(w.value));
    }
  });

  it("states V as the sum of the rows, and each worked weight to 6 dp and 4 dp", () => {
    const { rows, v } = book();
    const text = readme();
    expect(text).toContain(`Total value V: ${cents(v)} EUR`);
    const designed = new Map(
      section("Designed state")
        .map(cells)
        .filter((c) => c.length === 2 && /^0\.\d{4}$/.test(c[1] ?? ""))
        .map((c) => [c[0] ?? "", c[1] ?? ""]),
    );
    const worked = section("Hand working").flatMap((l) => {
      const m =
        /^- (equity-global|equity-em|bonds|cash): .* = (0\.\d{6}), so (0\.\d{4})\.$/.exec(
          l,
        );
      return m === null ? [] : [[m[1] ?? "", m[2] ?? "", m[3] ?? ""] as const];
    });
    expect(worked.map((w) => w[0]).sort()).toEqual([
      "bonds",
      "cash",
      "equity-em",
      "equity-global",
    ]);
    for (const [sleeve, six, four] of worked) {
      const w =
        rows
          .filter((r) => r.sleeve === sleeve)
          .reduce((a, r) => a + r.value, 0) / v;
      expect(six, sleeve).toBe(w.toFixed(6));
      expect(four, sleeve).toBe(r4(w));
      expect(designed.get(sleeve), sleeve).toBe(four);
    }
  });

  it("the drift line and the breach text carry the recomputed equity-em figures", () => {
    const { rows, v } = book();
    const em = Number(
      r4(
        rows
          .filter((r) => r.sleeve === "equity-em")
          .reduce((a, r) => a + r.value, 0) / v,
      ),
    );
    const rel = (((em - 0.1) / 0.1) * 100).toFixed(1);
    const abs = ((em - 0.1) * 100).toFixed(2);
    expect(section("Hand working").join("\n")).toContain(
      `+${rel}% relative, +${abs} points absolute`,
    );
    const breach = section("Intended breach").join("\n");
    expect(breach).toContain(`its weight ${r4(em)} is ${rel}% above`);
    expect(breach).toContain(`absolute drift of ${abs} points`);
  });

  it("the largest instrument at market and at cost is the recomputed one", () => {
    const { rows, v } = book();
    const positions = rows.filter((r) => r.kind === "position");
    const big = positions.reduce((a, b) => (b.value > a.value ? b : a));
    const bigCost = positions.reduce((a, b) => (b.cost > a.cost ? b : a));
    // The README's at-cost denominator is the total cost of every row, cash at its amount.
    const totalCost = rows.reduce((a, r) => a + r.cost, 0);
    const line =
      section("Hand working").find((l) =>
        l.startsWith("- largest single instrument:"),
      ) ?? "";
    expect(line).toContain(`\`${big.id}\``);
    expect(line).toContain(
      `${cents(big.value)} / ${cents(v)} = ${r4(big.value / v)} at market`,
    );
    expect(line).toContain(
      `at cost ${cents(bigCost.cost)} / ${cents(totalCost)} = ${r4(bigCost.cost / totalCost)}`,
    );
    expect(bigCost.id).toBe(big.id);
  });
});

describe("CAP-014 QE: look-through under ADR-0017 decision 10", () => {
  it("exactly 1 gap instrument, BOND-EUR-CORP, and its value is the one the README subtracts", () => {
    const gaps = book().rows.filter(
      (r) => r.kind === "position" && exposuresOf(r.id) === undefined,
    );
    expect(gaps.map((g) => g.id)).toEqual(["BOND-EUR-CORP"]);
    const { v } = book();
    expect(readme()).toContain(
      `V less ${cents(gapValue())}, which is ${cents(v - gapValue())}`,
    );
  });

  it("coverage is a share of V: (V - gap) / V, below 100% on the count of 1 gap", () => {
    const { v } = book();
    const coverage = (v - gapValue()) / v;
    // Pinned designed figure for CAP-023's golden files; the README should state it.
    expect(r4(coverage)).toBe("0.9219");
    // The names' shares plus the cash line equal the coverage share (within 1e-9).
    for (const axis of ["sector", "country"] as const) {
      const sum = [...names(axis).values()].reduce((a, x) => a + x, 0);
      expect(Math.abs((sum + cashValue()) / v - coverage), axis).toBeLessThan(
        1e-9,
      );
    }
    // In currency, cash counts under its own currency: the names alone equal coverage.
    const cur = [...names("currency").values()].reduce((a, x) => a + x, 0);
    expect(Math.abs(cur / v - coverage)).toBeLessThan(1e-9);
    // The cash lines ("Cash (no sector)", "Cash (no country)") equal the cash share.
    const cashShare = /^Cash share of V: (0\.\d{4})$/m.exec(readme())?.[1];
    expect(r4(cashValue() / v)).toBe(cashShare);
  });

  it("the look-through table: the first figure is decision 10 (denominator V), the next the gap-excluded reading", () => {
    const { v } = book();
    const table = section("Hand working")
      .map(cells)
      .filter((c) =>
        /^(largest sector|largest country|non-euro share)/.test(c[0] ?? ""),
      );
    expect(table).toHaveLength(3);
    const [sectorName, sectorValue] = top("sector");
    const [countryName, countryValue] = top("country");
    const want: Record<
      string,
      { label: string; value: number; limit: string }
    > = {
      "largest sector": {
        label: `largest sector (${sectorName}: ${cents(sectorValue)})`,
        value: sectorValue,
        limit: "0.30",
      },
      "largest country": {
        label: `largest country (${countryName}: ${cents(countryValue)})`,
        value: countryValue,
        limit: "0.50",
      },
      "non-euro share": {
        label: `non-euro share (${cents(nonBase())})`,
        value: nonBase(),
        limit: "0.75",
      },
    };
    for (const row of table) {
      const key =
        /^(largest sector|largest country|non-euro share)/.exec(
          row[0] ?? "",
        )?.[1] ?? "";
      const w = want[key];
      expect(w, key).toBeDefined();
      if (w === undefined) continue;
      expect(row[0]).toBe(w.label);
      expect(row[1], `${key} under decision 10`).toBe(r4(w.value / v));
      expect(row.at(-1)).toBe(w.limit);
      if (row.length === 4)
        expect(row[2], `${key} gap excluded`).toBe(
          r4(w.value / (v - gapValue())),
        );
    }
  });

  it("decision 10 keeps every look-through figure inside its Scope bound, cash counted by its own currency", () => {
    const { v } = book();
    expect(top("sector")[1] / v).toBeLessThanOrEqual(0.29);
    expect(top("country")[1] / v).toBeLessThanOrEqual(0.49);
    expect(nonBase() / v).toBeLessThanOrEqual(0.74);
  });
});

describe("CAP-014 QE: synthetic data heuristics (NFR-08)", () => {
  const all = (): [string, string][] =>
    readdirSync(BOOK).map((f) => [f, read(f)]);

  it("no e-mail address and no IBAN-shaped string in any fixture file", () => {
    for (const [f, text] of all()) {
      expect(text, f).not.toMatch(/[\w.+-]+@[\w-]+\.[\w.]+/);
      expect(text, f).not.toMatch(/\b[A-Z]{2}\d{2}[A-Z0-9]{11,30}\b/);
    }
  });

  it("no real fund issuer or index provider name in any fixture file", () => {
    const brands =
      /\b(vanguard|ishares|blackrock|amundi|xtrackers|dws|spdr|state street|invesco|lyxor|ubs|hsbc|jpmorgan|fidelity|msci|ftse|stoxx|bloomberg|s&p)\b/i;
    for (const [f, text] of all()) expect(text, f).not.toMatch(brands);
  });
});
