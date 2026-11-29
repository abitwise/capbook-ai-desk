---
id: 20261129T234659Z-orchestrator-failed-attempt-2e1188e2
kind: failed-attempt
by: orchestrator
at: 2026-11-29T23:46:59.933Z
verified_by: 
confidence: high
refs:
  - memory-bank/plans/board.md
supersedes: 
seal: sha256:83751aaa23fe3b1c5662eccf9916018154613a852eb7462d72d259bf042fc70e
---

Failed attempt, Orchestrator board edits, 2026-11-29. Some of my scripted board moves used unanchored patterns, `## In Development \(WIP (\d+)/3\)` and `## Blocked[^\n]*\n`. These also match the indented example headings in the board's comment block (line 18-20), which come before the real columns.
Effects found and fixed in 097b42f:
- the comment example "In Development (WIP 1/3)" drifted to -1/3 over several edits;
- the CAP-075 row landed inside the comment block, not under the real Blocked heading.
Every real column's live count was re-counted from its rows and matched, so no WIP limit was breached. state-check does not see text inside the comment block.
Rule from now on: anchor every heading pattern at the line start (re.M with `^## `), and after a move, check that the row sits under the intended heading.
