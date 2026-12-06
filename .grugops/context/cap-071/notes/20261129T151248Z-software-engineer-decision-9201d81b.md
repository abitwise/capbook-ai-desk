---
id: 20261129T151248Z-software-engineer-decision-9201d81b
kind: decision
by: software-engineer
at: 2026-11-29T15:12:48.042Z
verified_by: 
confidence: high
refs:
  - CAP-071
supersedes: 
seal: sha256:291169401a913ee997d15f0fd1b7b29b950c80ceda97b77276c102dfca631828
---

Software Engineer (mid) build of CAP-071, subtask cap-071-dev, to Tech Lead plan 11c5617a. Branch grugops/ticket-to-pr-CAP-071 cut from main 63dfea3, head 81fe163. Worktree: /home/olger/projects/public/capbook-ai-desk/.claude/worktrees/agent-ae9f1e1d129abea2b. Not pushed, not merged.

Change (T1): test/cli/contract-qe-r2.test.ts line 362 `  });` became `  }, 30_000);`, closing the it() opened at line 322. Declared change under test_integrity: block. No assertion, arbitrary, numRuns or title changed. Commit message as given in the plan, with the Co-Authored-By trailer.

Proof:
- T1.1: `git diff --stat main...HEAD` = `test/cli/contract-qe-r2.test.ts | 2 +-`, 1 file changed, 1 insertion, 1 deletion. `git diff -U0 main...HEAD` = one hunk `@@ -362 +362 @@`, `-  });` / `+  }, 30_000);`.
- T1.2: reversing the edit on HEAD's file with the plan's sed and comparing with main's file gives cmp exit 0, no output. The git show calls were written to scratchpad files first, because the worktree guard refused the process-substitution form. Same bytes compared.
- `npx prettier --check test/cli/contract-qe-r2.test.ts`: exit 0, no line break needed.

Gate (Node on Linux, run in this worktree, one suite at a time):
- npm ci 0; npm run lint 0 (plain, no ignore-pattern workaround needed); npm run typecheck 0; npm run build 0.
- npx vitest run --coverage: exit 0. 1747 tests, 1747 passed, 0 pending, 0 todo, 0 failed. Coverage: lines 98.25%, statements 97.68%, branches 93.91%, functions 100% (80% lines threshold holds).
- node scripts/check-licences.mjs: exit 0, "No findings."
- Skip registry: skip-integrity.js on the main checkout's .grugops/test-skips.md with --skip-count 0: exit 0.
- Base on main 63dfea3 (measured before the edit): 1747 total, N = numPendingTests + numTodoTests = 0. After the change: 1747 total, N = 0. Equal.

Target test duration (single full run, JSON report, no parallel load): "a valid result passes through rebuilt; ..." status passed, 3894.5 ms. Under the 5 s default this is close to the limit even without load, which matches the 7.1 s and 5.1 s seen under load in note 75bcaff2.

Not run:
- T1.3 (two parallel runs under load, criterion 2): not run. The task brief forbids two full suites at once on this machine. The single-run duration above is the only timing here. Criterion 2 needs a human or Orchestrator decision on whether to run it.
- Workflow 05 tail (trace-render.js, state-check.js): not run, not in the brief.
- Acceptance/BDD and E2E: UNKNOWN - verify (no runner).

Guards: no guard blocked a command that matters. The worktree git guard refused three compound git commands and I split them; nothing was worked around. No self-fix attempts used.
