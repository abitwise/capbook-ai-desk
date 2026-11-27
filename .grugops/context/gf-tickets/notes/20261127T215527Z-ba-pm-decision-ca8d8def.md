---
id: 20261127T215527Z-ba-pm-decision-ca8d8def
kind: decision
by: ba-pm
at: 2026-11-27T21:55:27.055Z
verified_by: 
confidence: medium
refs:
  - CAP-033
  - EPIC-001
  - FEAT-006
  - ADR-0004
  - ADR-0006
  - NFR-03
  - NFR-10
  - req:FR-06
supersedes: 
seal: sha256:0a1c1015137ce0d9742b391493a63a330b5a6fdb0ab07c7e768dd749b9b359ad
---

Ticket CAP-033 "artifact submit stores verified artifacts and verdicts" written to memory-bank/plans/tickets/CAP-033.md (Workflow 03 steps 1-3, 6-8).

Column: Backlog. Size: M. Priority: P1. Epic: EPIC-001. Feature: FEAT-006.

Value: Prose may enter the book only after it passes `verify` (design section 10.3). Value: one gate for every artifact, recorded in the ledger and the run manifest.

Scope: 4 items; out of scope: What happens when Compliance fails a stored status pack (SA-Q18, CAP-036).

Acceptance: 4 Given/When/Then criteria, each with an observable outcome (see ticket).

NFR targets: NFR-03: 100% of stored artifacts carry `run` and `context_pack`; every manifest names each role's pack id; every core write has exactly 1 ledger entry; NFR-10: every validation failure exits 2 with a stable error code naming the file, line or field, and changes 0 bytes in the book (file hashes and ledger equal before and after).

Dependencies: CAP-024. CAP-031.

Readiness: Meets every Definition of Ready check. Held in Backlog only because Ready is at its WIP limit of 8 (riskiest and earliest tickets first). Move to Ready when a slot frees.
