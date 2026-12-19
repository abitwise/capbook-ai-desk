---
id: 20261219T003306Z-orchestrator-decision-0a7153fa
kind: decision
by: orchestrator
at: 2026-12-19T00:33:06.671Z
verified_by: 
confidence: high
refs:
  - CAP-168
  - 650d0a12
  - 5c903094
supersedes: 
seal: sha256:90e3a35c029c0699996edf51658ddddc49858d7e6ac773f5b9bb21820d83b1a6
---

Routing: score and plan CAP-168 (a partly written ledger line or lock file is never taken as written).

**Inputs.** Ticket `memory-bank/plans/tickets/CAP-168.md` (P1, on the M0 exit list); ruling 650d0a12 (context `arch-followups`); BA/PM notes ad3a459f (`packs-ba2`) and 5c903094 (`ba-lock`): the kill case is CAP-174 now. Criterion 8 (two docs sentences) is with the owner: plan it as an optional last task.

**Base.** The batch head a68f202e (worktree /tmp/capdesk-batch54, read only), which holds CAP-041 as it will land: `writeAll` in `src/core/book/writer.ts`, and `src/core/book/ledger.ts` and `src/core/book/lock.ts`, which still ignore the `writeSync` count.

**Task.** Score it, name the level, confirm the size, and write the dev tasks, tests, E-lines for QE/E2E and a T1 estimate. Name the collisions with the plans of CAP-050 (13ebc0e3), CAP-051 (47bef408, its core half also edits `writer.ts`) and CAP-174, and the best order. Keep the plan short.

**Stop line.** A change to a criterion or to an accepted ADR decision goes to the owner: draft it in your note only.

**Limits.** Read-only. **Run no tests:** the batch 54 gate runs on core 0. Do not write in /tmp/capdesk-batch54. Do not commit, or edit the ticket or the board.

**Hand-back.** One note in this context (`cap168-tl`), then run `claim.js done cap168-tl`.
