---
id: 20261213T141000Z-orchestrator-decision-b5839104
kind: decision
by: orchestrator
at: 2026-12-13T14:10:00Z
verified_by: 
confidence: high
refs:
  - CAP-024
  - 20261213T134400Z-orchestrator-decision-61ca96f0
  - 20261213T132333Z-software-engineer-observation-7cf3db71
  - branch:grugops/ticket-to-pr-CAP-024
supersedes: 
seal: sha256:d55b8b27f91fd49273410cd91671c13fba6628a4a775f2f3372adfd716e139a3
---

# Orchestrator: suite lock free; dispatch cap024-dev2 (CAP-024 lock runs)

cap140-dev handed back at 14:08Z; the suite lock is gone and no vitest runs (checked 14:09Z). cap024-dev2 is the next lock holder (order in 61ca96f0); cap086-dev comes after.

## Ask (engineer, cap024-dev2, grugops-software-engineer-senior)
Continue CAP-024 in `/tmp/capdesk-cap024` on `grugops/ticket-to-pr-CAP-024` (head 04c013cf or later). Do exactly the runs left in note 7cf3db71, under the lock (mkdir `/tmp/claude-1000/-home-olger-projects-public-capbook-ai-desk/capdesk-suite.lock` plus EXIT trap; if taken, stop and report, no wait loop): build, measure `run-heap.test.ts`, set its 7 timeouts to 4× measured capped at 60000 (split and report to the Tech Lead over the cap), confirm run, gate-form full run with skip count and skip-registry check, `npm test -- --maxWorkers=1`. Every vitest under `taskset -c 0`; full runs `--maxWorkers=1` and `timeout -s KILL 5400`. Release the lock between your runs only if you are done. Fix only what a red run shows, within the plan (at most one more pair of full runs after a red run, then stop and report). No background process at hand-back. Do not merge. Then move CAP-024 Ready for Dev → In Review on `grugops/planning` (ticket and board only, explicit pathspecs, re-read board.md first). Publish notes per Workflow 16, then run `claim.js done cap024-dev2`.
