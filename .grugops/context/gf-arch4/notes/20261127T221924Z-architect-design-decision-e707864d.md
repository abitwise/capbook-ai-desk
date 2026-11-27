---
id: 20261127T221924Z-architect-design-decision-e707864d
kind: decision
by: architect-design
at: 2026-11-27T22:19:24.582Z
verified_by: 
confidence: high
refs:
  - ADR-0013
  - memory-bank/50-decisions/ADR-0013-run-lifecycle-and-revisions.md
  - ADR-0021
  - CAP-025
  - CAP-048
  - CAP-036
  - CAP-037
supersedes: 20261127T221855Z-architect-design-decision-d94f48e5
seal: sha256:876520d6e431a11b9dab1aafada63ad97c4fee60c87c88b77ffeae05812415e0
---

Supersedes 20261127T221855Z-architect-design-decision-d94f48e5, which mislabelled CAP-034 as the run-lifecycle ticket. It is CAP-025.

ADR-0013 amended (Status paragraph only). File: memory-bank/50-decisions/ADR-0013-run-lifecycle-and-revisions.md. Owner decision 10 (which answers SA-Q5), through ADR-0021.
- run finish: a stored artifact's latest verdict may be a pre-gate verdict whose items hold an `artifact` item with the same content hash. Setup's stored strategy, digest and profile therefore need no second review.
- The three-review bound also applies per run and item kind to proposals: after 3 FAIL verdicts, the next proposal of that kind gives REVISION_LIMIT.
- Every verdict carries a `gate`.
- The ADR's sentence leaving Compliance timing to BA/PM is answered.

Affected tickets:
- CAP-025: run finish matching by content hash.
- CAP-048: the REVISION_LIMIT count for proposals, next to the artifact chains.
- CAP-036, CAP-037: verdicts carry `gate`.
