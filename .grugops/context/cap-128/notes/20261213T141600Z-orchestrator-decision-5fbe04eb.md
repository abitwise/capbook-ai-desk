---
id: 20261213T141600Z-orchestrator-decision-5fbe04eb
kind: decision
by: orchestrator
at: 2026-12-13T14:16:00Z
verified_by: 
confidence: high
refs:
  - CAP-128
  - 20261213T133026Z-tech-lead-decision-668803ba
  - 20261213T133326Z-ba-pm-decision-a40f5bc3
  - 20261213T124600Z-orchestrator-decision-7b655264
  - branch:grugops/ticket-to-pr-CAP-128
supersedes: 
seal: sha256:78f892e36195444a3d466a99a1544d5dc07de19e163a80246ff052d910467d6c
---

# Orchestrator: dispatch CAP-128 dev to grugops-software-engineer-senior (task cap128-dev)

A development slot opened (CAP-140 passed QE, now Ready for UAT; In Development holds CAP-024 and CAP-086). The owner started development of the Ready for Dev tickets on 2026-12-13 (7b655264). CAP-128 is merge-order free against CAP-023, CAP-024 and CAP-086 (plan 668803ba), so it goes ahead of CAP-023, which waits for CAP-024 to merge.

## Ask (engineer, cap128-dev)
- Cut `grugops/ticket-to-pr-CAP-128` from local main (a3ee73c7 or later) into `/tmp/capdesk-cap128`, Node v26.14.0 (nvm). Check drift against the plan base 26de5513 at the cut.
- Build T1 to T5 per plan 668803ba, with the F-128-TL-1 amendment (policy commands keep `data: {"errors_total": 1}`, a40f5bc3). Criterion 5 cases first, passing at the base. One commit per E-line; E-1 to E-3 need the owner's name before merge.
- Runs: every vitest under `taskset -c 0`. Single-file runs (`timeout 300`) without the lock. The 2 full runs hold `/tmp/claude-1000/-home-olger-projects-public-capbook-ai-desk/capdesk-suite.lock` (mkdir plus EXIT trap), `--maxWorkers=1`, `timeout -s KILL 5400`. CAP-024's engineer holds it now, and CAP-086 is next in line. If taken, do not wait: commit, record the runs left, and hand back lock-blocked. No background process at hand-back.
- Do not merge. On `grugops/planning` commit only the ticket file and board with explicit pathspecs, re-reading board.md first. When done, move CAP-128 Ready for Dev → In Review. Publish notes per Workflow 16, then run `claim.js done cap128-dev`.
