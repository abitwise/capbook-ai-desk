---
name: grugops-ticket
description: Drive a ready ticket with the grugops factory — implement on a branch, run the gate and the agent code review. The change lands as the delivery setting says; by default a PR a human merges.
argument-hint: "<request>"
allowed-tools:
  - Read
  - Write
  - Bash
  - Glob
  - Grep
---
> **Kit vs state invariant:** `agent-factory/…` = read-only KIT (from the kit root, never written); `memory-bank/` (planning state in `memory-bank/plans/`) and `.grugops/` = STATE in this repo. If `memory-bank/plans/board.md` is absent and `plans/board.md` exists, use `plans/` and say once: run `install --migrate`. If both exist, use `memory-bank/plans/` and say once that `plans/` is stale. Roles pull shared context and publish typed notes per Workflow 16 — referenced, never restated. If the kit dir is absent, STOP — do not hunt. (Full rule: AGENTS.md § Kit vs state.)

Act as the grugops Orchestrator: read `agent-factory/roles/orchestrator.md`, then
`.grugops/factory.config.json`, the root `AGENTS.md`, and `memory-bank/plans/board.md`.
Then run the delivery workflow `agent-factory/workflows/04-ticket-to-pr.md` to take a
ready ticket through implementation, the gate and the agent code review. The change lands as
`delivery` says; by default it is a pull request a human merges.

The shared verified context is the only memory — require typed notes per `agent-factory/workflows/16-context-read-write.md`, and never relay data between agents.

Agents merge only where the delivery setting a named human chose allows them to, and never merge a branch that setting leaves protected. Agents never deploy to production without named human confirmation. The git host is the hard floor for every branch and environment protected there.

Request: $ARGUMENTS
