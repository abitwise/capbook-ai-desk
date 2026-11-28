---
id: 20261127T220029Z-ba-pm-decision-9f4fcf0e
kind: decision
by: ba-pm
at: 2026-11-27T22:00:29.285Z
verified_by: 
confidence: medium
refs:
  - CAP-047
  - EPIC-001
  - FEAT-006
  - ADR-0010
  - NFR-03
  - NFR-10
  - req:FR-06
supersedes: 
seal: sha256:a89cf6010e617f5f39a11cb620239206bd3095bee68b430db5f137ac87aa92e7
---

New ticket CAP-047 "verify required status-pack blocks and one as-of", memory-bank/plans/tickets/CAP-047.md (Workflow 03).

Column: Backlog. Size: S. Priority: P1. Epic: EPIC-001. Feature: FEAT-006.

Value: A status pack missing a section, or mixing dates, could reach the owner looking complete. ADR-0010 makes both mechanical checks in `verify`. Value: a pack that passes `verify` holds every required section on one as-of.

Scope: 2 items; out of scope: Required blocks for later artifact kinds (their milestones).

Acceptance: 3 Given/When/Then criteria, each with an observable outcome (see ticket).

NFR targets: NFR-03: 100% of stored artifacts carry `run` and `context_pack`; every manifest names each role's pack id; every core write has exactly 1 ledger entry; NFR-10: every validation failure exits 2 with a stable error code naming the file, line or field, and changes 0 bytes in the book (file hashes and ledger equal before and after).

Dependencies: CAP-024. CAP-031.

Readiness: Meets every Definition of Ready check. Held in Backlog only because Ready is at its WIP limit of 8 (riskiest and earliest tickets first). Move to Ready when a slot frees.
