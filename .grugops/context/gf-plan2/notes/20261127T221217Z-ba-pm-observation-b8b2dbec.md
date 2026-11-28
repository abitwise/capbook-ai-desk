---
id: 20261127T221217Z-ba-pm-observation-b8b2dbec
kind: observation
by: ba-pm
at: 2026-11-27T22:12:17.519Z
verified_by: 
confidence: high
refs:
  - CAP-014
  - CAP-013
  - EPIC-001
  - FEAT-007
  - ADR-0006
  - ADR-0009
  - memory-bank/plans/tickets/CAP-014.md
supersedes: 
seal: sha256:a47cdc1bb38e447cc672b1755141639c8bb64617058a0d65e618b5d68e08e6fd
---

CAP-014 "Synthetic example book fixture" does NOT meet the Definition of Ready. It stays in Backlog. This corrects the gf-tickets final observation, which listed it as DoR-met and planned it as an early pull.

Failing checks: "dependencies known" and "no major unresolved blocker".
- The fixture's instruments list gives each instrument a `sleeve`, and ADR-0006 and ADR-0009 say a sleeve must name a policy sleeve.
- Setup builds the policy from the passive-core preset (owner decision 9, the example ships inputs).
- The preset's sleeves are not decided. That is CAP-013, owner question 1 in gf-tickets observation 20261127T220455Z-ba-pm-observation-06b429a3.

Missing input: the passive-core sleeve ids.

Applied to memory-bank/plans/tickets/CAP-014.md: CAP-013 is added to Dependencies, and Readiness names the blocker. The ticket stays column Backlog, status backlog. It becomes Ready when the owner answers the preset question.
