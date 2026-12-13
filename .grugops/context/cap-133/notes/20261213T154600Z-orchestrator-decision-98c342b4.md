---
id: 20261213T154600Z-orchestrator-decision-98c342b4
kind: decision
by: orchestrator
at: 2026-12-13T15:46:00Z
verified_by: 
confidence: high
refs:
  - CAP-133
  - CAP-123
  - CAP-128
  - memory-bank/plans/tickets/CAP-133.md
supersedes: 
seal: sha256:ef4748d80efa05a6a3fac207fafd11a73515b7769cc187e4d2afa61c8d494b5f
---

# Orchestrator: route CAP-133 to BA/PM for a Definition of Ready re-check (task cap-133-ba)

Request type: refinement. The owner asked on 2026-12-13 to keep agents busy, and the P1 and P2 planning work is drained or blocked. CAP-133 (P3, a structural test that positions import's parsed master cannot be reached when planScoped reads the head, R-123-1) has been in Backlog since 2026-12-08.

## Ask
Re-check CAP-133 against the Definition of Ready at current local main. Take account of CAP-128's R1 ruling (context cap-128, Architect 2abdd2f9): `readMaster` will refuse a master that repeats an id, which touches how import reads the master. If it passes, move it Backlog → Ready. Otherwise record what blocks it and who owns it. Publish notes per Workflow 16, then run `claim.js done cap-133-ba`.

## Stop conditions
No local test runs. No code changes.
