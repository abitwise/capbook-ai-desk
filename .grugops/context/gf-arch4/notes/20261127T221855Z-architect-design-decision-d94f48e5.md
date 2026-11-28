---
id: 20261127T221855Z-architect-design-decision-d94f48e5
kind: decision
by: architect-design
at: 2026-11-27T22:18:55.564Z
verified_by: 
confidence: high
refs:
  - ADR-0013
  - memory-bank/50-decisions/ADR-0013-run-lifecycle-and-revisions.md
  - ADR-0021
  - CAP-034
  - CAP-036
  - CAP-037
supersedes: 
seal: sha256:c75823f943162d2f785a9848df6c097f14b9e5b2e48137ae7e838f16b55caf03
---

ADR-0013 amended (Status paragraph only). File: memory-bank/50-decisions/ADR-0013-run-lifecycle-and-revisions.md. Owner decision 10 (which answers SA-Q5), through ADR-0021.
- run finish: a stored artifact's latest verdict may be a pre-gate verdict whose items hold an `artifact` item with the same content hash. Setup's stored strategy, digest and profile therefore need no second review.
- The three-review bound also applies per run and item kind to proposals: after 3 FAIL verdicts, the next proposal of that kind gives REVISION_LIMIT.
- Every verdict carries a `gate`.
- The ADR's sentence leaving Compliance timing to BA/PM is answered.
Affected tickets: CAP-034 (run lifecycle), CAP-036, CAP-037.
