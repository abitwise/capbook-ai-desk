---
id: 20261127T230447Z-system-analyst-observation-c5a1a64a
kind: observation
by: system-analyst
at: 2026-11-27T23:04:47.018Z
verified_by: 
confidence: high
refs:
  - FEAT-001
  - FEAT-004
  - FEAT-005
  - FEAT-006
  - EPIC-001
  - ADR-0007
  - ADR-0008
  - ADR-0010
  - ADR-0017
  - ADR-0021
  - ADR-0024
  - ADR-0025
  - ADR-0026
  - ADR-0027
  - CAP-007
  - CAP-022
  - CAP-026
  - CAP-027
  - CAP-028
  - CAP-029
  - CAP-033
  - CAP-043
  - CAP-046
  - CAP-051
  - memory-bank/plans/features/FEAT-001.md
  - memory-bank/plans/features/FEAT-004.md
  - memory-bank/plans/features/FEAT-005.md
  - memory-bank/plans/features/FEAT-006.md
supersedes: 
seal: sha256:13104a202f949b80fd9d7399ac6acc48fca35ea9c8d3de6b481b5a095a6a0882
---

M0 behavior map, gf-analysis5 (System Analyst): the gf-arch8 answers are folded into the `## Behavior` sections of FEAT-001, FEAT-004, FEAT-005 and FEAT-006. Only `## Behavior` was edited, and each section's header line names gf-analysis5. Scope, acceptance, open items, tickets, ADRs, the board and src/ are untouched. Nothing committed. The rows point to the ADRs and do not restate them.

FEAT-004 (ADR-0017 as amended in gf-arch8)
- Decision 8, cash sleeve: new rows for (a) a policy with a `cash` sleeve, where valued cash rows count in it next to `cash` instruments and drift is judged as usual; (b) a `cash` sleeve with no cash, where weight is 0 and drift is -target; (c) no `cash` sleeve, giving the fixed "Cash (no sleeve)" line, not a gap and not a breach; (d) a money-market fund, which counts in the sleeve but not in the buckets. The FX_NEVER cash row now also leaves the `cash` sleeve's weight. The Outputs line names the rule as an Architect default that BA/PM may change with CAP-022.
- Decision 2: a close is valued in its own `currency`, so classification never reads the master.
- Decision 6, confirmed by the owner (5A): the stale row's "awaits owner confirmation" is gone. Boundaries: 7 days ok, 8 stale; for accounts, 45 ok, 46 stale (new account row).
- Excess-cash row made precise: no unlabelled-excess breach, but a `cash` sleeve still judges drift. Raised as a new question (owner); see this folder's question note.

FEAT-005 (ADR-0026, ADR-0008, ADR-0025)
- The builder rule now replaces the UNKNOWN. A head code is given only when a required section needs the missing head. A non-required section renders the fixed "Not available: ..." line and never appears under `## Omitted`. Only portfolio-analyst/status refuses. The per-role table stays in ADR-0026.
- Table rows: Portfolio Analyst refused on a fresh book; the other four builders answer there; the Desk Lead inbox count falls back to the fixed line; the Compliance limits source falls back in order (policy head, then a policy proposal, then the fixed line); a fixed line is not omitted.
- The Compliance budget is 32 KiB (ADR-0008), still UNKNOWN - verify until CAP-027 and CAP-043 measure it. Strategy and policy stay in one verdict on a split.
- Second account from the same source: two rows, the confirmed behaviour (ADR-0025) and an early dry run caught by VERDICT_REQUIRED plus HEAD_MOVED.
- The REVISION_LIMIT row now says BA/PM is the decider. It names the extra Architect finding (the three gate-1 artifacts share item kind `artifact`) and points to the gf-arch8 recommendation.

FEAT-001 (ADR-0026, ADR-0024 rule 2, ADR-0007)
- The full refusal order replaces the UNKNOWN: (1) CLI usage checks, (2) NOT_A_BOOK, (3) PROFILE_DENIED, BOOK_LOCKED, OUT_OF_BAND_PENDING, then the step 3 codes. New rows: `--profile readonly` on a non-book gives NOT_A_BOOK (the CAP-007 test); a usage error on a non-book gives the usage code; PROFILE_INVALID is a usage check.
- Where CONFIG_INVALID sits in that order is raised as a new question (Architect).

FEAT-006 (ADR-0010, ADR-0017 decision 2, ADR-0007)
- The `inbox` refs are final: policy, positions, prices, unknowns, with no instruments= and no doctor=. The `stale` row says why it needs no instruments= ref. Stale reading confirmed.
- New rows: an `instruments set` after rendering moves no inbox or stale ref; the valuation blocks go BLOCK_STALE on `instruments`, and the inbox goes BLOCK_STALE on `unknowns` if an unknown was queued or cleared. `render inbox` and `render stale` give the head codes.
- Also folded in (it was an UNKNOWN in this section): `artifact submit --dry-run` on an ungated kind gives FLAG_NOT_APPLICABLE with field dry-run (ADR-0007, CAP-033), with a new row.
- The "submit without --run" row now points to a new question: which code a missing required flag gets (Architect).

No board move: no ticket sits in In Analysis for this subtask.
