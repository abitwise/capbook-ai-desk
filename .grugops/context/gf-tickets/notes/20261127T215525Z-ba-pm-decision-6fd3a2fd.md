---
id: 20261127T215525Z-ba-pm-decision-6fd3a2fd
kind: decision
by: ba-pm
at: 2026-11-27T21:55:25.860Z
verified_by: 
confidence: medium
refs:
  - CAP-011
  - EPIC-001
  - FEAT-002
  - ADR-0006
  - ADR-0007
  - NFR-10
  - NFR-14
  - req:FR-01
  - req:FR-02
supersedes: 
seal: sha256:3fab2566b4d4dffde89298718903c9e3ee0a1e5194406fd6ccebbd02c004d583
---

Ticket CAP-011 "Instrument master writer for setup and after a refused import" written to memory-bank/plans/tickets/CAP-011.md (Workflow 03 steps 1-3, 6-8).

Column: Backlog. Size: S. Priority: P1. Epic: EPIC-001. Feature: FEAT-002.

Value: Setup must create instrument entries, and after an import is refused for an unknown symbol the owner must be able to add the instrument and re-import. ADR-0007 names no command that writes `instruments.yaml` (SA-Q27). Value: the setup and update flows can complete.

Scope: 2 items; out of scope: Fund look-through sources (M4).

Acceptance: 3 Given/When/Then criteria, each with an observable outcome (see ticket).

NFR targets: NFR-10: every validation failure exits 2 with a stable error code naming the file, line or field, and changes 0 bytes in the book (file hashes and ledger equal before and after); NFR-14: 0 core writes outside the book root; path traversal, symlinks out of the book and YAML custom tags refused; CSV formula cells kept as text.

Dependencies: CAP-010. Architect decision SA-Q27 (which command writes `instruments.yaml`), in gf-arch2.

Readiness: Not Ready. Blocker: SA-Q27, the command that writes `instruments.yaml`, is being decided by the Architect in gf-arch2. Command name and flags go into this ticket when it lands.
