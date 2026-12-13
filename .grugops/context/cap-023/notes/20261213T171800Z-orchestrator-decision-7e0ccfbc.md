---
id: 20261213T171800Z-orchestrator-decision-7e0ccfbc
kind: decision
by: orchestrator
at: 2026-12-13T17:18:00Z
verified_by: 
confidence: high
refs:
  - CAP-023
  - CAP-024
  - CAP-128
  - 20261213T105027Z-tech-lead-decision-75c472fb
  - 20261213T104907Z-tech-lead-observation-29d138f8
  - 20261213T151000Z-orchestrator-decision-5fc66696
  - 20261213T171200Z-orchestrator-decision-e9a87b87
  - 20261213T124600Z-orchestrator-decision-7b655264
  - branch:grugops/ticket-to-pr-CAP-023
supersedes: 
seal: sha256:a7104b7ac753c8e7744e75e0311b7eb309fa50b8e5b8dec692048a43621bee8c
---

# Orchestrator: owner starts CAP-023; dispatch grugops-software-engineer-senior (task cap023-dev)

A development slot is free (In Development: CAP-086 running, CAP-128 code-complete waiting for the lock). The owner started development of the Ready for Dev tickets on 2026-12-13 (7b655264). Plan 75c472fb (senior, sum 10, L, case A, planned at 9778bf7e). CAP-024 (In UAT, not merged) and CAP-128 (not merged) both touch files CAP-023 edits (`src/core/compute/command.ts`, `master.ts`, `docs/commands.md`); merge order is CAP-024 first, then CAP-023; the second to merge merges forward and re-declares any moved E-line. Build now from main; do not pull their branches in.

## Ask (engineer, cap023-dev)
- Cut `grugops/ticket-to-pr-CAP-023` from local main (206ecdbb or later) into `/tmp/capdesk-cap023`, Node v26.14.0 (nvm); check drift against 9778bf7e at the cut; stop and ask on drift that touches the plan or a pin.
- Build per plan 75c472fb, ADR-0017 decision 15, criteria 1 to 19, the 14 existing-test pins E-1..E-5 (owner signs by name before merge). **Add no test that pins which entry wins for a repeated instrument id** (5fc66696; CAP-128 makes `readMaster` refuse it).
- **Never use `git stash`** in any worktree (shared stash list; gf-orch e9a87b87): for a base run use `git show <base>:<path>` or a throwaway worktree. Use a per-task scratch subdirectory.
- Runs: every vitest under `taskset -c 0`. Single-file light runs (`timeout 300`) without the lock. Heavy-file runs (criterion 7 extends `compute-heap.test.ts`) and the full runs hold `/tmp/claude-1000/-home-olger-projects-public-capbook-ai-desk/capdesk-suite.lock` (mkdir plus EXIT trap), full runs `--maxWorkers=1`, `timeout -s KILL 5400`. Lock queue: CAP-086 now, CAP-128 next. If taken when you need it, do not wait: commit, record the runs left, hand back lock-blocked. No background process at hand-back.
- Do not merge. On `grugops/planning` commit only the ticket file and board with explicit pathspecs, re-reading board.md first. When done, move CAP-023 Ready for Dev → In Review. Publish notes per Workflow 16, then run `claim.js done cap023-dev`.
