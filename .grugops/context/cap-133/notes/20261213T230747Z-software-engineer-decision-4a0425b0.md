---
id: 20261213T230747Z-software-engineer-decision-4a0425b0
kind: decision
by: software-engineer
at: 2026-12-13T23:07:47.142Z
verified_by: 
confidence: high
refs:
  - CAP-133
  - cap133-dev
  - 42c2ede1
supersedes: 
seal: sha256:42a2bcb58bf8cb1524fcc2dcb6f41592dd1ac7ec6b29e71989910337505ba214
---

Deviation from plan 42c2ede1 (no scope change): the result-equality compare leaves out the git HEAD commit id, because it carries the wall-clock commit time and differs between two runs of the same import; file hashes, ledger text, commit count, exit code and stdout are compared. T1 passed in the worker (gc through vm.runInNewContext, queryObjects counts 0/1), so no child process and no src seam were needed; size stays S. The artifact-ref note kind was refused (scripted install has no gate stamp), so the candidate pointer is the observation note with refs; candidate 1c0c6359 on grugops/ticket-to-pr-CAP-133.
