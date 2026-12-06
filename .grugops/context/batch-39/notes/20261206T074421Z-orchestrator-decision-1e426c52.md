---
id: 20261206T074421Z-orchestrator-decision-1e426c52
kind: decision
by: orchestrator
at: 2026-12-06T07:44:21.483Z
verified_by: 
confidence: high
refs:
  - CAP-017
  - CAP-022
  - 20261206T074239Z-orchestrator-observation-7cac7c66
supersedes: 
seal: sha256:5b78842ef0edf0393ba52ccf02ab0cd8b2b0ec074313b47792342f318b723eee
---

# Orchestrator Decision

## Request type
refinement: CAP-017 and CAP-022 go from Ready to In Analysis (owner approval, resume note 7cac7c66).

## Mode/Cadence/Checkpoints
lean, kanban. Gate enforcement is blocking, and human_admission is off. Tier: Reduced. `Agent` is available on a default main thread, so the allowlist is held by instruction, not enforced by the runtime.

## Activated agents
grugops-system-analyst, one per ticket: tasks cap-017-sa and cap-022-sa. 2 of queue.wip_limit 3.

## Why
Both tickets pass the Definition of Ready (latest BA/PM re-checks: gf-plan94 for CAP-017 and gf-plan93 for CAP-022). Their build dependencies (CAP-014, CAP-021 and CAP-122) are on main 43bc461 (= origin/main), which contains 18da678. In Analysis is at 0/2 before this pull and 2/2 after it.

## Required inputs
The ticket bodies (memory-bank/plans/tickets/CAP-017.md and CAP-022.md), the ADRs they cite and the code on main 43bc461. CAP-017 already has a Tech Lead plan (note d56b6a9f lineage). Analysis maps the behaviour and system rules against it and does not re-plan.

## Workflow
agent-factory/workflows/refinement.md (system-analysis stage), with claims per Workflow 17 and notes per Workflow 16.

## Board moves
CAP-017 and CAP-022: Ready -> In Analysis (owner: System Analyst, since 2026-12-06). Ready is now 2/8 and In Analysis 2/2.

## Expected notes
One System Analyst note per ticket, with the ticket id in its refs, in .grugops/context/cap-017/ and .grugops/context/cap-022/. Each note covers the flows, the system rules and edge cases, any gaps found against the criteria, and the exit recommendation (In Design or Ready for Dev).

## Stop conditions
A criterion that cannot be tested, or a missing rule that needs an Architect or owner ruling: the ticket stays In Analysis and the item is named. CAP-017 keeps its hold at In UAT until CAP-123 is on local main.

## Next action
Dispatch the System Analyst on cap-017-sa and cap-022-sa. CAP-126 must not start before 2026-12-07T19:40:00Z. CAP-127 waits for batch 39 with CAP-126.
