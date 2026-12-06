---
id: 20261129T201525Z-orchestrator-observation-6ed94ade
kind: observation
by: orchestrator
at: 2026-11-29T20:15:25.168Z
verified_by: 
confidence: high
refs:
  - CAP-073
  - 8755ff4
supersedes: 
seal: sha256:e73cdd6779b55f70d08e71d555ea82aa20b9cc10f87c61c37d8f81c1e423264d
---

CAP-073 Orchestrator clean-room re-check, 2026-11-29. Head 8755ff4: 7 commits on 46df4f9. Engineer note: 10b202db. Files: eslint.config.js, test/build/src-layout.test.ts (two declared importer changes), and the new test/lint/core-host-globals.test.ts. No src change.
Results in a fresh detached scratchpad worktree: npm ci, lint, typecheck and build all ok. vitest with coverage: 2741/2741 passed, 0 failed, 0 skipped. Coverage: statements 98.26%, branches 94.83%, functions 100%, lines 98.66%. check-licences ok. skip-integrity: no findings. git diff 46df4f9 -- src is empty. Allow-list veto path: 8755ff4 is the allow-list block alone, with its red tests in da1951a. `git revert 8755ff4 da1951a` applies cleanly (the engineer checked; the File, Event and URL bans stay).
CAP-073 stays in In Development until an In Review slot frees (3/3). It merges last (after CAP-075, CAP-074, CAP-010 and CAP-008). The owner veto point on the allow-list is before merge.
