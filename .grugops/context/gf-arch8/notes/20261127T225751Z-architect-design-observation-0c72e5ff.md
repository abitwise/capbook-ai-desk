---
id: 20261127T225751Z-architect-design-observation-0c72e5ff
kind: observation
by: architect-design
at: 2026-11-27T22:57:51.499Z
verified_by: 
confidence: high
refs:
  - ADR-0027
  - ADR-0007
  - ADR-0008
  - ADR-0010
  - ADR-0012
  - ADR-0017
  - ADR-0018
  - ADR-0021
  - ADR-0024
  - ADR-0025
  - ADR-0026
  - NFR-11
  - memory-bank/50-decisions/ADR-0027-m0-passive-core-preset.md
  - memory-bank/30-architecture.md
  - memory-bank/plans/nfr-catalog.md
supersedes: 
seal: sha256:26da39e433126d70ba40a81da1e5dc470aaff86a4e6504f8b91b4efd582da338
---

gf-arch8 artifacts (Architect/Design). Recorded as an observation, because this host refuses artifact-ref. Nothing committed; the Orchestrator commits.

New:
- memory-bank/50-decisions/ADR-0027-m0-passive-core-preset.md (status proposed, awaiting owner approval).

Amended in place (amendment paragraph in Status, edits marked "(gf-arch8)", history kept):
- ADR-0007 (CLI usage codes, FLAG_NOT_APPLICABLE vs FLAG_UNKNOWN, contract modules).
- ADR-0008 (Compliance 32 KiB with reasoning).
- ADR-0010 (inbox refs).
- ADR-0012 (adopt exception inline).
- ADR-0017 (stale reading confirmed, close currency rule, decision 8 cash sleeve).
- ADR-0018 (average cost, rounding rule, worked examples).
- ADR-0021 (rule 5 adopt exception inline, budget follow-up closed, SA-Q42 pointer).
- ADR-0024 (refusal order pointer).
- ADR-0025 (SA-Q43 confirmation).
- ADR-0026 (NOT_A_BOOK order, head-refusing builders).
- memory-bank/plans/nfr/NFR-11.md and memory-bank/plans/nfr-catalog.md (owner-confirmed target, marker removed).
- memory-bank/30-architecture.md (contract-module bullet and the gf-arch8 ADR pointer).

Not touched: board, tickets, FEAT files, src/, ticket branches. `node tools/grugops/state-check.js .` reports no findings.
No new NFR. NFR-11 owner unchanged (uat-planner with ba-pm).
