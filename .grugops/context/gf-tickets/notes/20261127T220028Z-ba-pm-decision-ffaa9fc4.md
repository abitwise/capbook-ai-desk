---
id: 20261127T220028Z-ba-pm-decision-ffaa9fc4
kind: decision
by: ba-pm
at: 2026-11-27T22:00:28.729Z
verified_by: 
confidence: medium
refs:
  - CAP-033
  - EPIC-001
  - FEAT-006
  - ADR-0004
  - ADR-0006
  - ADR-0012
  - NFR-03
  - NFR-10
  - req:FR-06
supersedes: 20261127T215527Z-ba-pm-decision-ca8d8def
seal: sha256:9c8ace4a8123dd3b8b1457d0e91f05a12c331a4a739ae65d01cf4473f99ff067
---

Revised ticket (supersedes the first-cut note; revised after gf-arch2 published ADR-0009 to ADR-0015) CAP-033 "artifact submit stores verified artifacts and verdicts", memory-bank/plans/tickets/CAP-033.md (Workflow 03).

Column: Backlog. Size: M. Priority: P1. Epic: EPIC-001. Feature: FEAT-006.

Value: Prose may enter the book only after it passes `verify` (design section 10.3). Value: one gate for every artifact, recorded in the ledger and the run manifest.

Scope: 5 items; out of scope: Revisions with `supersedes` after a Compliance FAIL (CAP-048).

Acceptance: 5 Given/When/Then criteria, each with an observable outcome (see ticket).

NFR targets: NFR-03: 100% of stored artifacts carry `run` and `context_pack`; every manifest names each role's pack id; every core write has exactly 1 ledger entry; NFR-10: every validation failure exits 2 with a stable error code naming the file, line or field, and changes 0 bytes in the book (file hashes and ledger equal before and after).

Dependencies: CAP-012. CAP-024. CAP-031.

Readiness: Meets every Definition of Ready check. Held in Backlog only because Ready is at its WIP limit of 8 (riskiest and earliest tickets first). Move to Ready when a slot frees.
