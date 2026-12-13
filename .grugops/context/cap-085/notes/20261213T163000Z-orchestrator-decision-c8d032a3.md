---
id: 20261213T163000Z-orchestrator-decision-c8d032a3
kind: decision
by: orchestrator
at: 2026-12-13T16:30:00Z
verified_by: 
confidence: high
refs:
  - CAP-085
  - memory-bank/plans/tickets/CAP-085.md
supersedes: 
seal: sha256:637d3e634b909c5f09df05bcb9c6a1161ce650e5fc2447c88327e08146e0929e
---

# Orchestrator: route CAP-085 to BA/PM for a Definition of Ready re-check (task cap-085-ba)

Request type: refinement. The owner asked on 2026-12-13 to keep agents busy. CAP-085 (P3, XS: measure the minimum heap of positions diff's NFR-15 T7 cases and record the margin, R62-4) has been in Backlog since 2026-11-29.

## Ask
Re-check CAP-085 against the Definition of Ready at current local main. Note that the owner's one-core local-run rulings (ae6bfbfd, 9ee91abd) bound any heap measurement, and that CAP-022 and CAP-123 already measured heap headroom with heavy child tests. Check whether those measurements already cover T7, and if so recommend closing it. If it passes, move it Backlog → Ready. Otherwise record what blocks it. Publish notes per Workflow 16, then run `claim.js done cap-085-ba`.

## Stop conditions
No local test runs. No code changes.
