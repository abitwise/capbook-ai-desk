---
id: 20261129T171604Z-orchestrator-observation-81773761
kind: observation
by: orchestrator
at: 2026-11-29T17:16:04.948Z
verified_by: 
confidence: high
refs:
  - CAP-012
  - dd7c61f
supersedes: 
seal: sha256:485f55b1a933166bcfa2bc02dcb883d84b599e14f37898cd33dfaf6fece5f1a6
---

CAP-012 rebase round, Orchestrator clean-room re-check, 2026-11-29. The head is dd7c61f on grugops/ticket-to-pr-CAP-012, rebased from 68531b6 onto local main 58227f0. Engineer note: 20261129T171431Z-software-engineer-decision-00ebbb08. The branch is the six original commits plus 40634d5 (the M1 rows) and dd7c61f (the gf-arch37 helper narrowing).
Results in a fresh detached scratchpad worktree: npm ci, lint, typecheck and build all ok. vitest with coverage: 2185/2185 passed, 0 failed, 0 skipped. Coverage: statements 97.68%, branches 93.89%, functions 100%, lines 98.39%. check-licences ok. skip-integrity: no findings. Existing test files changed against 58227f0: only test/core/book/config.test.ts (the declared line-114 case) and test/core/codes.test.ts (the declared count, now 49 = main's 46 + 3 approval codes; the move from 45 is expected because CAP-015 added 4 codes).
Code read for M1: in src/core/book/writer.ts onLockedBook (l.279-287), group 4 runs readInstruction(ctx.approval.input) after loadConfig and before step(). So applyChanges, applyChangesOrUnchanged and storeScopedVersion all pass through it. An undefined input on a gated apply gives APPROVAL_REQUIRED. The engineer did not show the M1 rows failing without the new placement; the delta QE does that.
Moved In Development -> In Review. Next: delta QE (cap-012-qe2), then the Security delta re-check (cap-012-sec2). Both are queued until an agent slot frees.
