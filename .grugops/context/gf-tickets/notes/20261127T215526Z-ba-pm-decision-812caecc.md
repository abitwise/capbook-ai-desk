---
id: 20261127T215526Z-ba-pm-decision-812caecc
kind: decision
by: ba-pm
at: 2026-11-27T21:55:26.951Z
verified_by: 
confidence: medium
refs:
  - CAP-031
  - EPIC-001
  - FEAT-006
  - ADR-0003
  - ADR-0006
  - NFR-03
  - NFR-10
  - req:FR-06
supersedes: 
seal: sha256:ca7a32afc599fc8d2442982d5026e6711fdc43e451f6520fd279a317d44c171a
---

Ticket CAP-031 "verify artifact front matter and computed blocks" written to memory-bank/plans/tickets/CAP-031.md (Workflow 03 steps 1-3, 6-8).

Column: Backlog. Size: M. Priority: P1. Epic: EPIC-001. Feature: FEAT-006.

Value: A changed digit inside a computed block must be caught mechanically, not by review (FR-06). Value: `verify` names the block and the reason.

Scope: 3 items; out of scope: Referenced record ids (CAP-032). Required sections per artifact kind (CAP-036).

Acceptance: 6 Given/When/Then criteria, each with an observable outcome (see ticket).

NFR targets: NFR-03: 100% of stored artifacts carry `run` and `context_pack`; every manifest names each role's pack id; every core write has exactly 1 ledger entry; NFR-10: every validation failure exits 2 with a stable error code naming the file, line or field, and changes 0 bytes in the book (file hashes and ledger equal before and after).

Dependencies: CAP-030.

Readiness: Meets every Definition of Ready check. Held in Backlog only because Ready is at its WIP limit of 8 (riskiest and earliest tickets first). Move to Ready when a slot frees.
