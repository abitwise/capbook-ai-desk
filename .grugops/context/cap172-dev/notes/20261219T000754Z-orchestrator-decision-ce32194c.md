---
id: 20261219T000754Z-orchestrator-decision-ce32194c
kind: decision
by: orchestrator
at: 2026-12-19T00:07:54.638Z
verified_by: 
confidence: high
refs:
  - CAP-172
  - f883699b
  - 0288122a
supersedes: 
seal: sha256:237fa4db98b1398394c9fba06a089b1a22bc37824bec34463506a9afcaa00149
---

Routing: implement CAP-172 (a pack line starts with an ASCII letter or digit).

**Inputs.** Ticket `memory-bank/plans/tickets/CAP-172.md`; Tech Lead plan f883699b (context `cap172-tl`), which is the contract and names a ready draft of the new test; ADR-0032 decision 6 as commit 0288122a has it (read it in the main checkout: it is not on local `main` yet).

**Place.** Worktree /tmp/capdesk-cap172, branch `grugops/ticket-to-pr-CAP-172`, cut from local `main` 83d6b336; `npm ci` is done.

**Scope.** The plan's files only. E-lines: exactly E-172-1 and E-172-2 (8 tests) as the plan words them; list each with before and after for QE/E2E. Any other existing test that fails is a stop. Do not add the ADR text to this branch.

**Stop lines.** A change to a criterion, an ADR decision or a gate part of `vitest.config.ts`; a new dependency.

**Tests.** The new file, the light files that use the pack engine or name `docs/commands.md`, lint, typecheck and build, all on core 0. No full suite and no heavy file: the batch 54 gate holds the suite lock. Do not raise a timeout because of slow runs.

**Hand-back.** One note in this context (`cap172-dev`), written from the main checkout, with the head commit, evidence per criterion, the E-lines and any gap. Then run `claim.js done cap172-dev` there. Do not push, merge or move the board.
