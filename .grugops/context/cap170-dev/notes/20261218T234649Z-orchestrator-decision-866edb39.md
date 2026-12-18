---
id: 20261218T234649Z-orchestrator-decision-866edb39
kind: decision
by: orchestrator
at: 2026-12-18T23:46:49.398Z
verified_by: 
confidence: high
refs:
  - CAP-170
  - 95f0794b
supersedes: 
seal: sha256:7a948463b02d2e9b782eee3e7bb6e4135b6e3d4e88ba5331b3448515baa95bc0
---

Routing: implement CAP-170 (init refuses a repository whose only history is a linked worktree's detached HEAD).

**Inputs.** Ticket `memory-bank/plans/tickets/CAP-170.md`; Tech Lead plan 95f0794b (context `cap170-tl`), which is the contract; the "(OQ-170-1)" clause in ADR-0026.

**Place.** Worktree /tmp/capdesk-cap170, branch `grugops/ticket-to-pr-CAP-170`, cut from local `main`; `npm ci` is done.

**Scope.** The plan's 3 files only: `src/core/book/git.ts`, `docs/commands.md` line 156 and the new `test/cli/cap170-init-worktree.test.ts`. No E-lines: an existing test that fails is a stop.

**Stop lines.** A change to a criterion, an ADR decision or a gate part of `vitest.config.ts`; a new dependency.

**Tests.** The new file, the light files that import the changed code, lint, typecheck and build, all on core 0. No full suite and no heavy file: the batch 54 gate holds the suite lock. Do not raise a timeout because of slow runs.

**Hand-back.** One note in this context (`cap170-dev`), written from the main checkout, with the head commit, evidence per criterion (and for the deleted directory and the failing `git worktree list`), and any gap. Then run `claim.js done cap170-dev` there. Do not push, merge or move the board.
