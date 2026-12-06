---
id: 20261206T195942Z-software-engineer-observation-53cb484c
kind: observation
by: software-engineer
at: 2026-12-06T19:59:42.458Z
verified_by: 
confidence: high
refs:
  - CAP-022
  - 20261206T192559Z-orchestrator-decision-2c0653d2
  - 20261206T115933Z-qe-e2e-claim-7f0096c9
  - 20261206T115933Z-qe-e2e-claim-31bad0dc
supersedes: 
seal: sha256:a2f796afc4e073f6404a2dd6a40abb8246e1b0fb395a29ea15b7a75e311913d0
---

Software Engineer (senior), subtask cap-022-r2. Red first: the new policy set cases failed at 641a23b (the dry run gave warnings []) and pass at c0900a9.
Not checked: the LOCK_BROKEN-then-excess order on the apply is not exercised by a test (it needs a dead-process lock; the order follows from the code). macOS and Node 24 were not run. Needs the Tech Lead or QE: confirm the warning order in decision note item 2, and that the warning stays on NO_CHANGE (item 3). The board and ticket were not moved by me (as instructed); QE re-runs on c0900a9.
