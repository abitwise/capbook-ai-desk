---
id: 20261127T225751Z-architect-design-decision-15f82a97
kind: decision
by: architect-design
at: 2026-11-27T22:57:51.450Z
verified_by: 
confidence: high
refs:
  - ADR-0027
  - ADR-0021
  - ADR-0017
  - ADR-0008
  - CAP-013
  - CAP-014
  - CAP-037
  - CAP-043
  - CAP-049
  - CAP-020
  - CAP-022
  - CAP-027
  - CAP-033
  - CAP-046
  - CAP-051
  - CAP-007
  - CAP-006
  - FEAT-004
  - FEAT-005
supersedes: 
seal: sha256:843c3f50dee5219f43dfcc5e2beb894453372efde04567e901e62aa1e21efb84
---

Open items after gf-arch8, by decider. Nothing here is decided by the Architect.

OWNER (through the Orchestrator)
- Approve or adjust the passive-core preset, ADR-0027 (status proposed). Values: EUR base; sleeves equity-global 0.60, equity-em 0.10, bonds 0.25, cash 0.05, no vehicles; drift band 5 pp / 25% relative; cash floor 0.05, excess labelling off; limits position at cost 0.60, at market 0.65, sector 0.30, country 0.50, non-base currency 0.75; stale 7 / 45 days. Each value has one strategy sentence (ADR-0027 section 3).
- On approval the Orchestrator records the answer; the Architect (or the Orchestrator's next design pass) sets ADR-0027 to accepted with any adjustments written in. That unblocks CAP-013, CAP-014, CAP-037, CAP-043, CAP-049.
- Sub-point for the owner: whether one world index fund stays under the 50% single-country cap depends on the owner's real funds (UNKNOWN - verify); adjust at gate 1 if not.

BA/PM
- SA-Q42: REVISION_LIMIT scope. Architect recommends a per-item revision scope (positions by account, mapping by source, artifact by artifact kind, policy and instruments by kind). This also fixes the three gate-1 artifacts sharing one counter. Decide, then CAP-051 picks it up and ADR-0021 rule 7 is amended.
- Ticket text to align (BA/PM owns tickets; nothing edited here):
  - CAP-027 criteria 2 and 4: 24 KiB becomes 32 KiB (ADR-0008).
  - CAP-033 readiness: the ungated --dry-run code is FLAG_NOT_APPLICABLE, field dry-run (ADR-0007).
  - CAP-051: the adopt question is answered (exempt, ADR-0024).
  - CAP-020: Decision 6 decided (average cost, ADR-0018 worked examples); no ADR blocker left.
  - CAP-022: the cash-sleeve rows (ADR-0017 decision 8), the "Cash (no sleeve)" line, a money-market fund in the sleeve but not the buckets; criterion 3 readiness note no longer awaits the owner.
  - CAP-046: criterion 3's readiness note no longer awaits the owner; criterion 5's refs are confirmed.
  - CAP-007: test NOT_A_BOOK before PROFILE_DENIED.
  - CAP-026 to CAP-029: the head-refusal builder table (ADR-0026).
  - CAP-013 readiness, after the owner answers.
- ADR-0017 decision 8 is an Architect default BA/PM may change.

SYSTEM ANALYST
- FEAT-004: the two cash-sleeve rows; the stale reading is now confirmed.
- FEAT-005: SA-Q41 cell (the builder table).
- FEAT-001: the refusal order with NOT_A_BOOK (SA-Q40).
- FEAT-006: the inbox refs (SA-Q39).
- Mark SA-Q39, SA-Q40, SA-Q41 and SA-Q43 resolved; SA-Q42 stays open with BA/PM.

TECH LEAD / ENGINEER (CAP-006): no change to the plan. The names, the FLAG_NOT_APPLICABLE reuse and the module placement are ratified. Optionally add the `artifact submit --dry-run` case to docs/commands.md when CAP-033 lands, not in CAP-006.

STILL ARCHITECT, not touched here (carried): package.json `files` field (M6); ADR-0002 Node 24.11 edition checks; the M1 rounding ADR, including whether a breach is judged on the displayed figure (gf-arch7).
