---
id: 20261127T230608Z-architect-design-decision-8e30fc29
kind: decision
by: architect-design
at: 2026-11-27T23:06:08.359Z
verified_by: 
confidence: high
refs:
  - ADR-0002
  - ADR-0017
  - CAP-022
  - CAP-023
  - memory-bank/50-decisions/ADR-0002-determinism-enforcement.md
  - memory-bank/50-decisions/ADR-0017-valuation-gaps-and-staleness.md
supersedes: 
seal: sha256:baac8d6c0816cad73ca0cca7e6ae1011f23d4f25e28068ed3070c6f13f614dc3
---

# gf-arch9: breach comparisons use the displayed figure (owner decision 1A, third set)

Source: owner-decisions note 20261127T230124Z-orchestrator-decision-c9fc4373. Recorded normatively in ADR-0002 rule 5, "Breach comparisons" (gf-arch9). ADR-0017 gets a status pointer, a decision 4 coverage bullet and a consequence. Only ADR files were edited.

## Rule
- Both sides of every breach test are rounded through one helper, `toBasisPoints(x) = Number(formatWeight(x).replace(".", ""))`. It gives integer basis points: 4 dp of the fraction, the figure the 2-dp percentage shows. Because it calls `formatWeight`, it matches the display by construction. It uses no `**` and no `Math` function, and it throws a `RangeError` when the result is not a safe integer.
- Value sides:
  - absolute drift `w - t`;
  - relative drift `(w - t) / t`, divided first and rounded after, from unrounded parts;
  - position weight at market;
  - sector, country and non-base currency shares.
- Limit sides, each read at 4 dp through the same helper: `abs_pp / 100`, `rel_pct / 100`, `position_max_at_market`, `sector_max`, `country_max` and `non_base_currency_max`. The stored policy is unchanged, and validation gains no rule.
- Boundary: a breach means strictly greater after rounding (`Math.abs(v) > L` for drift). A value equal to its limit after rounding is not a breach.
- Monotone: a breach after rounding is always a breach before rounding. The rule never adds a breach. It removes only those where the value and the limit print the same 2-dp figure.
- Not rounded:
  - coverage: "below 100%", the exclusion line and the gap lists are decided on counts, N < M;
  - the 1e-9 tolerances;
  - amounts and costs: the excess breach is an amount test, and ADR-0018 decision 6 is unchanged;
  - the cash floor, which is not an M0 breach test;
  - ages.

## Worked examples (preset ADR-0027, measured on Node v26.12.1)
1. equity-global w 0.65, t 0.60, band 5 pp: drift 0.050000000000000044, 500 vs 500 bp. Unrounded: breach. Under the rule: not a breach.
2. cash relative w 0.0375, t 0.05, band 25%: -0.25000000000000006, -2500 vs 2500 bp. Unrounded: breach. Under the rule: not a breach.
3. bonds w 0.20, t 0.25: -0.04999999999999999, -500 vs 500 bp. Not a breach under either test.
4. bonds w 0.1999: -501 vs 500 bp. A breach under both.
5. position 0.650049, cap 0.65: 6500 vs 6500 bp. Unrounded: breach. Under the rule: not a breach.
6. sector 0.300051, max 0.30: 3001 vs 3000 bp. A breach.
7. position 0.12352, cap 0.123456: 1235 vs 1235 bp. Not a breach (the limit is read at 4 dp).
8. equity-em relative w 0.12502, t 0.10: 2502 vs 2500 bp. A breach.

## Ownership
- CAP-022 adds `toBasisPoints` to `src/core/model/num.ts`, with the ADR-0002 vector rows in `test/core/model/num.test.ts`.
- CAP-022 applies the rule to the drift bands and the cap at market. CAP-023 applies it to concentration.
- CAP-005's scope, display precision and the `formatWeight` table are unchanged.

## For BA/PM
Fold into CAP-022 and CAP-023:
- the rule and its boundary;
- the worked rows as tests;
- a golden boundary case per breach type: equal after rounding is not a breach, and 1 bp more is a breach;
- coverage decided on counts.

## Open
None from this decision. The excess-breach rounding is left to the M1 cash-labels ADR.
