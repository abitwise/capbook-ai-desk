---
id: 20261206T075311Z-system-analyst-observation-e626cf85
kind: observation
by: system-analyst
at: 2026-12-06T07:53:11.408Z
verified_by: 
confidence: high
refs:
  - CAP-022
  - FEAT-004
  - NFR-01
  - NFR-10
  - ADR-0002
  - ADR-0006
  - ADR-0007
  - ADR-0011
  - ADR-0017
  - ADR-0027
  - 20261206T075308Z-system-analyst-observation-cea16935
supersedes: 
seal: sha256:e5891cf0d024546429d0dbcaf355c38ccba3bf4b1b73d465076d70c972e09185
---

System Analyst, subtask cap-022-sa, 2026-12-06. CAP-022 edge and error cases, and gaps against the criteria (2 of 3). The behaviour map is note 1; the questions are note 3. Measurements are from node in a scratch dir against binary64; the code reads are at main 43bc461.

EDGE CASES THE CRITERIA ALREADY PIN (checked, no gap)
- Criterion 8 holds as written. Cash abs drift 0.04999999999999999 -> 500 bp, equal to the band, so no breach. Rel 0.4999999999999999 -> 5000 bp > 2500, a breach. Equity -500 bp and -556 bp, no breach. Permanent 50, excess 50.
- Criterion 12 holds with the preset and the README.
  - V = 200551.66999999998 displays "200551.67".
  - The EM row is 26994.33 under both product orders measured: (q*c)*r and q*(c*r).
  - Permanent 10027.58, excess 1323.22.
  - Exactly one breach: equity-em relative.
- Criterion 13's cited lines in test/determinism/helper.test.ts still sit at :28-30, :36-38 and :51 at main 43bc461. LOCALES is still the 2-locale list at test/helpers/determinism.ts:7.
- Reason order, the row bound, underflow from a product, the inverse pair, a close dated after the as-of, M = 0, V netted to 0, and the 1e-12 target are each pinned by criteria 14, 15 and 19 to 23.

EDGE CASES NOT PINNED, BUT FIXED BY THE RULES AS WRITTEN (no ruling needed; the Tech Lead plan should carry a case for each)
- One instrument in two accounts: one selected close serves both rows. Each row is classified on its own, so one row can be `FIGURE_OUT_OF_RANGE` (a huge quantity) while the other is valued. Position aggregation is SA-Q69.
- The close and the rate are selected independently. A close at as-of minus 10 with a rate at as-of minus 5 is valued, and each has its own age and stale flag.
- A rate is needed only for currencies that a selected close or a cash row uses. A PRICE_NEVER instrument needs no rate, because the classification never reads the master currency (ADR-0017 d2).
- A rate for a currency nothing needs is not selected. By analogy with criterion 15, adding one should not move the `prices=` id (SA-Q72).
- `stale_price_days: 0`: age 0 is ok, age 1 is stale.
- A cash row of "0" in a currency with a rate is valued at 0 (a stored figure is 0, so this is not an underflow).
- Negative cash (an overdraft) is valued and lowers V. Its row value is checked against the 1e13 magnitude bound like any other.
- A `cash` sleeve is matched byte for byte. "Cash" or "CASH" is an ordinary sleeve, and cash rows then go on the "Cash (no sleeve)" line.
- A fresh book with base-currency cash and no prices: V = the cash, every instrument row is PRICE_NEVER, and the sleeve weights are 0. Each sleeve whose target is above its band therefore raises a drift breach, beside a low coverage count. This is correct under ADR-0017 d3. BA/PM and the Bookkeeper wording should expect it in setup.
- V above 0 is decided on binary64. A V of 1e-7 (a "0.0000001" cash row alone) displays "0.00" and still reports weights.
- Text-mode sleeve ids are owner text, so they need the quoted form (ADR-0007 gf-arch51). A sleeve id may itself be "Cash (no sleeve)".
- Account staleness (`stale_positions_days`) is not in CAP-022's scope; it belongs to the `stale` block (FEAT-006). `compute` need not show account ages.

ERROR CASES (exit 2, book unchanged unless stated)
- Usage: a positional argument, an unknown flag, `AS_OF_INVALID`, `APPROVAL_NOT_APPLICABLE`.
- Gate: `NOT_A_BOOK`, `CONFIG_INVALID`; `OUT_OF_BAND_PENDING` is kept in warnings.
- Heads: `POLICY_HEAD_NONE`, `POSITIONS_HEAD_NONE`, both (policy first), a state.yaml fault (`FILE_MISSING`/`FILE_MODIFIED`).
- Stored versions: not intact or not schema-valid gives one `FILE_MODIFIED` naming the path; over P4 gives the parse-work message; a head with no intact file gives `FILE_MISSING` with `data.missing`.
- instruments.yaml: P4 gives `the instrument master needs more parse work than the limit allows` (criterion 17).
- prices/<d>.yaml: the seven CAP-021 messages (not regular, too large, unreadable, not UTF-8, not YAML, parse work, schema).
- No `INTERNAL_ERROR` on any book the writers accept (NFR-10, gf-arch85).
- Unpinned order when several inputs are faulty. Recommend that the first fault in the fixed read order (state, policy version, positions version, instruments.yaml, prices files by ascending date) ends the command as the sole error, as criterion 17 already reads for prices. The Tech Lead plan names it.

GAPS AGAINST THE CRITERIA (each is an open question in note 3)
- No criterion defines "position" for the weights and the cap: a row, or an instrument across accounts, and whether cash rows count (SA-Q69).
- No criterion fixes the cash buckets when valued cash is below floor x V, or negative. With the preset that is a normal state: the `cash` band allows 3.75% while the floor is 5%, so cash at 4% is inside the band and under the floor (SA-Q70).
- Criterion 6 does not say whether the explicit-true excess breach needs excess > 0, or on which figure it is judged.
  - Measured: floor 0.29, V 100, cash 29 gives excess 3.552713678800501e-15, which displays "0.00". An unrounded "> 0" test would therefore breach on a displayed zero.
  - The registered EXCESS_LABELS_UNAVAILABLE message, `cash excess labels arrive in M1; until then no excess cash is checked` (src/core/policy/check.ts excessWarnings), contradicts the breach that criterion 6 has compute raise (SA-Q71).
- No ruling fixes the `compute` `data` layout or the canonical JSON behind `prices=`. CAP-023, the blocks and `verify` all depend on them (SA-Q72).
- Criterion 17 covers only a damaged file "holding a selected close". A damaged older file whose closes are all superseded gives exit 2 or exit 0 depending on which files compute reads, which is left to the Tech Lead as not a blocker (SA-Q73).
- `--as-of` earlier than the positions head's `as_of` is unspecified (SA-Q74).
- The underflow test on a single figure: Number("0." + 399 zeros + "1") is 0 (measured), and the writers accept that string (SA-Q75).
- For a target-0 sleeve the domain bullet says "both drifts", but no relative drift exists. Read literally, (w - 0)/0 = Infinity would trigger WEIGHTS_UNAVAILABLE on any held target-0 sleeve (SA-Q76).
- A hand-edited instruments.yaml can drop a held instrument, or name a sleeve the policy lacks. instruments.yaml cannot be adopted, so compute reads it as is (SA-Q77).
- Criterion 9 names no drift band, so its expected breach count is open (SA-Q78).
- The exclusion line in compute's own output, and the "Cash (no sleeve)" line when there is no valued cash (SA-Q79).
- Criterion 13's "only existing-test edits" against timeouts that the 24-run matrix may exceed (SA-Q80).

TEST-CONSTRUCTION NOTE (Tech Lead)
- main 43bc461 registers no `positions import` (CAP-017 is In Analysis), and the example CSVs map by isin and symbol (CAP-018, Backlog). The criterion 1, 2 and 12 example book is therefore built at test time through core writers: the version via `storeLedgered` (test/helpers/positions-book.ts), with the instrument ids resolved by hand, and policy, instruments and prices via their commands.
- If `data` carries the positions head id, that id depends on the version's `origin`. The CAP-022 golden then cannot equal the output of a setup-built book (CAP-043) without regenerating it. The plan should say whether `data` carries head ids.
- Warning order: the gate's OUT_OF_BAND_PENDING always comes first (main.ts). The order of EXCESS_LABELS_UNAVAILABLE and WEIGHTS_UNAVAILABLE must be fixed. Recommend: EXCESS_LABELS_UNAVAILABLE is still emitted under WEIGHTS_UNAVAILABLE, because it is a policy fact, but with no breach.

FEAT-004 EDITED (memory-bank/plans/features/FEAT-004.md, uncommitted)
- A dated marker for the cap-022 pass.
- The unvalued-reasons bullet now includes `FIGURE_OUT_OF_RANGE` and the reason order.
- A new bullet on the rate used (gf-arch81).
- The stale SA-Q45 sentence is struck through and marked answered A.
- 11 rows added, for criteria 10, 11 and 14 to 24 (the gf-arch9, gf-arch81 and gf-arch85 cases that ADR-0017's Consequences assign to the System Analyst).
- No open question was written into the table. No ADR or ticket was edited.
