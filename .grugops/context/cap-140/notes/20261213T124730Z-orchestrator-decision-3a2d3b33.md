---
id: 20261213T124730Z-orchestrator-decision-3a2d3b33
kind: decision
by: orchestrator
at: 2026-12-13T12:47:30Z
verified_by: 
confidence: high
refs:
  - CAP-140
  - 20261213T101942Z-tech-lead-decision-f9884538
  - 20261213T110500Z-orchestrator-decision-8cd2aab2
  - branch:grugops/ticket-to-pr-CAP-140
supersedes: 
seal: sha256:edd4d752fb4ce5a1463ea2af8ba73f54506b6b4dddf1eb59ad0a9b64ecad90da
---

# Orchestrator: owner starts CAP-140; dispatch grugops-software-engineer-mid (task cap140-dev)

The owner started development on 2026-12-13 ("yes start development"). CAP-140 is dispatched per the Tech Lead plan f9884538 (mid, sum 3, XS, case A) with the criterion 2 reuse accepted in 8cd2aab2 (stop and report if a reused run file is missing or a hash differs).

## Ask (engineer)
- Cut branch `grugops/ticket-to-pr-CAP-140` from local main (f498aa23 or later at the cut) into worktree `/tmp/capdesk-cap140`, Node v26.14.0 (nvm). Confirm `test/`, `src`, `scripts` and config equal cd783ec0 as the plan requires; on drift, stop and ask.
- Do criteria 1 to 5 per the plan: 5 alone runs per file at the base, E-1 and E-2 at T 10_000, one commit per E-line, then the gate-form run and `npm test -- --maxWorkers=1`. Every vitest under `taskset -c 0`; full runs with `--maxWorkers=1` and `timeout -s KILL 5400`, holding the suite lock; no background process at hand-back. Another engineer (CAP-039) runs only single-file tests in parallel; you are the only full-suite user.
- Do not merge. Commit only on the ticket branch; on `grugops/planning` (main working tree) commit only the ticket file and board with explicit pathspecs, re-reading board.md first and committing right after the edit. At hand-back move CAP-140 Ready for Dev → In Review (CAP-139 precedent) and publish the engineer note per Workflow 16, then run `claim.js done cap140-dev`.
- E-1 and E-2 still need the owner's name before merge.
