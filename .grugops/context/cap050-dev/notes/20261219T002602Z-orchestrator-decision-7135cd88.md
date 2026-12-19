---
id: 20261219T002602Z-orchestrator-decision-7135cd88
kind: decision
by: orchestrator
at: 2026-12-19T00:26:02.871Z
verified_by: 
confidence: high
refs:
  - CAP-050
  - 13ebc0e3
  - 0277a432
supersedes: 
seal: sha256:0c6f693557fae99b1ebb360269524010c25810af0c02b7df7e536bb2bcb28ce4
---

Routing: implement CAP-050.

**Inputs.** Ticket `memory-bank/plans/tickets/CAP-050.md`; Tech Lead plan 13ebc0e3 (context `cap050-tl`), which is the contract; Architect note 0277a432 (context `arch-artid`), section 1, for the id form that CAP-033 will use.

**Place.** Worktree /tmp/capdesk-cap050, branch `grugops/ticket-to-pr-CAP-050`, cut from local `main`. If it is missing, stop and report.

**Scope.** The plan's 11 files. The plan expects no E-lines: an existing test that fails is a stop.

**Stop lines.** A change to a criterion, an ADR decision or a gate part of `vitest.config.ts`; a new dependency.

**Tests.** The files you add, the light files that import the changed code, lint, typecheck and build, on core 0. If a gate holds the suite lock, build first and run tests after it ends. The plan's bounded memory probe (largest import dry run with `--run`) runs only when no gate holds the lock. No full suite.

**Hand-back.** One note in this context (`cap050-dev`), written from the main checkout, with the head commit, evidence per criterion, the plan's three choices for the reviewer, the probe result and any gap. Then run `claim.js done cap050-dev` there. Do not push, merge or move the board.
