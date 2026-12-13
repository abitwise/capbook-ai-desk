---
id: 20261213T161500Z-orchestrator-decision-5e635ec4
kind: decision
by: orchestrator
at: 2026-12-13T16:15:00Z
verified_by: 
confidence: high
refs:
  - CAP-083
  - memory-bank/plans/tickets/CAP-083.md
supersedes: 
seal: sha256:42a6a0fb03bf3e2741b260ffbead722571a256d78de7da8a1964321c997105cf
---

# Orchestrator: route CAP-083 to BA/PM for a Definition of Ready re-check (task cap-083-ba)

Request type: refinement. The owner asked on 2026-12-13 to keep agents busy, and the P1 and P2 planning work is drained or blocked. CAP-083 (P3, XS: positions diff keeps the second reference's count problem, 402 errors not 401, R62-2) has been in Backlog since 2026-11-29.

## Ask
Re-check CAP-083 against the Definition of Ready at current local main. Check whether later merges (CAP-017, CAP-123 and others) already fixed or moved the behaviour; if so, say so and recommend closing it. If it passes, move it Backlog → Ready. Otherwise record what blocks it and who owns it. Publish notes per Workflow 16, then run `claim.js done cap-083-ba`.

## Stop conditions
No local test runs. No code changes.
