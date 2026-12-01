// Synthetic instrument entries and books for the CAP-011 tests. No real data.
// It builds entries and calls the core in-process only: no child, no heap flag
// (ADR-0001 gf-arch73 rule 7).
import { writeFileSync } from "node:fs";
import path from "node:path";
import { setInstruments } from "../../src/core/instruments/set.js";
import { setPolicy } from "../../src/core/policy/commands.js";
import type { CliResult } from "../../src/core/result.js";
import { HOST, NOW, tempDir } from "./book.js";
import { policyText } from "./policy.js";

export const AS_OF = "2026-11-28";

/** Fixed-width ids, so each entry of one shape adds the same bytes. */
export const iid = (i: number) =>
  `I${i.toString(36).toUpperCase().padStart(5, "0")}`;

/** The four required fields: three gaps of exposure maps and one of sleeve. */
export function minimal(id: string): Record<string, unknown> {
  return { id, name: "n", type: "etf", currency: "EUR" };
}

/**
 * A sleeve and three one-key exposure maps: no gap. With `sleeve` null the
 * key is left out, so the entry has one gap, its sleeve.
 */
export function gapFree(
  id: string,
  sleeve: string | null = "growth",
): Record<string, unknown> {
  return {
    ...minimal(id),
    ...(sleeve === null ? {} : { sleeve }),
    exposures: { sector: { a: 1 }, country: { a: 1 }, currency: { a: 1 } },
  };
}

/** Every ADR-0006 field. */
export function full(id: string, sleeve = "growth"): Record<string, unknown> {
  return {
    id,
    name: `Instrument ${id}`,
    type: "etf",
    currency: "EUR",
    sleeve,
    isin: `XS${id.padEnd(10, "0")}`,
    symbol: id,
    exchange: "XAMS",
    exposures: {
      sector: { tech: 0.5, health: 0.5 },
      country: { NL: 0.25, US: 0.75 },
      currency: { EUR: 1 },
    },
  };
}

/** An input file's text: JSON flow, one line (JSON is YAML 1.2). */
export const listText = (list: unknown[]) => `${JSON.stringify(list)}\n`;

/** A working directory for input files. */
export function inputDir() {
  const cwd = tempDir();
  const put = (name: string, text: string | Uint8Array) => {
    writeFileSync(path.join(cwd, name), text);
    return { given: name, absPath: path.join(cwd, name) };
  };
  return { cwd, put };
}

const ctx = (command: string) => ({
  command,
  profile: "interactive" as const,
  run: null,
  now: NOW,
  pid: process.pid,
  host: HOST,
});

/** `instruments set` in-process: the apply with an approval, or the dry run. */
export function setList(
  root: string,
  list: unknown[] | string,
  opts: { dryRun?: boolean; maxBytes?: number; parseWorkBudget?: number } = {},
): CliResult {
  const { put } = inputDir();
  const { given, absPath } = put(
    "i.yaml",
    typeof list === "string" ? list : listText(list),
  );
  return setInstruments(
    root,
    AS_OF,
    ctx("instruments set"),
    opts.dryRun === true ? undefined : { text: "approved" },
    given,
    absPath,
    { ...opts, dryRun: opts.dryRun === true },
  );
}

/** Sets a policy head with the given sleeve ids, through the core with an approval. */
export function setHead(root: string, sleeves: string[]): void {
  const { put } = inputDir();
  const { given, absPath } = put(
    "p.yaml",
    policyText({
      schema: 1,
      base_currency: "EUR",
      sleeves: sleeves.map((id, i) => ({ id, target: i === 0 ? 1 : 0 })),
      drift_band: { abs_pp: 5, rel_pct: 25 },
      cash: { floor: 0.05 },
      limits: {
        position_max_at_cost: 0.06,
        position_max_at_market: 0.1,
        sector_max: 0.25,
        country_max: 0.2,
        non_base_currency_max: 0.3,
      },
    }),
  );
  const r = setPolicy(
    root,
    AS_OF,
    ctx("policy set"),
    { text: "approved" },
    given,
    absPath,
    { dryRun: false },
  );
  if (!r.ok) throw new Error(`setHead: ${JSON.stringify(r.errors)}`);
}
