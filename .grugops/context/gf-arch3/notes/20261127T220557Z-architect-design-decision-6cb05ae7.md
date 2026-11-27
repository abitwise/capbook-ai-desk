---
id: 20261127T220557Z-architect-design-decision-6cb05ae7
kind: decision
by: architect-design
at: 2026-11-27T22:05:57.272Z
verified_by: 
confidence: high
refs:
  - NFR-11
  - memory-bank/plans/nfr/NFR-11.md
  - memory-bank/plans/nfr-catalog.md
  - EPIC-001
  - EPIC-002
supersedes: 
seal: sha256:da5f6512dbf655f889e994995edb8a66f5e51f09051df3a597c0ebbe50e93512
---

NFR-11 Owner time, target amended per owner decision 5. File: memory-bank/plans/nfr/NFR-11.md; its index line in memory-bank/plans/nfr-catalog.md is updated.

- Target: setup to first status pack in one session (unchanged). A normal month costs the owner at most 3 hours across the design 7.3 rhythm (daily, weekly and monthly rows plus event rows), excluding the quarterly and annual reviews. This replaces "under half an hour", which the owner relaxed ("Can be few hours").
- The 3-hour figure is the Orchestrator's interpretation and is marked UNKNOWN - verify until the owner confirms it.
- Verification: M0, the timed one-session acceptance run. M1+, owner time per month across the 7.3 rows that ran, with the method set by uat-planner with ba-pm. M7, unaided README run.
- Owner unchanged: uat-planner, with ba-pm for the measure.
- Catalog line: "usability: setup to first status pack in one session; normal month at most 3 hours (owner to confirm)".
