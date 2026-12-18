---
id: 20261218T225154Z-orchestrator-decision-eeec3cbb
kind: decision
by: orchestrator
at: 2026-12-18T22:51:54.976Z
verified_by: 
confidence: high
refs:
  - CAP-046
  - d264533f
supersedes: 
seal: sha256:aa3142abcfd7dbc58370af5b8e539f3e548981f7d69ae4e99d16f04560ac06e6
---

Routing: plan CAP-046 (render the changes, stale and inbox blocks).

**Inputs.** `memory-bank/plans/tickets/CAP-046.md`; Architect notes in context `arch-046-041`; BA/PM fold 7374cc86. The owner answered D-046-1 with option A on 2026-12-18 (note d264533f, context `owner-decisions`, item 7): the inbox counts `FIGURE_OUT_OF_RANGE`. That unblocks criterion 13 and the goldens. Q-046-4 is still open for the owner; say what it blocks.

**Task.** Score the ticket, name the engineer level, and write the dev tasks, tests, E-lines, T1 estimate and collisions, at local `main`. Open tickets that touch the same files: CAP-041 (codes, `DEFAULT_COMMANDS`, in review at 433c2282) and CAP-031. Check the Definition of Ready again now that the answer is in, and write the answer into the ticket.

**Limits.** Edit only the CAP-046 ticket file. Do not move the board. No test run. Leave the uncommitted text in the main checkout.

**Hand-back.** One note in this context (`cap046-tl`), then run `claim.js done cap046-tl`.
