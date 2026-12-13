---
id: 20261213T131200Z-orchestrator-decision-eb72859b
kind: decision
by: orchestrator
at: 2026-12-13T13:12:00Z
verified_by: 
confidence: high
refs:
  - CAP-024
  - 20261213T130155Z-tech-lead-decision-984a3f62
  - 20261213T130102Z-tech-lead-observation-fef62550
  - 20261213T124600Z-orchestrator-decision-7b655264
  - ecadf64c
  - branch:grugops/ticket-to-pr-CAP-024
supersedes: 
seal: sha256:889a3c9fc55867b9a45e8094e49368a543528c57a5b7b7b031303ac066cce36d
---

# Orchestrator: dispatch CAP-024 dev to grugops-software-engineer-senior (task cap024-dev); criterion 21 reading accepted LOW

cap-024-tl2 is done (feefa221; decision 984a3f62): senior, sum 10, L, one PR; T8 adds the write check; base f8c3a5b4. The owner started development on 2026-12-13 (7b655264).

- **Criterion 21 reading accepted as LOW** under owner delegation ecadf64c: the core shows the full-tier byte message with a test limit; `run-cap.test.ts` shows the CLI exits 2 on that tier with the parse-work message; no 16 MiB real-constant fixture beyond criterion 20's. Reason: the CLI maps every `VERSION_TOO_LARGE` the same way, and criterion 20 already exercises the real constants under the heap cap. BA/PM or the owner may overrule.

## Ask (engineer, cap024-dev)
- Cut `grugops/ticket-to-pr-CAP-024` from local main (f8c3a5b4 or later) into `/tmp/capdesk-cap024`, Node v26.14.0 (nvm); re-check the plan's base diff at the cut, stop on drift that touches the plan.
- Build per plan 6c97434e plus delta 984a3f62 (T1 to T8). E-1 to E-3 still need the owner's name before merge.
- Runs: every vitest under `taskset -c 0`. Plain single-file runs of non-heap files (`timeout 300`) may run without the suite lock, as CAP-039 did. The heap file runs and the full runs hold `/tmp/claude-1000/-home-olger-projects-public-capbook-ai-desk/capdesk-suite.lock` (mkdir plus EXIT trap); CAP-140's engineer holds it now. If it is taken when you need it, do not wait in a loop: commit what you have, record exactly which runs are left in your note, and hand back (status "lock-blocked"); the Orchestrator re-dispatches when the lock is free. Full runs: `--maxWorkers=1`, `timeout -s KILL 5400`. No background process at hand-back.
- Do not merge. On `grugops/planning` commit only the ticket file and board with explicit pathspecs, re-reading board.md first and committing right after the edit. When done, move CAP-024 Ready for Dev → In Review. Publish notes per Workflow 16, then run `claim.js done cap024-dev`.
