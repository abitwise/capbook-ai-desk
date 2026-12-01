// CAP-013 QE: the strategy sentences keep their ADR-0027 section 3 meaning.
// The engineer's test pins the policy values (criterion 3) and the citation labels
// (criterion 2), but not what each labelled sentence says: an emptied sentence, a
// changed number or two swapped sentence texts under kept labels all passed it.
// Wording may be polished (ADR-0027 section 3), so this checks meaning anchors per
// sentence, not the exact text. Synthetic data only.
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const STRATEGY = fileURLToPath(
  new URL("../../kit/presets/passive-core/strategy.md", import.meta.url),
);

/** Each sentence label, the field it states (ADR-0027 section 3), and the anchors its text must hold. */
const ANCHORS: [number, string, RegExp[]][] = [
  [1, "whole preset", [/passive core/i, /index funds/i, /no single stocks/i]],
  [2, "base_currency", [/euros?\b/i]],
  [
    3,
    "sleeves[equity-global]",
    [/\b(sixty percent|60 ?%|60 percent)/i, /global equity/i],
  ],
  [
    4,
    "sleeves[equity-em]",
    [/\b(ten percent|10 ?%|10 percent)/i, /emerging[- ]markets?/i],
  ],
  [5, "sleeves[bonds]", [/\b(twenty-five percent|25 ?%|25 percent)/i, /bond/i]],
  [
    6,
    "sleeves[cash], cash.floor",
    [/\b(five percent|5 ?%|5 percent)/i, /cash/i, /never invested/i],
  ],
  [
    7,
    "cash.excess_must_be_labelled",
    [/above the reserve/i, /no written plan/i],
  ],
  [
    8,
    "drift_band",
    [
      /\b5 percentage points/i,
      /(a quarter|25 ?%|25 percent)/i,
      /whichever comes first/i,
    ],
  ],
  [
    9,
    "limits.position_max_at_market",
    [/\b65 ?%/, /single fund/i, /at market/i],
  ],
  [10, "limits.position_max_at_cost", [/\b60 ?%/, /single fund/i, /at cost/i]],
  [11, "limits.sector_max", [/\b30 ?%/, /sector/i, /looking through/i]],
  [
    12,
    "limits.country_max",
    [/(\bhalf\b|\b50 ?%)/i, /country/i, /looking through/i],
  ],
  [
    13,
    "limits.non_base_currency_max",
    [/\b75 ?%/, /outside the euro/i, /only through equities/i],
  ],
  [14, "monitoring", [/\b7 days/, /\b45 days/, /stale/i]],
];

/** The text of each `- S<n>: ` line of strategy.md, keyed by n. */
function sentences(): Map<number, string> {
  const out = new Map<number, string>();
  for (const line of readFileSync(STRATEGY, "utf8").split("\n")) {
    const m = /^- S(\d+): (.*)$/.exec(line);
    if (m) out.set(Number(m[1]), m[2] ?? "");
  }
  return out;
}

describe("CAP-013 QE: each strategy sentence keeps its ADR-0027 meaning", () => {
  it.each(ANCHORS)(
    "S%d (%s) is a non-empty sentence holding its anchors",
    (n, _field, anchors) => {
      const text = sentences().get(n) ?? "";
      expect(text.trim().length, `S${n} has text`).toBeGreaterThan(0);
      expect(text.trimEnd().endsWith("."), `S${n} ends with a full stop`).toBe(
        true,
      );
      for (const anchor of anchors) {
        expect(text, `S${n} holds ${String(anchor)}`).toMatch(anchor);
      }
    },
  );

  it("S9 states the market cap and S10 the cost cap, not the other way round", () => {
    const s = sentences();
    expect(s.get(9) ?? "").not.toMatch(/at cost/i);
    expect(s.get(10) ?? "").not.toMatch(/at market/i);
  });
});
