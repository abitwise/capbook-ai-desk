---
id: 20261219T002328Z-orchestrator-decision-797f8cc1
kind: decision
by: orchestrator
at: 2026-12-19T00:23:28.675Z
verified_by: 
confidence: high
refs:
  - CAP-173
  - 3f34ebd0
  - 7d9f059c
  - e85d92a5
supersedes: 
seal: sha256:902001d20f16c6810fd49c8972eae083b437c489b3feff092847e0a4d80dc2b0
---

Routing: score and plan CAP-173 (Portfolio Analyst pack builder and the kit lines).

**Inputs.** Ticket `memory-bank/plans/tickets/CAP-173.md` (Ready); Architect note 3f34ebd0 (context `arch-prev168`), section 1: which previous status pack counts, with the fault handling, the `show` form and the cases; the CAP-028 plan 7d9f059c with its amendment e85d92a5 (contexts `cap028-tl`, `cap028-tl2`), whose builder code this ticket reuses; the CAP-031 plan 33e40f32, choice 1, for the `context --run … --json` step.

**Base.** Local `main` with CAP-041 (182aa503), CAP-046 (6b2f7e4c) and CAP-172. Say whether it can be built beside CAP-028 or only after it, and what it would cost to build beside it: this ticket is on an M0 chain.

**Task.** Score it, name the level, confirm the size, and write the dev tasks, tests, E-lines for QE/E2E and a T1 estimate. Name every kit file and line group that changes, and whether kit golden files or hashes move with them. Treat the one inference of 3f34ebd0 (a finished run that stored no pack is passed over) as a choice to confirm at review.

**Stop line.** A change to a criterion or to an accepted ADR decision goes to the owner: draft it in your note only.

**Limits.** Read-only on the code. **Run no tests until the batch 54 gate is over.** Do not commit, or edit the ticket or the board.

**Hand-back.** One note in this context (`cap173-tl`), then run `claim.js done cap173-tl`.
