---
id: 20261129T211546Z-orchestrator-observation-84c6d416
kind: observation
by: orchestrator
at: 2026-11-29T21:15:46.431Z
verified_by: 
confidence: high
refs:
  - CAP-075
  - 4843ed0
supersedes: 
seal: sha256:ecf9515416159be136c441902ddbb59c109274f5f965b8c2e51af7942bceef76
---

CAP-075 Orchestrator clean-room re-check of fix round 2, 2026-11-29. Head 4843ed0 on 54d18ea: 2a9ca01 the failing tests (E1-E6, F1-F4; E3, E4 and F2 declared guards), 4843ed0 the fix in yaml.ts only. Engineer note: 9fb393d2. The fuzz: 200k texts, 0 throws, 0 over-refusals.
Results in a fresh detached scratchpad worktree: npm ci, lint, typecheck and build all ok. vitest with coverage: 2508/2508 passed, 0 failed, 0 skipped. Coverage: statements 98.28%, branches 94.74%, functions 100%, lines 98.67%. check-licences ok. skip-integrity: no findings.
For QE (cap-075-qe3): criterion 8 has no planned test for the stored-version caller (BA/PM gf-plan53 flag); cover it.
Moved In Development -> In Review.
