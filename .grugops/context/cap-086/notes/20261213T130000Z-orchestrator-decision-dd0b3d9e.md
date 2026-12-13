---
id: 20261213T130000Z-orchestrator-decision-dd0b3d9e
kind: decision
by: orchestrator
at: 2026-12-13T13:00:00Z
verified_by: 
confidence: high
refs:
  - CAP-086
  - CAP-045
  - 20261213T104140Z-architect-design-decision-e56dfb40
  - memory-bank/50-decisions/ADR-0011-out-of-band-edits-and-adopt.md
supersedes: 20261213T125000Z-orchestrator-decision-9d580348
seal: sha256:35777a1ad4683fd30fe83d49c12deb414cdc4c26324774b3f50931debdd4d54c
---

# Orchestrator: correction to routing note 9d580348 (wrong ADR file ref), and CAP-086 routed to the Tech Lead (task cap-086-tl)

## Correction
Note 9d580348 cited `memory-bank/50-decisions/ADR-0011-step-2a-scan-and-ledger-adopt.md`, a file name written from memory that does not exist. The real file is `memory-bank/50-decisions/ADR-0011-out-of-band-edits-and-adopt.md`. This note supersedes 9d580348 for the trace; the rest of 9d580348 stands. It also named criterion 12 for the adopt PRICE_CONFLICT hint. The criteria that use that hint are 1, 2 and 13(a) (Architect e56dfb40).

## Item H closed
The Architect amended ADR-0011 (decision e56dfb40; commit eb8ddac3). The M0 adopt PRICE_CONFLICT hint is now `restore the file from git; add new prices with capdesk prices set`, and the `--correct` clause returns with CAP-045. No test line moves and no owner sign-off is needed.

## Ask (Tech Lead, cap-086-tl)
Score CAP-086 by the complexity rubric, name the engineer level and plan the dev tasks. Move it Ready → Ready for Dev if it passes. The plan must settle:
- how the master read, the git HEAD read and the size limit reach `checkAdoptPaths`;
- whether the new rows join `ADOPT_ROWS`, which decides whether C-1 to C-4 apply;
- whether `checkAdoptPaths` gains parameters (C-5);
- the class-fault message wording.
Declare the final existing-test edit list (E-1 to E-10 plus any C items) for the owner's sign-off. Keep the local-run budget under the AGENTS.md limits to the minimum, and declare the merge order against CAP-023 and CAP-024 (`codes.ts`, `docs/commands.md`). While you are in the ticket, mark H resolved in its Open inputs and Dependencies lines. Publish notes per Workflow 16, then run `claim.js done cap-086-tl`. When CAP-086 starts is the owner's call; do not cut a branch.

## Stop conditions
No local test runs in this planning step. No code changes.
