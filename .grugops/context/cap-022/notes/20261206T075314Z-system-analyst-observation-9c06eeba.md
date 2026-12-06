---
id: 20261206T075314Z-system-analyst-observation-9c06eeba
kind: observation
by: system-analyst
at: 2026-12-06T07:53:14.707Z
verified_by: 
confidence: medium
refs:
  - CAP-022
  - FEAT-004
  - ADR-0002
  - ADR-0006
  - ADR-0007
  - ADR-0011
  - ADR-0014
  - ADR-0017
  - ADR-0027
  - 20261206T075308Z-system-analyst-observation-cea16935
  - 20261206T075311Z-system-analyst-observation-e626cf85
  - 20261206T074421Z-orchestrator-decision-1e426c52
supersedes: 
seal: sha256:857b516db6e8f79a10a9155902fa8b773d0f6d248dfb2f04de48e1aa963f4334
---

System Analyst, subtask cap-022-sa, 2026-12-06. CAP-022 open questions and exit recommendation (3 of 3). Labels continue from SA-Q68. Each question gives an owner, a severity and a recommended default. None is guessed into the behaviour map (note 1). Evidence is in note 2.

FOR THE ARCHITECT
- SA-Q70 (medium; ADR-0017 d7/d8, design 9.1). Cash buckets when valued cash C < floor x V, or C < 0 with V > 0.
  - "permanent = floor x V; the rest is excess" then shows a permanent bucket larger than the cash held, and a negative excess. M0 has no floor breach (ADR-0002 rule 5 "Cash floor").
  - This is common, not degenerate: with the ADR-0027 preset, cash at 4% of V is inside the `cash` band (3.75% to 6.25%) and below the 5% floor.
  - Options: (a) permanent = floor x V, excess = C - floor x V, shown as negative; (b) permanent = min(C, floor x V), excess = max(0, C - floor x V), with a shortfall figure.
  - Recommend (b) and a criterion. Under (a) the M1 labelling would see a negative "excess".
- SA-Q71 (low-medium; ADR-0002 rule 5 "Amounts and costs", ADR-0017 d7). The explicit-true unlabelled-excess breach. Three parts:
  - (i) Is a breach raised only when excess > 0? Recommend yes.
  - (ii) Is it judged on the unrounded amount or on the displayed cents? Measured: floor 0.29, V 100, cash 29 gives excess 3.55e-15, displayed "0.00". An unrounded test breaches on a displayed zero, the same disagreement rule 5 removed for shares. Recommend: breach when `formatAmount(excess)` is above "0.00".
  - (iii) The registered message reads `cash excess labels arrive in M1; until then no excess cash is checked`, which is wrong for `compute`, where criterion 6 raises a breach. Rule whether compute gets its own fixed message (BA/PM wording), and name its `file` and `field`. Recommend the stored version path and `cash.excess_must_be_labelled`.
- SA-Q72 (medium; ADR-0007-type contract, as SA-Q68 ruled for `positions diff`). The `compute` `data` layout and the canonical JSON behind `prices=`. CAP-023 extends `data`; CAP-027, CAP-028, CAP-030 and `verify` hash the selection. A later change becomes BLOCK_STALE on stored artifacts. Name:
  - the keys, with non-integers as decimal strings (rule 4);
  - list orders: sleeves in policy order or byCodeUnit; rows by (account, instrument) and (account, currency);
  - sleeve-keyed and instrument-keyed figures as lists or rule 3 (gf-arch16) objects;
  - "Cash (no sleeve)" as its own field;
  - the fixed limit text, and the relative-drift text for a target-0 sleeve;
  - what `data` omits under WEIGHTS_UNAVAILABLE (absent keys or null);
  - whether head ids are in `data`.
  For the selection, name: the entry fields (instrument, date, close, currency; base, quote, date, rate); whether held-but-unpriced instruments appear; that only needed rates are in it, so an unneeded rate leaves the id unchanged.
  The Architect may delegate any part to the Tech Lead plan, with BA/PM adding criteria.
- SA-Q73 (medium; ADR-0011 gf-arch81 E5, ADR-0006). Which prices files compute reads, which fixes the exit code on a damaged file that holds no selected close.
  - Reading every file dated on or before the as-of gives exit 2. Reading newest-first and stopping once every held instrument and needed rate is selected gives exit 0 with only OUT_OF_BAND_PENDING.
  - Also rule: `prices/` entries that are not `<real ISO date>.yaml` (for example 2026-02-30.yaml, notes.txt, a directory, a link); a `prices/` that cannot be listed (the policy set precedent is FILE_MODIFIED, `the directory cannot be listed (<ERRNO>)`); and a missing `prices/`.
  - Recommend: read every real-date file on or before the as-of, by ascending date, where the first fault ends the command; never read a later file; ignore other names (the scan reports them); a missing `prices/` means no prices; a listing failure is one FILE_MODIFIED. Add a criterion for the superseded damaged file.

FOR BA/PM
- SA-Q69 (medium). What is a "position" for the position weights and the cap at market: a row (account, instrument), or an instrument summed over accounts? And are cash rows positions for the cap?
  - ADR-0027 S9 reads "No single fund is more than 65% of the portfolio at market value", and the example README says "largest single instrument". Both read as one instrument, but the example holds each instrument in one account, so no fixture tells them apart.
  - Recommend: one instrument, its valued rows summed. Cash rows and the "Cash (no sleeve)" line are never tested against the cap.
  - Criterion: one instrument held in two accounts at 0.40 and 0.30 of V, against 0.65, gives exactly 1 breach (7000 bp vs 6500).
- SA-Q74 (low). `--as-of` earlier than the positions head `as_of`, or an account's: today's rows are valued at older prices.
  - Refuse, warn, or proceed? ADR-0014 AS_OF_BEFORE_HEAD covers imports only.
  - Recommend: proceed with no new code, since compute is a pure function of the head and the as-of, and record it. The `stale` block ticket handles the negative account ages.
- SA-Q78 (low). Criterion 9 names no drift band. Under the preset's 5 pp band, its equity sleeve at -10 pp is an absolute-band breach, while relative -10% is inside 25%. Name the band and the exact breaches expected.
- SA-Q79 (low). Two output questions, with recommendations:
  - Does compute's own output carry "Excludes N unvalued holdings (see coverage)."? FEAT-004 says each weight-based output does; the ticket defers the line to CAP-030 blocks. Recommend: blocks only, since compute already shows the count.
  - Is the "Cash (no sleeve)" line shown as 0.00 or left out when there is no valued cash? Recommend: shown whenever the policy has no `cash` sleeve, so the line count stays fixed.
- Wording for SA-Q71(iii) once the Architect rules.

FOR THE TECH LEAD PLAN (readings; no ruling needed unless the Architect disagrees)
- SA-Q75 (low). "None of its stored figures is 0" is decided on the stored string (the ZERO pattern of src/core/prices/file.ts), not on `Number()`. So a base-currency cash row of "0." + 399 zeros + "1" (Number 0, measured) is FIGURE_OUT_OF_RANGE, not valued at 0.00. Add a case.
- SA-Q76 (low). For a target-0 sleeve no relative drift is computed, shown as a number, judged or domain-checked (ADR-0002 rule 5 table: "sleeve with target > 0"). Otherwise Infinity would trigger WEIGHTS_UNAVAILABLE on every held target-0 sleeve. Add a case: a target-0 sleeve holding 5% of V.
- SA-Q77 (low). After a hand edit of instruments.yaml, a held instrument missing from it, or one whose sleeve is not a policy sleeve, counts in V and is listed as a no-sleeve gap, with OUT_OF_BAND_PENDING. Never INTERNAL_ERROR. Add a case.
- SA-Q80 (low). Criterion 13 allows only helper.test.ts :28-30, :36-38 and :51 to change.
  - The describe at :27 has `timeout: 60_000`, and the :26 comment says "11 matrix runs of 12".
  - Five more files call assertDeterministic under 30 s and 60 s timeouts: contract.test.ts (5 calls), contract-qe-r2 (4), contract-qe (2), positions-diff (2), cap062-qe (2).
  - Doubling to 24 runs may exceed those timeouts on macOS CI: UNKNOWN - verify. Measure; any timeout or comment change is an extra declared existing-test edit that needs the owner's sign-off by name.
- The read-fault order, the warning order and the example-book builder are in note 2.

EXIT RECOMMENDATION: not Ready for Dev. Move CAP-022 to In Design for the Architect (SA-Q70, SA-Q71, SA-Q72, SA-Q73). BA/PM can take SA-Q69, SA-Q74, SA-Q78 and SA-Q79 in parallel. The behaviour, the states and the edge cases are recorded (notes 1 and 2), so the System Analyst's part is done. SA-Q69, SA-Q70 and SA-Q71 change figures or breaches the owner sees in every status pack, and no criterion can be written for them until they are ruled. SA-Q72 and SA-Q73 fix cross-ticket contracts and exit codes. The Tech Lead items (SA-Q75 to SA-Q77, SA-Q80) do not block design and can go into the plan after the rulings. If the Orchestrator applies its stop rule ("a missing rule that needs an Architect or owner ruling: the ticket stays In Analysis"), the same items stand, under the same owners. No owner question is raised directly: each item has a recommended default that BA/PM or the Architect can adopt. SA-Q69 can be settled from the owner's approved ADR-0027 sentence S9.
