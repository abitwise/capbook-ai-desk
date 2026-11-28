---
id: 20261127T215526Z-ba-pm-decision-58cddbd4
kind: decision
by: ba-pm
at: 2026-11-27T21:55:26.517Z
verified_by: 
confidence: medium
refs:
  - CAP-023
  - EPIC-001
  - FEAT-004
  - ADR-0002
  - ADR-0006
  - NFR-01
  - req:FR-04
supersedes: 
seal: sha256:2009f0de922ece75404f875d773bd8b06bda7d37c682adc0f3fb17b6abe622ef
---

Ticket CAP-023 "compute concentration and coverage gaps" written to memory-bank/plans/tickets/CAP-023.md (Workflow 03 steps 1-3, 6-8).

Column: Backlog. Size: S. Priority: P1. Epic: EPIC-001. Feature: FEAT-004.

Value: Concentration limits only mean something when the owner can see how much of the portfolio the figure covers (design section 9.1, invariant 6). Value: concentration by sector, country and non-base currency, each with its coverage percentage, and every gap listed.

Scope: 2 items; out of scope: Automated look-through sources (M4).

Acceptance: 3 Given/When/Then criteria, each with an observable outcome (see ticket).

NFR targets: NFR-01: 0 differing bytes between two runs on the same book, policy version and as-of, under different TZ, locale and clock, on Node 22/24/26, Linux and macOS.

Dependencies: CAP-022.

Readiness: Meets every Definition of Ready check. Held in Backlog only because Ready is at its WIP limit of 8 (riskiest and earliest tickets first). Move to Ready when a slot frees.
