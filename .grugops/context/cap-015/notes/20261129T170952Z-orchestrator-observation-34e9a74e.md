---
id: 20261129T170952Z-orchestrator-observation-34e9a74e
kind: observation
by: orchestrator
at: 2026-11-29T17:09:52.251Z
verified_by: 
confidence: high
refs:
  - CAP-015
  - CAP-071
  - main@58227f0
supersedes: 
seal: sha256:dce572040d1adf9bef75cbfb1facbb165ee5ab77462d2674b088f316d4c78984
---

Integration batch 6, part 2, 2026-11-29 (owner decision 5f3bcc59, item 2; WIP override note ab7c9d61; owner exception for local main).
Merged into local main with --no-ff, on top of 28face5:
- 9a22cbc: grugops/ticket-to-pr-CAP-071 at 81fe163.
- 58227f0: grugops/ticket-to-pr-CAP-015 at ab20f31.
The only file both batches touched is docs/commands.md, which auto-merged. CAP-015's code-table rows (AS_OF_BEFORE_HEAD, FILE_MISSING, FILE_MODIFIED, NO_CHANGE) went in next to CAP-065's text, and I read the result.
The full gate ran at 58227f0. Two QE suites were also running on the machine, so it ran under load. Results: npm ci ok; lint ok; typecheck ok; build ok. vitest with coverage: 2060/2060 passed, 0 failed, 0 skipped. Coverage: statements 97.61%, branches 93.79%, functions 100%, lines 98.34%. check-licences ok. skip-integrity: no findings. The contract-qe-r2 test passed under load with CAP-071's 30 s budget in place.
Nothing was pushed: origin/main is still afbe11c. Local main is 58227f0, which is batch 5 plus batch 6 (CAP-066, CAP-065, CAP-071, CAP-015). Now unblocked: the CAP-012 rebase round (M1-M3 against CAP-015's onLockedBook), CAP-072's start rule, and CAP-067 (it cannot start before CAP-015 merges).
