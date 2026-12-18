---
id: 20261218T230518Z-orchestrator-decision-a618fa4d
kind: decision
by: orchestrator
at: 2026-12-18T23:05:18.793Z
verified_by: 
confidence: high
refs:
  - CAP-046
  - 56dab4a4
  - d264533f
supersedes: 
seal: sha256:044edb686feb988165024d19d5b7af257a61d50b526a92485bdd0eae0317e351
---

Routing: implement CAP-046 (render the changes, stale and inbox blocks).

**Inputs.** Ticket `memory-bank/plans/tickets/CAP-046.md`; Tech Lead plan 56dab4a4 (context `cap046-tl`), which is the contract; D-046-1 option A (note d264533f, context `owner-decisions`).

**Place.** Worktree /tmp/capdesk-cap046, branch `grugops/ticket-to-pr-CAP-046`, cut from local `main`; `npm ci` is done.

**E-lines.** E-046-1 to E-046-8 only, as the plan words them. List each with before and after; QE/E2E approves them. Any other existing test that fails is a new E-line: stop and report.

**Stop lines.** A change to a criterion, an ADR decision or a gate part of `vitest.config.ts`; a new dependency. CAP-041 (in review) shares `src/cli/commands.ts`, `test/cli/book.test.ts` and `docs/commands.md`: keep your edits there small. The second ticket to land rebases.

**Tests.** Run each file you add or change alone, and the light files that import the changed code, with lint, typecheck and build. The planned heavy test runs only inside the suite lock, in the AGENTS.md form; if the lock is held, do the rest and report it. No full suite. Other agents share core 0: do not raise a timeout because of slow runs.

**Hand-back.** One note in this context (`cap046-dev`), written from the main checkout, with the head commit, evidence per criterion, the E-lines, the plan's three choices for the reviewer, and any gap. Then run `claim.js done cap046-dev` there. Do not push, merge or move the board.
