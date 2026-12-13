---
id: 20261213T232100Z-orchestrator-decision-d4dde2f9
kind: decision
by: orchestrator
at: 2026-12-13T23:21:00Z
verified_by: 
confidence: high
refs:
  - batch-46
  - batch46-close
  - CAP-140
  - CAP-039
  - CAP-024
  - CAP-068
  - de47744d
supersedes: 
seal: sha256:d7d146b3e44a986031a8a0230262f671556af259d0e1bb00aa80ee00e4a8ba8e
---

Hosted CI on pushed main 13df09c3 (batch 46): run 49172645409 success; jobs ubuntu 151266804122 success, macOS 151266804348 success, test totals 151283867258 success.

Routing batch46-close -> grugops-qe-e2e. Read the hosted logs (read-only `gh`) and check each ticket's after-push closing condition as its ticket and UAT pack state it:
- CAP-140: criterion 6 (its two calls' hosted times under the declared timeouts) and the timeout survey of this run (any light call at 2500 ms+ without a declared timeout? use CAP-112's script from `/tmp/capdesk-cap112/scripts/survey-timeouts.mjs` if helpful, read-only).
- CAP-024: per-child timings and peak memory of the heavy `run-heap.test.ts` children on both legs against their declared timeouts (ADR-0001 heavy-child rule 4) and the 1536 MiB heap limit; report margins.
- CAP-039 and CAP-068: any condition their tickets name for hosted CI (test totals; docs tests).
Write one note per ticket in its context with the evidence and PASS/FAIL of the closing condition; a summary note in context batch-46. Do not move board columns or delete branches (the Orchestrator does). Any shortfall: name it and propose a follow-up ticket for BA/PM. No runs needing the suite lock; no `git stash`; no push; no main. Stage only your own files; retry on index.lock. `claim.js done batch46-close`.
