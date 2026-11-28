---
id: 20261127T225745Z-architect-design-decision-20cb7821
kind: decision
by: architect-design
at: 2026-11-27T22:57:45.043Z
verified_by: 
confidence: high
refs:
  - ADR-0018
  - ADR-0017
  - ADR-0002
  - NFR-11
  - CAP-020
  - CAP-022
  - CAP-046
  - FEAT-003
  - FEAT-004
  - memory-bank/50-decisions/ADR-0018-positions-add-trade-batch.md
  - memory-bank/50-decisions/ADR-0017-valuation-gaps-and-staleness.md
  - memory-bank/plans/nfr/NFR-11.md
  - memory-bank/plans/nfr-catalog.md
supersedes: 
seal: sha256:50016f5bd3240f1f2c8ece1c8e200a370c6e09c1604b0b3bf0a606204e175d73
---

Owner decisions of the second set recorded in the ADRs (context owner-decisions, note 20261127T224416Z-orchestrator-decision-1ca3a5ae). Edited text is marked "(gf-arch8)"; history kept.

1. AVERAGE COST (3A) -> ADR-0018 decision 6 decided; the whole ADR is now accepted; CAP-020 has no ADR blocker.
- Applies to a sell leaving quantity above zero; a full sell removes the row.
- B_rest = B_prev x q_rest / q_prev, exact rational, rounded once, half to even, to scale max(scale(B_prev), 2). Removed basis = B_prev - B_rest, exact, so nothing drifts.
- decimal.ts gains one division rounded half to even, used only here; every other stored value stays unrounded.
- Normative worked examples for CAP-020: 1234.56, q 12.5, sell 5 -> "740.74"; 1.00, q 8, sell 7 -> "0.12" (tie); 1.000, q 8, sell 7 -> "0.125"; 10, q 3, sell 1 -> "6.67". Two partial sells in one batch apply in file order on the rounded value.
- M0 stores no realised gain.

2. NFR-11 (4 yes) -> memory-bank/plans/nfr/NFR-11.md target confirmed, interpretation marker and UNKNOWN - verify removed; nfr-catalog line no longer says "owner to confirm". Target unchanged: at most 3 hours in a normal month across the design 7.3 rhythm, excluding quarterly and annual reviews; setup to first status pack in one session.

3. STALE READING (5A) -> ADR-0017 decision 6 confirmed: date and age always shown, flagged stale only when age is strictly greater than stale_price_days (7). Accounts use the same rule with stale_positions_days (45): 45 days ok, 46 stale. CAP-022 criterion 3 and CAP-046 criterion 3 already match; their "awaits owner confirmation" readiness text can be dropped (BA/PM).

4. MULTI-ACCOUNT SETUP (7A) needs no ADR change: one dry run, Compliance, gate and apply per account in sequence is what ADR-0021 and ADR-0025 already state. Used in the SA-Q43 confirmation (ADR-0025 gf-arch8).

ALSO DECIDED HERE (Architect, accepted, two-way before M7), found while writing the preset: ADR-0017 decision 8, cash rows and the `cash` sleeve.
- With a policy sleeve `cash`, every valued cash row counts in its weight (next to any instrument whose sleeve is `cash`, e.g. a money-market fund); drift judged as usual.
- Without one, valued cash counts in V and in no sleeve, shown as one fixed line "Cash (no sleeve)"; not a gap, not a breach.
- Cash buckets still use cash rows only.
- No new code. Architect default; BA/PM may change it with CAP-022. Without this rule the design 9.1 example's `cash` sleeve would always weigh 0.
