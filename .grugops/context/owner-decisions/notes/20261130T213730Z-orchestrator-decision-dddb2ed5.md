---
id: 20261130T213730Z-orchestrator-decision-dddb2ed5
kind: decision
by: orchestrator
at: 2026-11-30T21:37:30.149Z
verified_by: 
confidence: high
refs:
  - CAP-011
  - CAP-108
  - ADR-0026
  - ADR-0009
supersedes: 
seal: sha256:61f7fdd17321ce278831ce542a918128a5d437fb1379ff8f90c21942fef80714
---

Owner decisions, 2026-11-30 (verbatim: "1. option A ; 2. yes"):

1. U1 (gf-arch76, CAP-011) OPTION A APPROVED: every reader refuses an unknowns.yaml larger than 16777216 bytes (same constant as the master; FILE_MODIFIED with file: unknowns.yaml), and instruments set refuses a write that would build a larger one (VERSION_TOO_LARGE check 3, message "the new unknowns list would be larger than 16777216 bytes", with its hint). The "(gf-arch76, owner-pending)" texts in ADR-0026 and ADR-0009 are now owner-approved.
2. CAP-108 E-1 SIGNED IN ADVANCE: test/cli/doctor.test.ts:920 (the `it(` of the "install list shape" INSTALL_DRIFT test, at 569920f) gains an explicit `{ timeout: T }`, T sized by CAP-108 criterion 3 (max of 4x alone and 2x under load, rounded up to 5 s, 10 s to 60 s). Nothing else in that test moves. Fast track: E-1 is built and merged alone, ahead of the survey; the survey's other lines still need the owner's sign-off by name.
