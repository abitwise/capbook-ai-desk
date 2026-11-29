---
id: 20261129T195621Z-orchestrator-observation-0577e08d
kind: observation
by: orchestrator
at: 2026-11-29T19:56:21.241Z
verified_by: 
confidence: high
refs:
  - CAP-075
  - 62a8b11
supersedes: 
seal: sha256:25fe563bc2452ac8e6960d9578341fff1694270d38156ca3ae7013601034a62e
---

CAP-075 Orchestrator clean-room re-check of the fix round, 2026-11-29. Head 62a8b11 on 0da8e12: bdab4ba the failing test file yaml-tojs-overflow.test.ts, 62a8b11 the RangeError-only guard around doc.toJS() in yaml.ts. Engineer note: f16d16b3.
Code read: an 8-line change. It catches by instanceof RangeError, returns `the file is not valid YAML` with no line, and re-throws anything else. No other src change. No existing test edited.
Results in a fresh detached scratchpad worktree: npm ci, lint, typecheck and build all ok. vitest with coverage: 2497/2497 passed, 0 failed, 0 skipped. Coverage: statements 98.27%, branches 94.77%, functions 100%, lines 98.67%. check-licences ok. skip-integrity: no findings.
Moved In Development -> In Review. QE re-check cap-075-qe2.
