---
id: 20261127T215527Z-ba-pm-decision-bf42dea3
kind: decision
by: ba-pm
at: 2026-11-27T21:55:27.004Z
verified_by: 
confidence: medium
refs:
  - CAP-032
  - EPIC-001
  - FEAT-006
  - ADR-0003
  - NFR-03
  - NFR-10
  - req:FR-06
supersedes: 
seal: sha256:42dc103895d30869a3ab9721f5cea910919530a3586c1bfbf3ac43c1d3952a03
---

Ticket CAP-032 "verify referenced record ids" written to memory-bank/plans/tickets/CAP-032.md (Workflow 03 steps 1-3, 6-8).

Column: Backlog. Size: S. Priority: P2. Epic: EPIC-001. Feature: FEAT-006.

Value: An artifact citing a decision, signal or dossier that does not exist misleads the owner (design section 10.3). Value: such references fail `verify`.

Scope: 1 items; out of scope: The records themselves (M1 onward).

Acceptance: 1 Given/When/Then criteria, each with an observable outcome (see ticket).

NFR targets: NFR-03: 100% of stored artifacts carry `run` and `context_pack`; every manifest names each role's pack id; every core write has exactly 1 ledger entry; NFR-10: every validation failure exits 2 with a stable error code naming the file, line or field, and changes 0 bytes in the book (file hashes and ledger equal before and after).

Dependencies: CAP-031. Architect: the detection rule for what counts as a mention (FEAT-006 behaviour table).

Readiness: Not Ready. Blocker: the detection rule for a referenced id is undecided (Architect gap listed in gf-tickets). Off the M0 exit path.
