---
id: 20261127T220416Z-ba-pm-decision-4d9ddbc1
kind: decision
by: ba-pm
at: 2026-11-27T22:04:16.587Z
verified_by: 
confidence: medium
refs:
  - CAP-017
  - EPIC-001
  - FEAT-003
  - ADR-0004
  - ADR-0006
  - ADR-0007
  - ADR-0012
  - ADR-0014
  - NFR-01
  - NFR-10
  - NFR-14
  - req:FR-02
supersedes: 20261127T220027Z-ba-pm-decision-8ed92a7e
seal: sha256:d46a1f685c861f7af0e4ef50707470aed5802ee9a819f7fca300bd1094cfab2e
---

Revised ticket (supersedes the previous note for this ticket; revised for owner decisions 1 to 16, context owner-decisions) CAP-017 "positions import with dry run, account scope and all-or-nothing apply", memory-bank/plans/tickets/CAP-017.md (Workflow 03).

Column: Backlog. Size: M. Priority: P1. Epic: EPIC-001. Feature: FEAT-003.

Value: The owner updates positions by dropping a broker export. An import applied partly, or one that guesses a symbol, would corrupt every later figure (FR-02, invariant 6). Value: an import is shown as a dry run, applied whole or not at all, and scoped to one account.

Scope: 6 items; out of scope: Saved mappings (CAP-018). JSON import (CAP-019). Reconciliation (M1).

Acceptance: 6 Given/When/Then criteria, each with an observable outcome (see ticket).

NFR targets: NFR-01: 0 differing bytes between two runs on the same book, policy version and as-of, under different TZ, locale and clock, on every CI Node version (ADR-0016) on Linux and macOS; NFR-10: every validation failure exits 2 with a stable error code naming the file, line or field, and changes 0 bytes in the book (file hashes and ledger equal before and after); NFR-14: 0 core writes outside the book root; path traversal, symlinks out of the book and YAML custom tags refused; CSV formula cells kept as text.

Dependencies: CAP-010 (instrument reader). CAP-012 (approval on apply). CAP-015. CAP-016.

Readiness: Meets every Definition of Ready check. Held in Backlog only because Ready is at its WIP limit of 8 (riskiest and earliest tickets first). Move to Ready when a slot frees. ADR-0014 resolved its blockers (SA-Q14 part 2 and the head-moved mechanism).
