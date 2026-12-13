---
id: 20261213T134500Z-orchestrator-decision-1f638b7d
kind: decision
by: orchestrator
at: 2026-12-13T13:45:00Z
verified_by: 
confidence: high
refs:
  - CAP-128
  - CAP-017
  - CAP-022
  - CAP-023
  - CAP-018
  - CAP-020
  - memory-bank/plans/tickets/CAP-128.md
supersedes: 
seal: sha256:86420c4f337eeabd2d059429d3fd8d3a66daf0eba6d08136154a9b13848440c3
---

# Orchestrator: route CAP-128's DoR blocker (the R1 or R2 ruling) to the Architect (task cap-128-arch)

Request type: refinement (design step). The owner asked on 2026-12-13 to keep agents busy. CAP-128 (P2, one no-pick rule for a repeated instrument id across every master reader) names the Architect ruling, R1 or R2 with the ADR amendments, as its only DoR blocker. Its build prerequisites, CAP-022 and CAP-017 merged to main, now hold.
- R1 (the Architect's earlier lean): `readMaster` refuses a repeated id with one FILE_MODIFIED (`file: instruments.yaml`) and a fixed message, and ADR-0006 is amended so that ids are unique.
- R2: the reads keep answering, and each reader gets a no-pick rule.
The details are in the ticket.

## Ask
Rule R1 or R2 with the tradeoff, at current local main. Account for CAP-023, now in Ready for Dev planning: it reads the master's exposure maps, and its plan is being written now (task cap-023-tl). List the existing-test edits each option implies; under R1 these include CAP-017's AMBIGUOUS_ID cases, which the owner signs by name. Mark any one-way or owner item. Publish notes per Workflow 16 with CAP-128 in refs, then run `claim.js done cap-128-arch`. After that, BA/PM folds the ruling in and re-checks.

## Coordination
Tech Leads on cap-023-tl and cap-086-tl are working at the same time; no other Architect is running. Amend existing ADRs. If you create a new ADR, list `memory-bank/50-decisions/` right before you create it and right before you commit.

## Stop conditions
No local test runs. No code changes.
