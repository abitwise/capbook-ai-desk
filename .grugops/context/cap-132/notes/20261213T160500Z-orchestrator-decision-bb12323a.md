---
id: 20261213T160500Z-orchestrator-decision-bb12323a
kind: decision
by: orchestrator
at: 2026-12-13T16:05:00Z
verified_by: 
confidence: high
refs:
  - CAP-132
  - memory-bank/plans/tickets/CAP-132.md
supersedes: 
seal: sha256:3da8b2c0313af94455845228dfb9ff5c43cd23213531f091c5ddfdff80fc51c4
---

# Orchestrator: route CAP-132 to BA/PM for a Definition of Ready re-check (task cap-132-ba)

Request type: refinement. The owner asked on 2026-12-13 to keep agents busy, and the P1 and P2 planning work is drained or blocked. CAP-132 (P3, FIFO-open tests fail by name within a spawn timeout when O_NONBLOCK is dropped, not at the CI kill bound; G-1) has been in Backlog since 2026-12-08.

## Ask
Re-check CAP-132 against the Definition of Ready at current local main. Account for the CI job limits and timeouts set since then (CAP-134 job limit 75 min; the CAP-112 timeout rule as CAP-135 to CAP-140 applied it). If it passes, move it Backlog → Ready. Otherwise record what blocks it and who owns it. Publish notes per Workflow 16, then run `claim.js done cap-132-ba`.

## Stop conditions
No local test runs. No code changes.
