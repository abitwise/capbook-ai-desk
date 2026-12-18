---
id: 20261218T214910Z-orchestrator-decision-48b881a3
kind: decision
by: orchestrator
at: 2026-12-18T21:49:10.169Z
verified_by: 
confidence: high
refs:
  - CAP-041
  - 6e742316
  - ADR-0036
supersedes: 
seal: sha256:b627a309f28728b9597e483af1e58eb88d12fe62885d9d8489fa6153d364b2e3
---

Routing: implement CAP-041 (adapter writer and `adapter generate`).

**Inputs.** Ticket `memory-bank/plans/tickets/CAP-041.md`; Tech Lead plan 6e742316 (context `cap041-tl`); ADR-0036. The plan is the contract: tasks T1 to T8 and its test list.

**Place.** Worktree /tmp/capdesk-cap041, branch `grugops/ticket-to-pr-CAP-041`, cut from local `main` e644e595. Run `npm ci` there first.

**What moved since the plan (it was read at 0bf5db89).** CAP-148 and CAP-166 landed. The code-count pin in `test/core/codes.test.ts` is now 83, so E-041-1 is 83 to 88. Re-check the plan's line numbers in every file those two tickets changed.

**E-lines.** E-041-1 to E-041-3 only, as the plan words them. List each with before and after; QE/E2E approves them. Any other existing test that fails is a new E-line: stop and report.

**Stop lines.** A change to a criterion, to ADR-0036 or to a gate part of `vitest.config.ts`; a new heavy file; a new dependency.

**Tests.** Run the files you add or change, each alone, in the AGENTS.md form, with lint, typecheck and build. No full suite and no heavy file. Other agents are also using core 0, so timings will be slow: do not raise a timeout because of it, report it.

**Hand-back.** One note in this context (`cap041-dev`), written from the main checkout, with the head commit, evidence per criterion, the E-lines, the plan's four choices for the Architect, and any gap. Then run `claim.js done cap041-dev` there. Do not push, merge or move the board.
