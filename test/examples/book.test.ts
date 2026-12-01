// CAP-014 T1 to T6: the synthetic example book (examples/book/) against the ticket's six
// criteria. The inputs are invented: ZZ-prefixed ISIN-shaped ids, DEMO accounts, made-up
// amounts (NFR-08). Criterion 5's hand-working check is test-side arithmetic on this
// synthetic data only; CAP-022 criterion 12 is the core's own check of the same figures.
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { run, type Io } from "../../src/cli/main.js";
import { isDecimalString } from "../../src/core/model/num.js";
import { parseBook } from "../../src/core/model/yaml.js";
import { readCsv } from "../../src/core/positions/csv.js";
import { validateRows, type CsvRow } from "../../src/core/positions/rows.js";
import { HOST, makeBook, NOW } from "../helpers/book.js";

const REPO = fileURLToPath(new URL("../../", import.meta.url));
const BOOK = path.join(REPO, "examples/book");
const PRESET_POLICY = path.join(REPO, "kit/presets/passive-core/policy.yaml");
const SLEEVES = ["equity-global", "equity-em", "bonds", "cash"] as const;

/** Every file under `dir`, as `/`-joined paths relative to it, sorted. */
function walk(dir: string, rel = ""): string[] {
  const out: string[] = [];
  for (const entry of readdirSync(path.join(dir, rel), {
    withFileTypes: true,
  })) {
    const child = rel === "" ? entry.name : `${rel}/${entry.name}`;
    if (entry.isDirectory()) out.push(...walk(dir, child));
    else out.push(child);
  }
  return out.sort();
}

const read = (name: string): string =>
  readFileSync(path.join(BOOK, name), "utf8");

/** The lines of a README `## <title>` section, up to the next `## `. */
function section(readme: string, title: string): string[] {
  const lines = readme.split("\n");
  const at = lines.indexOf(`## ${title}`);
  expect(at, `README has a "## ${title}" section`).toBeGreaterThanOrEqual(0);
  const rest = lines.slice(at + 1);
  const end = rest.findIndex((l) => l.startsWith("## "));
  return end === -1 ? rest : rest.slice(0, end);
}

const files = (): string[] => walk(BOOK);
const csvFiles = (): string[] => files().filter((f) => f.endsWith(".csv"));
const pricesFiles = (): string[] =>
  files().filter((f) => /^prices-\d{4}-\d{2}-\d{2}\.yaml$/.test(f));

function parsed(name: string): unknown {
  const r = parseBook(read(name));
  if (!r.ok) throw new Error(`${name} does not parse: ${r.reason}`);
  return r.value;
}

interface Entry {
  id: string;
  name: string;
  type: string;
  currency: string;
  sleeve?: string;
  isin: string;
  symbol: string;
  exposures?: Record<string, Record<string, number>>;
}

const instruments = (): Entry[] => parsed("instruments.yaml") as Entry[];

/** The README as-of, from its `As of: YYYY-MM-DD` line. */
function asOf(readme: string): string {
  const hits = readme.split("\n").flatMap((l) => {
    const m = /^As of: (\d{4}-\d{2}-\d{2})$/.exec(l);
    return m?.[1] === undefined ? [] : [m[1]];
  });
  expect(hits, "README has exactly one `As of:` line").toHaveLength(1);
  return hits[0] ?? "";
}

/** A CSV read through the core reader; both stages must pass. */
function csvRows(name: string): { account: string; rows: CsvRow[] } {
  const read1 = readCsv(readFileSync(path.join(BOOK, name)));
  if (!read1.ok) throw new Error(`${name}: ${read1.errors[0]?.code ?? "?"}`);
  const at = read1.table.header.indexOf("account");
  const account = read1.table.records[0]?.fields[at] ?? "";
  const rows = validateRows(read1.table, account);
  if (!rows.ok) throw new Error(`${name}: ${rows.errors[0]?.code ?? "?"}`);
  return { account, rows: rows.rows };
}

describe("criterion 1: the README names every file, and every named file exists", () => {
  it("the README's file list equals the files on disk", () => {
    const listed = section(read("README.md"), "Files")
      .flatMap((l) => {
        const m = /^- `([^`]+)`/.exec(l);
        return m?.[1] === undefined ? [] : [m[1]];
      })
      .sort();
    expect(listed.length).toBeGreaterThanOrEqual(5);
    expect(listed).toEqual(files());
  });

  it("holds the README, the instruments list, 2 or more CSVs and one prices file", () => {
    expect(files()).toEqual(expect.arrayContaining(["README.md"]));
    expect(files()).toEqual(expect.arrayContaining(["instruments.yaml"]));
    expect(csvFiles().length).toBeGreaterThanOrEqual(2);
    expect(pricesFiles()).toHaveLength(1);
  });
});

describe("criterion 2: each CSV export is a strict RFC 4180 generic export", () => {
  const COLUMNS = [
    "account",
    "type",
    "isin",
    "symbol",
    "quantity",
    "cost_basis",
    "currency",
    "amount",
  ];

  it("there are at least 2 CSVs, with different accounts", () => {
    const accounts = csvFiles().map((f) => csvRows(f).account);
    expect(accounts.length).toBeGreaterThanOrEqual(2);
    expect(new Set(accounts).size).toBe(accounts.length);
  });

  it.each(["account-a.csv", "account-b.csv"])(
    "%s reads, validates, has isin and no instrument column, and uses LF",
    (name) => {
      const bytes = readFileSync(path.join(BOOK, name));
      expect(bytes.includes(0x0d)).toBe(false);
      const r = readCsv(bytes);
      expect(r.ok).toBe(true);
      if (!r.ok) return;
      expect(r.table.header).toContain("isin");
      expect(r.table.header).not.toContain("instrument");
      for (const column of r.table.header) expect(COLUMNS).toContain(column);
      const at = r.table.header.indexOf("account");
      const accounts = new Set(r.table.records.map((x) => x.fields[at]));
      expect(accounts.size).toBe(1);
      const v = validateRows(r.table, [...accounts][0] ?? "");
      expect(v.ok).toBe(true);
      if (!v.ok) return;
      const positions = v.rows.filter((x) => x.type === "position");
      expect(positions.length).toBeGreaterThan(0);
      for (const row of positions) {
        expect(row.isin ?? "").not.toBe("");
        expect(row.instrument).toBeUndefined();
      }
    },
  );
});

describe("criterion 3: no discoverable agent file", () => {
  it("has no SKILL.md, AGENTS.md, CLAUDE.md, .claude or .agents anywhere", () => {
    const banned = ["SKILL.md", "AGENTS.md", "CLAUDE.md", ".claude", ".agents"];
    const names = walk(BOOK).flatMap((f) => f.split("/"));
    for (const name of banned) expect(names).not.toContain(name);
  });
});

describe("synthetic data (NFR-08)", () => {
  it("every id is ZZ-prefixed and unique, and every account is a DEMO account", () => {
    const list = instruments();
    const isins = list.map((i) => i.isin);
    expect(new Set(isins).size).toBe(isins.length);
    expect(new Set(list.map((i) => i.symbol)).size).toBe(list.length);
    for (const isin of isins) expect(isin).toMatch(/^ZZ[0-9A-Z]{9}[0-9]$/);
    for (const f of csvFiles()) {
      expect(csvRows(f).account).toMatch(/^DEMO-/);
    }
  });

  it("every sleeve is a passive-core sleeve other than cash, and exactly 1 instrument has no exposures", () => {
    const list = instruments();
    for (const i of list) {
      expect(SLEEVES).toContain(i.sleeve);
      expect(i.sleeve).not.toBe("cash");
    }
    expect(list.filter((i) => i.exposures === undefined)).toHaveLength(1);
  });
});

/** Held instrument ids and currencies, from both CSVs through the master. */
function held(): { ids: Set<string>; currencies: Set<string> } {
  const byIsin = new Map(instruments().map((i) => [i.isin, i.id]));
  const ids = new Set<string>();
  const currencies = new Set<string>();
  for (const f of csvFiles()) {
    for (const row of csvRows(f).rows) {
      currencies.add(row.currency);
      if (row.type === "position") {
        const id = byIsin.get(row.isin ?? "");
        expect(id, `${f} line ${String(row.line)} maps by isin`).toBeDefined();
        ids.add(id ?? "");
      }
    }
  }
  return { ids, currencies };
}

interface Prices {
  closes: {
    instrument: string;
    close: string;
    currency: string;
    source: string;
  }[];
  fx: { base: string; quote: string; rate: string; source: string }[];
}

const prices = (): Prices => parsed(pricesFiles()[0] ?? "") as Prices;

describe("criterion 4: the prices file covers every held instrument and currency", () => {
  it("the file's date is on or before the README's as-of", () => {
    const date = /^prices-(.*)\.yaml$/.exec(pricesFiles()[0] ?? "")?.[1] ?? "";
    expect(date <= asOf(read("README.md"))).toBe(true);
  });

  it("every held instrument has a close and every held non-EUR currency has a direct rate to EUR", () => {
    const { ids, currencies } = held();
    const p = prices();
    const master = new Map(instruments().map((i) => [i.id, i]));
    const closed = new Set(p.closes.map((c) => c.instrument));
    expect([...ids].filter((id) => !closed.has(id))).toEqual([]);
    const rated = new Set(
      p.fx.filter((r) => r.quote === "EUR").map((r) => r.base),
    );
    const need = [...currencies].filter((c) => c !== "EUR");
    expect(need.length).toBeGreaterThanOrEqual(1);
    expect(need.filter((c) => !rated.has(c))).toEqual([]);
    for (const c of p.closes) {
      expect(isDecimalString(c.close)).toBe(true);
      expect(Number(c.close)).toBeGreaterThan(0);
      expect(c.currency).toBe(master.get(c.instrument)?.currency);
      expect(c.source).toBe("manual");
    }
    for (const r of p.fx) {
      expect(isDecimalString(r.rate)).toBe(true);
      expect(Number(r.rate)).toBeGreaterThan(0);
      expect(r.source).toBe("manual");
    }
  });

  it("the policy base currency is EUR and holdings are in 2 currencies", () => {
    const policy = parseBook(readFileSync(PRESET_POLICY, "utf8"));
    expect(policy.ok && (policy.value as { base_currency: string })).toEqual(
      expect.objectContaining({ base_currency: "EUR" }),
    );
    expect(held().currencies.size).toBe(2);
  });
});

/** Recomputed positions: EUR value and EUR cost per row, from the CSVs and prices. */
function valued(): {
  rows: { id: string; sleeve: string; value: number; cost: number }[];
  cash: number;
  cashCost: number;
  /** Each cash row's EUR value, by its own currency (ADR-0017 decision 10). */
  cashRows: { currency: string; value: number }[];
} {
  const master = new Map(instruments().map((i) => [i.isin, i]));
  const p = prices();
  const close = new Map(p.closes.map((c) => [c.instrument, Number(c.close)]));
  const rate = new Map(p.fx.map((r) => [r.base, Number(r.rate)]));
  const eur = (c: string): number => (c === "EUR" ? 1 : (rate.get(c) ?? NaN));
  const rows: { id: string; sleeve: string; value: number; cost: number }[] =
    [];
  let cash = 0;
  const cashRows: { currency: string; value: number }[] = [];
  for (const f of csvFiles()) {
    for (const row of csvRows(f).rows) {
      if (row.type === "cash") {
        const value = Number(row.amount) * eur(row.currency);
        cash += value;
        cashRows.push({ currency: row.currency, value });
        continue;
      }
      const i = master.get(row.isin ?? "");
      const id = i?.id ?? "";
      rows.push({
        id,
        sleeve: i?.sleeve ?? "",
        value:
          Number(row.quantity) * (close.get(id) ?? NaN) * eur(row.currency),
        cost: Number(row.cost_basis) * eur(row.currency),
      });
    }
  }
  return { rows, cash, cashCost: cash, cashRows };
}

/** The README's `| <sleeve> | 0.xxxx |` rows, by sleeve; padded cells (prettier) parse too. */
function readmeWeights(readme: string): Map<string, number> {
  const out = new Map<string, number>();
  const row =
    /^\|\s*(equity-global|equity-em|bonds|cash)\s*\|\s*(0\.\d{4})\s*\|$/;
  for (const l of section(readme, "Designed state")) {
    const m = row.exec(l.trim());
    if (m?.[1] !== undefined && m[2] !== undefined) out.set(m[1], Number(m[2]));
  }
  return out;
}

describe("criterion 5: the README states the designed state, and the hand working agrees", () => {
  const readme = (): string => read("README.md");
  const cashShare = (): number => {
    const m = /^Cash share of V: (0\.\d{4})$/m.exec(readme());
    expect(m, "README has `Cash share of V: 0.xxxx`").not.toBeNull();
    return Number(m?.[1]);
  };

  it("names the as-of, the preset and the 4 sleeve weights to 4 dp, each inside its bound", () => {
    expect(asOf(readme())).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(readme()).toContain("kit/presets/passive-core");
    const w = readmeWeights(readme());
    expect([...w.keys()].sort()).toEqual([...SLEEVES].sort());
    const within = (x: number | undefined, lo: number, hi: number): void => {
      expect(x).toBeGreaterThanOrEqual(lo);
      expect(x).toBeLessThanOrEqual(hi);
    };
    within(w.get("equity-em"), 0.13, 0.145);
    within(w.get("equity-global"), 0.555, 0.645);
    within(w.get("bonds"), 0.205, 0.295);
    within(cashShare(), 0.051, 0.0575);
    expect(cashShare()).toBe(w.get("cash"));
    const sum = [...w.values()].reduce((a, b) => a + b, 0);
    expect(Math.abs(sum - 1)).toBeLessThanOrEqual(0.0002);
  });

  it("names exactly 1 intended breach: equity-em, relative band", () => {
    const items = section(readme(), "Intended breach").filter((l) =>
      l.startsWith("- "),
    );
    expect(items).toHaveLength(1);
    expect(items[0]).toContain("`equity-em`");
    expect(items[0]).toContain("relative");
  });

  it("each README weight and V equal the recomputed figures; the cash share clears the floor", () => {
    const { rows, cash } = valued();
    const v = rows.reduce((a, r) => a + r.value, cash);
    const sleeve = (s: string): number =>
      rows.filter((r) => r.sleeve === s).reduce((a, r) => a + r.value, 0) / v;
    const w = readmeWeights(readme());
    for (const s of ["equity-global", "equity-em", "bonds"]) {
      expect(Math.abs(sleeve(s) - (w.get(s) ?? NaN))).toBeLessThanOrEqual(
        0.00005,
      );
    }
    expect(Math.abs(cash / v - cashShare())).toBeLessThanOrEqual(0.00005);
    // ADR-0002 rule 5: no result rests on a rounding edge (the 4 dp midpoint).
    for (const x of [
      sleeve("equity-global"),
      sleeve("equity-em"),
      sleeve("bonds"),
      cash / v,
    ]) {
      const frac = x * 1e4 - Math.floor(x * 1e4);
      expect(Math.abs(frac - 0.5)).toBeGreaterThan(0.2); // 2e-5 of weight
    }
    const total = /^Total value V: (\d+\.\d{2}) EUR$/m.exec(readme());
    expect(total, "README has `Total value V: n.nn EUR`").not.toBeNull();
    expect(Math.abs(v - Number(total?.[1]))).toBeLessThanOrEqual(0.005);
    // Rule against the bands: relative drift of equity-em is above 25% and under 45%,
    // and its absolute drift is below 5 points.
    const em = sleeve("equity-em");
    expect((em - 0.1) / 0.1).toBeGreaterThan(0.3);
    expect((em - 0.1) / 0.1).toBeLessThan(0.45);
    expect(em - 0.1).toBeLessThan(0.05);
    expect(cash / v).toBeGreaterThan(0.05);
  });

  it("no instrument is above 0.5500 at market or at cost", () => {
    const { rows, cash, cashCost } = valued();
    const v = rows.reduce((a, r) => a + r.value, cash);
    const c = rows.reduce((a, r) => a + r.cost, cashCost);
    for (const r of rows) {
      expect(r.value / v).toBeLessThanOrEqual(0.55);
      expect(r.cost / c).toBeLessThanOrEqual(0.55);
    }
  });

  it.each([
    [
      "the gap counted as zero (ADR-0017 decision 10, compute's reading)",
      false,
    ],
    [
      "the gap excluded from the denominator (a stricter check, not compute's)",
      true,
    ],
  ] as const)("look-through limits hold with %s", (_label, excludeGap) => {
    const { rows, cash, cashRows } = valued();
    const master = new Map(instruments().map((i) => [i.id, i]));
    const v = rows.reduce((a, r) => a + r.value, cash);
    const gap = rows
      .filter((r) => master.get(r.id)?.exposures === undefined)
      .reduce((a, r) => a + r.value, 0);
    expect(gap).toBeGreaterThan(0);
    const denominator = excludeGap ? v - gap : v;
    const total = (axis: "sector" | "country"): Map<string, number> => {
      const t = new Map<string, number>();
      for (const r of rows) {
        for (const [k, share] of Object.entries(
          master.get(r.id)?.exposures?.[axis] ?? {},
        )) {
          t.set(k, (t.get(k) ?? 0) + r.value * share);
        }
      }
      return t;
    };
    const max = (t: Map<string, number>): number =>
      Math.max(...t.values()) / denominator;
    expect(max(total("sector"))).toBeLessThanOrEqual(0.29);
    expect(max(total("country"))).toBeLessThanOrEqual(0.49);
    const nonEuro =
      rows.reduce((a, r) => {
        const cur = master.get(r.id)?.exposures?.currency;
        // The gap instrument has no exposures, so it adds nothing (the gap is never a guess).
        return cur === undefined ? a : a + r.value * (1 - (cur.EUR ?? 0));
      }, 0) +
      // Cash counts under its own currency (decision 10); here all of it is EUR, so it adds 0.
      cashRows.reduce((a, c) => (c.currency === "EUR" ? a : a + c.value), 0);
    expect(nonEuro / denominator).toBeLessThanOrEqual(0.74);
  });
});

describe("criterion 6: the preset policy validates against the instruments list", () => {
  it("policy validate --instruments exits 0 on a fresh book", async () => {
    const root = makeBook();
    const io: Io = {
      now: new Date(NOW),
      env: {},
      cwd: root,
      host: HOST,
      pid: process.pid,
    };
    const r = await run(
      [
        "policy",
        "validate",
        PRESET_POLICY,
        "--instruments",
        path.join(BOOK, "instruments.yaml"),
        "--book",
        root,
        "--json",
      ],
      io,
    );
    const body = JSON.parse(r.stdout) as { ok: boolean; errors: unknown[] };
    expect(r.code).toBe(0);
    expect(body.ok).toBe(true);
    expect(body.errors).toEqual([]);
  });
});
