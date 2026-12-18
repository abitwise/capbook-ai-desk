---
id: 20261218T234016Z-orchestrator-decision-bfc88c21
kind: decision
by: orchestrator
at: 2026-12-18T23:40:16.293Z
verified_by: 
confidence: high
refs:
  - CAP-031
  - 44280881
  - cc17c802
supersedes: 
seal: sha256:d741ca90c808f838644e862ce1cf77db5da72d40dd23e5bc391c0637119c7f48
---

Routing: score and plan CAP-031 (verify artifact front matter and computed blocks).

**Inputs.** Ticket `memory-bank/plans/tickets/CAP-031.md` (Ready, size L, P1); D-31-1 option A (note d264533f, context `owner-decisions`) and its ADR text in commit 009c60a7 (ADR-0033 decision 4, ADR-0003 step 4, ADR-0010); BA/PM note cc17c802 (context `plan-ba7`).

**Base.** Plan against CAP-046's code at 6b2f7e4c (worktree /tmp/capdesk-cap046, note 44280881, context `cap046-dev`). It is built but not yet reviewed, so name each part of it the plan relies on: a review change there can change this plan. CAP-041 (c3ef3039, in review) also adds codes; give the code pin for both landing orders.

**Task.** Score it, name the level, and write the dev tasks, tests, E-lines for QE/E2E, a T1 estimate and the collisions. Say whether it should be split.

**Open with the owner.** Criterion 10 says 7 M0 kinds; the draft in cc17c802 says 10. Plan for 10 and mark what changes if the answer is no. Decide whether `verify` on a `changes` block that compares two full-size position versions needs its own heavy case.

**Limits.** Read-only on the code and on both worktrees. No full suite and no heavy file. Do not commit, or edit the ticket or the board. Leave the uncommitted `AGENTS.md` and ADR-0035.

**Hand-back.** One note in this context (`cap031-tl`), written from the main checkout, then run `claim.js done cap031-tl` there.
