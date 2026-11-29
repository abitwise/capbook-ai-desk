---
id: 20261129T144917Z-orchestrator-observation-2fb579c2
kind: observation
by: orchestrator
at: 2026-11-29T14:49:17.391Z
verified_by: 
confidence: high
refs:
  - CAP-012
supersedes: 
seal: sha256:97ee3ef09a60242d9e1b187d3879071e840b790a0234b4d54f7f013588804db7
---

Engineer done and clean-room re-check, 2026-11-29 (engineer note 20261129T144756Z-software-engineer-decision-7a7e0968; cap-012-dev closed). grugops/ticket-to-pr-CAP-012 at c0aa96d, 5 commits on main 63dfea3, exactly the planned 17 files. Fresh worktree: npm ci 0, lint 0, typecheck 0, build 0, vitest 1811/1811 (0 failed, 0 pending, 0 todo), check-licences ok. Only two existing test files are modified, both declared in plan cap-012-tl2 in commit e55b548: test/core/codes.test.ts (the exact-list test now expects 45, as plan T1 and line 36 name the toHaveLength(42) pin; plus one new test) and test/core/book/config.test.ts (the line-114 case only). For QE to check: the engineer's chosen message texts; help shows `--approval-file <f>`; the approval check sits in applyChanges because CAP-015 is not on main; the replay helper accepts both ADR-0006 artifact readings (UNKNOWN - verify until Architect gf-arch37); Security R-a documented on the types and R-b tested. Moved In Development -> In Review; QE subtask cap-012-qe.
