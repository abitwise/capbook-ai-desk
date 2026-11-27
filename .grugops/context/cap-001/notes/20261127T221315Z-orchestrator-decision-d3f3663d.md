---
id: 20261127T221315Z-orchestrator-decision-d3f3663d
kind: decision
by: orchestrator
at: 2026-11-27T22:13:15.920Z
verified_by: 
confidence: high
refs:
  - CAP-001
supersedes: 
seal: sha256:ff638e134fbb514d6d2e70fb76a9d28f4355fd4b67ad26509fd827e176a759ff
---

Subtask cap-001-plan — Workflow 04 step 2, Tech Lead, for CAP-001 (Toolchain scaffold with lint, typecheck, test, build and licence gate).

The Orchestrator confirmed CAP-001 against the Definition of Ready (Workflow 04 step 1): problem, scope/out-of-scope, five Given/When/Then criteria with observable exit codes, no dependencies, NFR-01/08/09/12/13 with measurable targets, test notes, size M, priority P1 — all present.

Read: `memory-bank/plans/tickets/CAP-001.md`, ADR-0001, ADR-0002, ADR-0016, the NFR files it names, and contexts `gf-tickets`, `gf-plan2`, `gf-arch`, `gf-arch3`.
Scope: write the dev tasks, score them on `agent-factory/checklists/complexity-rubric.md`, name the engineer level and adapter, publish the plan as a `decision` note (refs CAP-001 plus its ADR/NFR ids), and add a short `## Tech Lead plan` section to the ticket body. The ticket stays in Ready for Dev; the Orchestrator makes the pull.
Note for the plan: this is the first code in the repo; the engineer works on its own branch off `grugops/bootstrap-greenfield-capdesk` (the planning branch, not yet merged to main). The exact commands that worked must be recorded for the AGENTS.md Scribe.
Refs discipline: only real CAP-, ADR-, NFR-, FEAT-, EPIC- ids and file paths.
Commit: none.
