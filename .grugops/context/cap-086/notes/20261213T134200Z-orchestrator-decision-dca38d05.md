---
id: 20261213T134200Z-orchestrator-decision-dca38d05
kind: decision
by: orchestrator
at: 2026-12-13T13:42:00Z
verified_by: 
confidence: high
refs:
  - CAP-086
  - 20261213T105352Z-tech-lead-decision-b5fc4066
  - 20261213T105220Z-tech-lead-observation-2009e81e
  - 20261213T124600Z-orchestrator-decision-7b655264
  - branch:grugops/ticket-to-pr-CAP-086
supersedes: 
seal: sha256:be5a5c612f6d6cfdd711e11bcc96d9546afb5cae2554f3b465a26947cc7f129b
---

# Orchestrator: owner starts CAP-086; dispatch grugops-software-engineer-senior (task cap086-dev)

The owner started development on 2026-12-13 (7b655264). CAP-086 is order-free against CAP-023 and CAP-024 (Tech Lead merge-order line), so it takes the third In Development slot ahead of CAP-023, which merges after CAP-024. Plan: b5fc4066 (senior, sum 10, L, one PR, case A, planned at c40002d3), with ADR-0011 cap-086-arch and cap-086-arch2 (D-086-1 option A) folded in by cap-086-ba3.

## Ask (engineer, cap086-dev)
- Cut `grugops/ticket-to-pr-CAP-086` from local main (35c7014e or later) into `/tmp/capdesk-cap086`, Node v26.14.0 (nvm). Re-check the plan's base (c40002d3) diff over src, test and docs at the cut; stop and ask on drift that touches the plan or an E-line.
- Build per the plan and criteria 1 to 14 including 11 (f) and (g). E-1 to E-10 need the owner's name before merge; record final old and new text per E-line.
- Runs: every vitest under `taskset -c 0`. Plain single-file runs (`timeout 300`) may run without the suite lock. The 2 full runs hold `/tmp/claude-1000/-home-olger-projects-public-capbook-ai-desk/capdesk-suite.lock` (mkdir plus EXIT trap), `--maxWorkers=1`, `timeout -s KILL 5400`. Other engineers (CAP-140, CAP-024) share the lock. If it is taken when you need it, do not wait in a loop: commit what you have, record exactly which runs are left, and hand back with status "lock-blocked"; the Orchestrator re-dispatches. No background process at hand-back.
- Do not merge. On `grugops/planning` commit only the ticket file and board with explicit pathspecs, re-reading board.md first and committing right after the edit. When done move CAP-086 Ready for Dev → In Review. Publish notes per Workflow 16, then run `claim.js done cap086-dev`.
