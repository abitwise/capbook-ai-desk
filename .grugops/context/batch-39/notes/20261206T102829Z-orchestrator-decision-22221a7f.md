---
id: 20261206T102829Z-orchestrator-decision-22221a7f
kind: decision
by: orchestrator
at: 2026-12-06T10:28:29.124Z
verified_by: 
confidence: high
refs:
  - CAP-017
  - CAP-022
  - 20261206T102533Z-orchestrator-decision-a2a665f7
  - 20261206T102533Z-orchestrator-decision-fde74343
supersedes: 
seal: sha256:67e0f19c3ae165bac87c4655f82b56ef15220ccf5e95b9c9c830c586cff22eed
---

# Orchestrator Decision

## Request type
ticket-to-pr: CAP-017 and CAP-022.

## Mode/Cadence/Checkpoints
lean, kanban. Gate enforcement is blocking. open_pr is block, so the engineer never opens a PR on its own. Humans hold merge and deploy. Reduced tier.

## Activated agents
grugops-software-engineer-senior x2, on tasks cap-017-dev and cap-022-dev. 2 of queue.wip_limit 3.

## Why
Both tickets are in Ready for Dev with the DoR passing, a Tech Lead plan scoring senior with a sum of 10 (CAP-017 f5ca42ca; CAP-022 4b30db7f and 791cabbe), every build dependency on local main 43bc461, and every owner item answered (61daf04d, 2d8e0e50). The owner signed every declared existing-test edit by name (a2a665f7, fde74343). Criteria fixes: 7c9d033a and 71008d65. In Development is 2/3.

## Required inputs
The ticket bodies, the Tech Lead plans and the shared context folders cap-017 and cap-022.

## Workflow
agent-factory/workflows/04-ticket-to-pr.md.

## Board moves
CAP-017 and CAP-022: Ready for Dev -> In Development. Ready for Dev is 0/6 and In Development 2/3.

## Expected notes
One Software Engineer note per ticket, with the candidate SHA on grugops/ticket-to-pr-<ID>, the gate results (lint, typecheck, unit, build, plus the AGENTS.md test-integrity run) and each signed test edit as made. QE then runs per ticket.

## Stop conditions
- Any existing-test edit beyond the signed lists, or any removed or relaxed assertion, needs the owner by name. This includes the SA-Q80 macOS timeout fallback.
- Both tickets edit codes.test.ts and book.test.ts. Whichever merges second rebases onto main and re-declares those lines at the new base.
- The self-fix budget is 2.
- CAP-017 holds at In UAT until CAP-123 is on local main.

## Next action
Dispatch both engineers.
