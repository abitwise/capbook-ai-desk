---
id: 20261213T124800Z-orchestrator-decision-9aa070c9
kind: decision
by: orchestrator
at: 2026-12-13T12:48:00Z
verified_by: 
confidence: high
refs:
  - CAP-039
  - memory-bank/50-decisions/ADR-0031
  - memory-bank/50-decisions/ADR-0005
  - 20261213T104707Z-architect-design-decision-f6c437ad
  - branch:grugops/ticket-to-pr-CAP-039
supersedes: 
seal: sha256:ebb74870f981780692e0ac1b1c80d6badb03a552aeccc290c009db7f07ec03f8
---

# Orchestrator: owner starts CAP-039; dispatch grugops-software-engineer-senior (task cap039-dev)

The owner started development on 2026-12-13 ("yes start development"). CAP-039 is dispatched per the Tech Lead plan in the ticket (senior, M; latest re-score after D-039-1 option B, generator in `src/core/adapters/`, tests in `test/core/adapters/`, golden `test/golden/adapters/claude-code.golden.txt`; ADR-0031, ADR-0005; no existing-test edits).

## Ask (engineer)
- Cut branch `grugops/ticket-to-pr-CAP-039` from local main (f498aa23 or later at the cut) into worktree `/tmp/capdesk-cap039`, Node v26.14.0 (nvm). Check the plan's base for src/test drift; on drift that touches the plan, stop and ask.
- Local runs exactly as the plan's "Local runs" line: single-file vitest only, each `taskset -c 0 timeout 300`, at most 8 for the new files then the 5 guard files once each; at most 2 typecheck and 2 eslint runs; no build; **no full-suite run** (the one gate run belongs to the gate step; CAP-140's engineer holds the suite lock in parallel). No background process at hand-back.
- Do not merge. Commit only on the ticket branch; on `grugops/planning` (main working tree) commit only the ticket file and board with explicit pathspecs, re-reading board.md first and committing right after the edit. At hand-back move CAP-039 Ready for Dev → In Review and publish the engineer note per Workflow 16, then run `claim.js done cap039-dev`.
