---
id: 20261219T002025Z-orchestrator-decision-0f008624
kind: decision
by: orchestrator
at: 2026-12-19T00:20:25.186Z
verified_by: 
confidence: high
refs:
  - CAP-050
  - cd8534e8
  - 4684d8d4
supersedes: 
seal: sha256:188a3103031b6e8b5f85f9882af218609dde7c8c30977ca1c374e0c58e52eaf3
---

Routing: score and plan CAP-050.

**Inputs.** Ticket `memory-bank/plans/tickets/CAP-050.md` after the split (Ready, size M, P1); BA/PM note cd8534e8 (context `split50-ba`); your split note 4684d8d4 (context `m0-split-tl`).

**Base.** Local `main`. It needs no unmerged code; name the collisions with CAP-041 (182aa503), CAP-046 (6b2f7e4c), CAP-170, CAP-172 and the CAP-031 plan 33e40f32, and the recorder interface that CAP-033 will call.

**Task.** Score it, name the level, confirm the size, and write the dev tasks, tests, E-lines for QE/E2E and a T1 estimate. Add a short section on what CAP-051 builds on top, so that its plan can follow quickly.

**Stop line.** A change to a criterion or to an accepted ADR decision goes to the owner: draft it in your note only.

**Limits.** Read-only on the code. **Run no tests at all until the batch 54 gate is over:** it is close to its time limit on core 0. Do not commit, or edit the ticket or the board.

**Hand-back.** One note in this context (`cap050-tl`), then run `claim.js done cap050-tl`.
