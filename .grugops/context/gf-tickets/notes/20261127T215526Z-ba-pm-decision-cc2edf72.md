---
id: 20261127T215526Z-ba-pm-decision-cc2edf72
kind: decision
by: ba-pm
at: 2026-11-27T21:55:26.463Z
verified_by: 
confidence: medium
refs:
  - CAP-022
  - EPIC-001
  - FEAT-004
  - ADR-0002
  - ADR-0006
  - NFR-01
  - NFR-10
  - req:FR-04
supersedes: 
seal: sha256:fe3b54c628af1e8c49e25e55d8c6835e47ef58584b5b2c1696bf0a1790cfc23f
---

Ticket CAP-022 "compute weights, drift, cash buckets and cap at market" written to memory-bank/plans/tickets/CAP-022.md (Workflow 03 steps 1-3, 6-8).

Column: Backlog. Size: M. Priority: P1. Epic: EPIC-001. Feature: FEAT-004.

Value: The owner needs to see where the portfolio stands against the strategy, with every figure from the core and no guesses (FR-04, invariants 3, 6 and 7). Value: the first numbers the status pack can quote.

Scope: 7 items; out of scope: Concentration and coverage (CAP-023). Zones and margin of safety (FEAT-020).

Acceptance: 5 Given/When/Then criteria, each with an observable outcome (see ticket).

NFR targets: NFR-01: 0 differing bytes between two runs on the same book, policy version and as-of, under different TZ, locale and clock, on Node 22/24/26, Linux and macOS; NFR-10: every validation failure exits 2 with a stable error code naming the file, line or field, and changes 0 bytes in the book (file hashes and ledger equal before and after).

Dependencies: CAP-010. CAP-014. CAP-015. CAP-021.

Readiness: Meets every Definition of Ready check. Held in Backlog only because Ready is at its WIP limit of 8 (riskiest and earliest tickets first). Move to Ready when a slot frees.
