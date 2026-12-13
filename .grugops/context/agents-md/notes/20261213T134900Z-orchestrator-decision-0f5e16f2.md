---
id: 20261213T134900Z-orchestrator-decision-0f5e16f2
kind: decision
by: orchestrator
at: 2026-12-13T13:49:00Z
verified_by: 
confidence: high
refs:
  - AGENTS.md
  - CAP-112
  - 20261213T111144Z-ba-pm-decision-4130694f
supersedes: 
seal: sha256:10355e963f6a4ee088bd26af2b0a9dfb438be7b0339b0a5be1f0405a81f731e6
---

# Orchestrator: route the "Local full-suite runs" wording fix to the AGENTS.md scribe (task agents-md-localruns)

BA/PM note 4130694f (context cap-112) found that the AGENTS.md "Local full-suite runs" bullet (owner rulings 2026-12-09, notes ae6bfbfd and 9ee91abd) still names "CAP-112 measurement runs", although CAP-112 was re-scoped (load survey retired; it now commits the survey tool).

## Ask (scribe, agents-md-localruns)
Reword only the stale CAP-112 reference so the bullet applies to every local full-suite run, as agents already apply it (every engineer and gate run uses `taskset -c 0`, `--maxWorkers=1`, `timeout -s KILL 5400`, one full run at a time). **Change no rule, limit or number**: these are owner rulings. If the stale words cannot be removed without changing what a rule covers, stop and report the exact sentence for the owner instead. Also add, as one sentence in that bullet, the suite-lock convention every current plan uses (`/tmp/claude-1000/-home-olger-projects-public-capbook-ai-desk/capdesk-suite.lock`, mkdir plus EXIT trap, stop and report if taken, no wait loop) **only if** you find it already ruled by the owner in a note; otherwise list it as a proposal in your note. Commit only AGENTS.md (and any adapter copy the scribe role regenerates) with explicit pathspecs on `grugops/planning`. Publish notes per Workflow 16, then run `claim.js done agents-md-localruns`.
