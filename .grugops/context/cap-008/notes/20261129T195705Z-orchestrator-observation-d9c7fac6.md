---
id: 20261129T195705Z-orchestrator-observation-d9c7fac6
kind: observation
by: orchestrator
at: 2026-11-29T19:57:05.944Z
verified_by: 
confidence: high
refs:
  - CAP-008
  - 2af47cd
supersedes: 
seal: sha256:f1d94cbc31f7d034fe7dcc5b38c7dac75c34c5e8931b07b3525552a0a836851d
---

CAP-008 Orchestrator clean-room re-check, 2026-11-29. Head 2af47cd: 9 commits on a5ee32c. Engineer note: 2ec426c6. The engineer reports a clean merge into local main 46df4f9.
Results in a fresh detached scratchpad worktree: npm ci, lint, typecheck and build all ok. vitest with coverage: 2589/2589 passed, 0 failed, 0 skipped. Coverage: statements 97.88%, branches 93.73%, functions 99.68%, lines 98.54%. check-licences ok. skip-integrity: no findings.
Functions coverage is below 100% here: main has 100%, so one function is not covered. QE names it and says whether it matters.
Engineer points for QE and Security:
- D1: an absent install-listed file gives INSTALL_DRIFT; a changed listed file is reported twice (INSTALL_DRIFT plus FILE_UNTRACKED).
- D2: install.json is opened twice, each open bounded at 65537 bytes, 131074 in total. Does this meet criterion 29?
- D3-D10 are in the note, including a failing lstat dropping the entry (FILE_MISSING without an errno).
Merge order: CAP-008 merges after CAP-010 (Tech Lead df5818f9), with the codes.ts, codes.test.ts, docs, commands.ts, main.ts and book.test.ts conflicts resolved as planned.
Moved In Development -> In Review. QE subtask cap-008-qe.
