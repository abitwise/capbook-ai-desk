---
id: 20261129T170534Z-orchestrator-observation-a62192f9
kind: observation
by: orchestrator
at: 2026-11-29T17:05:34.837Z
verified_by: 
confidence: high
refs:
  - CAP-070
  - a35af3c
supersedes: 
seal: sha256:29be467ad781088edfd947caf54d8bb0abb4b666fc4bd5a7e89881e2bdfda967
---

CAP-070 Orchestrator clean-room re-check, 2026-11-29. Head a35af3c on grugops/ticket-to-pr-CAP-070: one commit on local main 28face5, changing two files (src/core/book/config.ts and the new test/core/book/config-race.test.ts). The engineer note is 20261129T170421Z-software-engineer-decision-a1b934a7.
Results in a fresh detached scratchpad worktree: npm ci ok; lint ok; typecheck ok; build ok. vitest with coverage: 1886/1886 passed, 0 failed, 0 skipped. Coverage: statements 97.83%, branches 94.15%, functions 100%, lines 98.41%. check-licences ok. skip-integrity: no findings. prettier clean on both files.
Code read: the config.ts diff matches plan T1. lstat stays first. The open uses O_RDONLY|O_NONBLOCK|O_NOFOLLOW; ELOOP gives the existing "not a regular file" problem, and any other errno is rethrown. fstat isFile is checked inside the try/finally that closes the fd.
For QE to probe: if the file is deleted between the lstat and the open, the open throws ENOENT, which is rethrown as INTERNAL_ERROR rather than reported as "missing". Rule whether that matches the ticket, and whether it is a gap.
Moved In Development -> In Review. QE subtask cap-070-qe. Security/NFR re-checks R-066-2 after QE.
