---
id: 20261127T215526Z-ba-pm-decision-c0bda0d4
kind: decision
by: ba-pm
at: 2026-11-27T21:55:26.082Z
verified_by: 
confidence: medium
refs:
  - CAP-015
  - EPIC-001
  - FEAT-003
  - ADR-0002
  - ADR-0006
  - NFR-01
  - NFR-10
  - NFR-14
  - req:FR-02
  - req:FR-03
supersedes: 
seal: sha256:c2a29810f7bce5c7a75729de55f3dc8237893770d0850d43b325674b8f3c2060
---

Ticket CAP-015 "Position versions, heads and positions diff" written to memory-bank/plans/tickets/CAP-015.md (Workflow 03 steps 1-3, 6-8).

Column: Backlog. Size: M. Priority: P1. Epic: EPIC-001. Feature: FEAT-003.

Value: Positions must stay true over time: every version a full, immutable snapshot with origin and parent, and any two versions comparable (design section 9.2, invariant 2). Value: imports and manual changes have one store to write into, and the owner can see exactly what changed.

Scope: 4 items; out of scope: CSV import (CAP-016, CAP-017). `positions add` (CAP-020).

Acceptance: 5 Given/When/Then criteria, each with an observable outcome (see ticket).

NFR targets: NFR-01: 0 differing bytes between two runs on the same book, policy version and as-of, under different TZ, locale and clock, on Node 22/24/26, Linux and macOS; NFR-10: every validation failure exits 2 with a stable error code naming the file, line or field, and changes 0 bytes in the book (file hashes and ledger equal before and after); NFR-14: 0 core writes outside the book root; path traversal, symlinks out of the book and YAML custom tags refused; CSV formula cells kept as text.

Dependencies: CAP-005. CAP-007.

Readiness: Meets every Definition of Ready check. Held in Backlog only because Ready is at its WIP limit of 8 (riskiest and earliest tickets first). Move to Ready when a slot frees.
