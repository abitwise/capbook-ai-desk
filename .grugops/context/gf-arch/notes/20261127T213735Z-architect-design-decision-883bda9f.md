---
id: 20261127T213735Z-architect-design-decision-883bda9f
kind: decision
by: architect-design
at: 2026-11-27T21:37:35.972Z
verified_by: 
confidence: high
refs:
  - memory-bank/plans/nfr-catalog.md
  - NFR-01
  - NFR-02
  - NFR-03
  - NFR-04
  - NFR-05
  - NFR-06
  - NFR-07
  - NFR-08
  - NFR-09
  - NFR-10
  - NFR-11
  - NFR-12
  - NFR-13
  - NFR-14
supersedes: 20261127T213707Z-architect-design-decision-629bf0fc
seal: sha256:0df8ff4b7a22defcb5c684f8632fa575bc6005a128738f935f0938cd26399f28
---

Restates 20261127T213707Z-architect-design-decision-629bf0fc with the ticket-shaped refs (WF-00, O-n) removed, because the trace renderer reads them as ticket ids. Content unchanged.

NFRs seeded (Workflow 00 step 9): one file each under memory-bank/plans/nfr/, one index line each in memory-bank/plans/nfr-catalog.md; `node tools/grugops/state-check.js .` reports no findings.

Design NFR-01..NFR-11 keep their design ids. Owners: NFR-01 Determinism tech-lead; NFR-02 Portability qe-e2e; NFR-03 Auditability tech-lead; NFR-04 Safety security-nfr; NFR-05 Quiet monitoring qe-e2e (M2); NFR-06 Cost tech-lead (M2); NFR-07 Bounded context qe-e2e (budgets by architect-design); NFR-08 Privacy security-nfr; NFR-09 Simplicity tech-lead; NFR-10 Failure behaviour tech-lead; NFR-11 Owner time uat-planner with ba-pm.

Added, each grounded in the design: NFR-12 Dependency licences (design §16; owner release-manager; CI licence gate); NFR-13 Platform support (design §18 call 2 + ADR-0001; Node >=22.13/24/current on Linux and macOS; Windows UNKNOWN - verify; owner tech-lead); NFR-14 Untrusted input handling in the core (design §11; owner security-nfr).

Not added: a CLI latency target and an accessibility target — the design states neither, so adding one would invent a constraint (see the O-15 config claim).
