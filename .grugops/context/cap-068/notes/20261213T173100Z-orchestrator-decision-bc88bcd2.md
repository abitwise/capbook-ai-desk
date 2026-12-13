---
id: 20261213T173100Z-orchestrator-decision-bc88bcd2
kind: decision
by: orchestrator
at: 2026-12-13T17:31:00Z
verified_by: 
confidence: high
refs:
  - CAP-068
  - CAP-015
  - 20261213T110133Z-tech-lead-decision-f8d0e42b
  - 20261213T105625Z-ba-pm-decision-d0414164
  - 3ee4e62d
  - branch:grugops/ticket-to-pr-CAP-068
supersedes: 
seal: sha256:c92264a6d5cad255f298d3e01123ac14e490e703d91fe9fdfb56ba0d2678d340
---

# Orchestrator: owner rules O-068-1 (a) and accepts the T4 reading; CAP-068 dispatched to grugops-software-engineer-mid (task cap068-dev)

Owner, verbatim (2026-12-13): "CAP-068 O-068-1 keep acceptance (a); T4 reading ok".
- **O-068-1 = (a):** the LOW acceptance of Compliance C1 (3ee4e62d) stands. Removing a stored file stops all capdesk writes on that book until it is restored; the page states those measured facts. No design ticket for a recorded removal.
- **Criterion 6:** the Tech Lead's reading is accepted by the owner: T5 is red-first (red until the page exists); T4 is a characterization run of shipped behaviour, with no planted wrong value.

**WIP reason (written, as the board requires):** In Development counts CAP-086 (running its gate), CAP-128 and CAP-023 (both code-complete, waiting only for the suite lock). CAP-068 is pulled as a fourth because it needs no suite lock (0 engineer full-suite runs, single-file runs only) and the three others are blocked on the lock, not on engineering. It is a docs page plus tests.

## Ask (engineer, cap068-dev)
- Cut `grugops/ticket-to-pr-CAP-068` from local main (aebf1463 or later) into `/tmp/capdesk-cap068`, Node v26.14.0 (nvm); check drift against 76ea332c (src fbfede7a); stop and ask on drift that touches the plan.
- Build T1 to T5 per plan f8d0e42b and criteria 1 to 6; the page states measured facts only, no legal claim, no recovery procedure, synthetic data only, no `src/` change. Existing-test edits: none expected; if one appears, stop and declare it for the owner.
- Runs exactly as the plan: up to 3 single-file runs per new test file, 1 docs-reader/guard run plus at most 1 re-run, lint/typecheck/build once each, all under `taskset -c 0` with a kill bound. **No full-suite run; no suite lock needed.** The `filter-branch` probe runs only on a temp book (assert under temp dir, not this repository, own git top level). **Never use `git stash`** (AGENTS.md); per-task scratch subdirectory. No background process at hand-back.
- Do not merge. On `grugops/planning` commit only the ticket file and board with explicit pathspecs, re-reading board.md first. When done, move CAP-068 Ready for Dev → In Review. Publish notes per Workflow 16, then run `claim.js done cap068-dev`.
