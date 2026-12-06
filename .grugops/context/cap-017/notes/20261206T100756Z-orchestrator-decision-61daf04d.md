---
id: 20261206T100756Z-orchestrator-decision-61daf04d
kind: decision
by: orchestrator
at: 2026-12-06T10:07:56.713Z
verified_by: 
confidence: high
refs:
  - CAP-017
  - 20261206T080511Z-ba-pm-observation-437eae9f
  - 20261206T080549Z-orchestrator-decision-e6d7fef9
supersedes: 
seal: sha256:02987174270a1bc15589804e2b02b5d2c84810a80e6d106461530c72e16d3d4f
---

Owner Olger replied "Accept all four defaults, then run the Tech Lead plans" after the Orchestrator listed the four owner items and their defaults. He accepted the two items marked Needs-human in BA/PM note 437eae9f.

(B2) A header-only import file is accepted with no warning. The import replaces the account's rows whole (ADR-0014), and the dry-run diff lists every removed row before approval. Criterion 34 stands as written, and no ADR-0026 amendment is needed.

(A4) He accepts, for M0, the risk that a mistyped future --as-of leaves the account refusing every later import with a true date (AS_OF_BEFORE_HEAD) and cannot be undone in M0. No correction ticket is raised and no criterion changes. Criterion 31 keeps the dry-run diff showing the new date before approval.

The Tech Lead re-plan of CAP-017 can now go ahead.
