// Books for the `compute` tests (CAP-022 T5 and T6). Every file goes through the
// core writers, so the book is ledgered and the out-of-band scan is clean: the
// instrument master through `instruments set`, the position version through
// storeLedgered, the policy through `policy set`, each prices file through the
// guarded writer in the form `prices set` writes. Synthetic data only.
import { readFileSync } from "node:fs";
import { setPolicy } from "../../src/core/policy/commands.js";
import { parseBook } from "../../src/core/model/yaml.js";
import { buildPricesFile, type Prices } from "../../src/core/prices/file.js";
import type {
  CashRow,
  PositionRow,
  PositionVersion,
} from "../../src/core/positions/version.js";
import { HOST, makeBook, NOW } from "./book.js";
import { testWrite } from "./doctor.js";
import { inputDir, setList } from "./instruments.js";
import { storeLedgered } from "./positions-book.js";
import { IMPORT_FILE } from "./versions.js";

export const AS_OF = "2026-11-27";

/** A policy file object: every schema 1 field explicit. */
export function policyOf(
  sleeves: [string, number][],
  over: {
    abs_pp?: number;
    rel_pct?: number;
    floor?: number;
    excess?: boolean;
    cap?: number;
    stale?: number;
  } = {},
): Record<string, unknown> {
  return {
    schema: 1,
    base_currency: "EUR",
    sleeves: sleeves.map(([id, target]) => ({ id, target })),
    drift_band: { abs_pp: over.abs_pp ?? 5, rel_pct: over.rel_pct ?? 25 },
    cash: {
      floor: over.floor ?? 0.05,
      excess_must_be_labelled: over.excess ?? false,
    },
    limits: {
      position_max_at_cost: 1,
      position_max_at_market: over.cap ?? 1,
      sector_max: 1,
      country_max: 1,
      non_base_currency_max: 1,
    },
    monitoring: { stale_price_days: over.stale ?? 7, stale_positions_days: 45 },
  };
}

/** A master entry with the four required fields and an optional sleeve. */
export const inst = (
  id: string,
  sleeve?: string,
  currency = "EUR",
): Record<string, unknown> => ({
  id,
  name: "n",
  type: "fund",
  currency,
  ...(sleeve === undefined ? {} : { sleeve }),
});

export const pos = (
  instrument: string,
  quantity: string,
  account = "A",
  cost_basis = "1.00",
  currency = "EUR",
): PositionRow => ({ account, instrument, quantity, cost_basis, currency });

export const cashRow = (
  amount: string,
  currency = "EUR",
  account = "A",
): CashRow => ({ account, currency, amount });

export const close = (instrument: string, value: string, currency = "EUR") => ({
  instrument,
  close: value,
  currency,
  source: "manual" as const,
});

export const rate = (base: string, value: string, quote = "EUR") => ({
  base,
  quote,
  rate: value,
  source: "manual" as const,
});

/** A date `days` before AS_OF (within November 2026). */
export const before = (days: number) =>
  `2026-11-${String(27 - days).padStart(2, "0")}`;

export interface BookSpec {
  /** A policy file object; none leaves the policy head null. */
  policy?: Record<string, unknown> | string;
  /** Master entries, or the master's text. */
  instruments?: Record<string, unknown>[] | string;
  /** Rows of one position version; none leaves the positions head null. */
  positions?: PositionRow[];
  cash?: CashRow[];
  /** Every account's as_of; AS_OF by default. */
  accountsAsOf?: string;
  /** One prices file per date. */
  prices?: Record<string, Prices>;
}

/** The position version of `rows` and `cash`, one accounts entry per account. */
export function versionOf(
  rows: PositionRow[],
  cash: CashRow[],
  asOf = AS_OF,
): PositionVersion {
  const accounts = [
    ...new Set([...rows, ...cash].map((r) => r.account)),
  ].sort();
  return {
    schema: 1,
    parent: null,
    origin:
      accounts.length === 0
        ? {
            kind: "import",
            account: "A",
            file: IMPORT_FILE,
            format: "csv",
            source: "generic",
          }
        : {
            kind: "manual",
            accounts,
            file: IMPORT_FILE,
            format: "trades",
          },
    as_of: asOf,
    accounts: accounts.map((account) => ({ account, as_of: asOf })),
    positions: rows,
    cash,
  };
}

/** Writes `prices/<date>.yaml` through the guarded writer, as `prices set` would. */
export function putPrices(root: string, date: string, p: Prices): void {
  testWrite(root, { [`prices/${date}.yaml`]: buildPricesFile(p) });
}

/** A fresh book holding what `spec` names. */
export function computeBook(spec: BookSpec): string {
  const root = makeBook();
  if (spec.instruments !== undefined) {
    const r = setList(root, spec.instruments);
    if (!r.ok) throw new Error(`computeBook: ${JSON.stringify(r.errors)}`);
  }
  if (spec.positions !== undefined || spec.cash !== undefined) {
    storeLedgered(
      root,
      versionOf(spec.positions ?? [], spec.cash ?? [], spec.accountsAsOf),
    );
  }
  if (spec.policy !== undefined) {
    const { put } = inputDir();
    const { given, absPath } = put(
      "p.yaml",
      typeof spec.policy === "string"
        ? spec.policy
        : `${JSON.stringify(spec.policy)}\n`,
    );
    const r = setPolicy(
      root,
      AS_OF,
      {
        command: "policy set",
        profile: "interactive",
        run: null,
        now: NOW,
        pid: process.pid,
        host: HOST,
      },
      { text: "approved" },
      given,
      absPath,
      { dryRun: false },
    );
    if (!r.ok) throw new Error(`computeBook: ${JSON.stringify(r.errors)}`);
  }
  for (const [date, p] of Object.entries(spec.prices ?? {})) {
    putPrices(root, date, p);
  }
  return root;
}

const read = (rel: string) =>
  readFileSync(new URL(`../../${rel}`, import.meta.url), "utf8");

/**
 * The example book (CAP-014) at 2026-11-27: the passive-core preset, the example
 * master and prices, and the two CSV exports' rows with the instrument ids mapped
 * by hand (the CSVs name holdings by isin and symbol).
 */
export function exampleBook(): string {
  const parsed = parseBook(read("examples/book/prices-2026-11-27.yaml"));
  if (!parsed.ok) throw new Error("exampleBook: the example prices");
  const A = "DEMO-A-0001";
  const B = "DEMO-B-0002";
  return computeBook({
    instruments: read("examples/book/instruments.yaml"),
    positions: [
      pos("EQ-WORLD-A", "420", A, "61250.00"),
      pos("BOND-EUR-GOV", "643", A, "34100.00"),
      pos("EQ-WORLD-B", "920", B, "41300.00"),
      pos("EQ-EM-USD", "900", B, "27900.00", "USD"),
      pos("BOND-EUR-CORP", "340", B, "15900.00"),
    ],
    cash: [cashRow("7740.00", "EUR", A), cashRow("3610.80", "EUR", B)],
    policy: read("kit/presets/passive-core/policy.yaml"),
    prices: { "2026-11-27": parsed.value as Prices },
  });
}
