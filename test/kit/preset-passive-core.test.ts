// CAP-013 T1: the M0 passive-core preset (kit/presets/passive-core/) against ADR-0027
// section 2 (the policy values) and section 3 (the strategy sentences S1 to S14).
// Criterion 1 runs `policy validate` through run() on a fresh book; criterion 2 checks
// each field's citation by a fixed line pattern; criterion 3 parses the draft and
// compares it with the ADR-0027 values written out below. Synthetic data only: the
// values are ADR-0027's, not a real portfolio.
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { run, type Io } from "../../src/cli/main.js";
import { parseBook } from "../../src/core/model/yaml.js";
import { HOST, makeBook, NOW } from "../helpers/book.js";

const PRESET = fileURLToPath(
  new URL("../../kit/presets/passive-core/", import.meta.url),
);

/** A file of the preset, read when its check runs, so a missing file fails that check. */
const readPreset = (name: string): string =>
  readFileSync(path.join(PRESET, name), "utf8");

/** The number of strategy sentences (ADR-0027 section 3 has one row each). */
const SENTENCES = 14;

/** Each policy field that cites a sentence: its label, the sentence it cites, its line pattern. */
const CITED: [string, number, RegExp][] = [
  ["base_currency", 2, /^base_currency: /],
  ["sleeves equity-global", 3, /^ {2}- \{ id: equity-global,/],
  ["sleeves equity-em", 4, /^ {2}- \{ id: equity-em,/],
  ["sleeves bonds", 5, /^ {2}- \{ id: bonds,/],
  ["sleeves cash", 6, /^ {2}- \{ id: cash,/],
  ["cash.floor", 6, /^ {2}floor: /],
  ["cash.excess_must_be_labelled", 7, /^ {2}excess_must_be_labelled: /],
  ["drift_band", 8, /^drift_band: /],
  ["limits.position_max_at_market", 9, /^ {2}position_max_at_market: /],
  ["limits.position_max_at_cost", 10, /^ {2}position_max_at_cost: /],
  ["limits.sector_max", 11, /^ {2}sector_max: /],
  ["limits.country_max", 12, /^ {2}country_max: /],
  ["limits.non_base_currency_max", 13, /^ {2}non_base_currency_max: /],
  ["monitoring", 14, /^monitoring: /],
];

/** ADR-0027 section 2, written out. The sleeves carry no `vehicles` key. */
const ADR_0027_POLICY = {
  schema: 1,
  base_currency: "EUR",
  sleeves: [
    { id: "equity-global", target: 0.6 },
    { id: "equity-em", target: 0.1 },
    { id: "bonds", target: 0.25 },
    { id: "cash", target: 0.05 },
  ],
  drift_band: { abs_pp: 5, rel_pct: 25 },
  cash: { floor: 0.05, excess_must_be_labelled: false },
  limits: {
    position_max_at_cost: 0.6,
    position_max_at_market: 0.65,
    sector_max: 0.3,
    country_max: 0.5,
    non_base_currency_max: 0.75,
  },
  monitoring: { stale_price_days: 7, stale_positions_days: 45 },
};

/** The one line of `yaml` that matches `pattern`; zero or several matches fail. */
function fieldLine(yaml: string, label: string, pattern: RegExp): string {
  const hits = yaml.split("\n").filter((line) => pattern.test(line));
  expect(hits, `${label} matches exactly one line`).toHaveLength(1);
  return hits[0] ?? "";
}

/** The sentence numbers strategy.md states, in file order, from its `- S<n>: ` lines. */
function sentenceNumbers(strategy: string): number[] {
  return strategy
    .split("\n")
    .map((line) => /^- S(\d+): /.exec(line))
    .filter((m): m is RegExpExecArray => m !== null)
    .map((m) => Number(m[1]));
}

/** The policy draft parsed as YAML; a parse failure fails the check. */
function parsedPolicy(): unknown {
  const parsed = parseBook(readPreset("policy.yaml"));
  if (!parsed.ok) {
    throw new Error(`policy.yaml does not parse: ${parsed.reason}`);
  }
  return parsed.value;
}

describe("criterion 1: policy validate passes the preset on a fresh book", () => {
  it("exits 0 with no error, no warning and no default applied", async () => {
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
        path.join(PRESET, "policy.yaml"),
        "--book",
        root,
        "--json",
      ],
      io,
    );
    const body = JSON.parse(r.stdout) as {
      ok: boolean;
      data: { defaults_applied?: unknown };
      errors: unknown[];
      warnings: unknown[];
    };
    expect(r.code).toBe(0);
    expect(body.ok).toBe(true);
    expect(body.errors).toEqual([]);
    expect(body.warnings).toEqual([]);
    expect(body.data.defaults_applied).toEqual([]);
  });
});

describe("criterion 2: each policy field cites the strategy sentence it comes from", () => {
  it.each(CITED)("%s cites S%d and no other sentence", (label, n, pattern) => {
    const line = fieldLine(readPreset("policy.yaml"), label, pattern);
    expect(line.match(/# S\d+/g)).toEqual([`# S${n}`]);
    expect(line.endsWith(`# S${n}`)).toBe(true);
  });

  it(`strategy.md states S1 to S${SENTENCES}, one line each`, () => {
    expect(sentenceNumbers(readPreset("strategy.md"))).toEqual(
      Array.from({ length: SENTENCES }, (_, i) => i + 1),
    );
  });

  it("no citation names a missing sentence, and schema cites none", () => {
    const yaml = readPreset("policy.yaml");
    const known = new Set(sentenceNumbers(readPreset("strategy.md")));
    const cited = [...yaml.matchAll(/# S(\d+)/g)].map((m) => Number(m[1]));
    expect(cited.filter((n) => !known.has(n))).toEqual([]);
    expect(fieldLine(yaml, "schema", /^schema: /)).not.toMatch(/# S/);
  });
});

describe("criterion 3: the draft holds the ADR-0027 section 2 values", () => {
  it("parses to exactly the ADR-0027 section 2 values, four sleeves and no vehicles", () => {
    expect(parsedPolicy()).toStrictEqual(ADR_0027_POLICY);
  });

  it("the four sleeve targets sum to exactly 1", () => {
    const { sleeves } = parsedPolicy() as { sleeves: { target: number }[] };
    expect(sleeves.reduce((sum, s) => sum + s.target, 0)).toBe(1);
  });
});
