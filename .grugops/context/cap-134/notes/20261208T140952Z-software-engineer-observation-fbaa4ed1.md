---
id: 20261208T140952Z-software-engineer-observation-fbaa4ed1
kind: observation
by: software-engineer
at: 2026-12-08T14:09:52.869Z
verified_by: 
confidence: high
refs:
  - CAP-134
  - dace7c01
supersedes: 
seal: sha256:064519789ace89c1f7357b22fcb0372de170878ab2d09a4b0e3b47e178cdd11b
---

Engineer observation, CAP-134, task cap-134-dev (mid), 2026-12-08. Candidate SHA 30da8043b648cacfa2764f5a85ecb94931a5e7a7 on branch grugops/ticket-to-pr-CAP-134, one commit on base c9c3dc82 (the worktree was cut from c9c3dc82, whose code equals c9da2dc1; .github/ and test/ unchanged). node v26.14.0, npm 11.21.3.

V = 75, taken from the Architect's decision note 20261208T132445Z-architect-design-decision-e392878a (ADR-0016 gf-arch92, pending owner approval). It rules one number in the same two places, so no stop. The owner has not yet signed O-1 and O-2 (T8).

Diff (git diff --stat c9c3dc82: 2 files, 1 insertion and 1 deletion each):
- .github/workflows/ci.yml:23 `    timeout-minutes: 45` -> `    timeout-minutes: 75` (gates job; totals job line 67 stays 5)
- test/ci/workflow.test.ts:133 `toBeLessThanOrEqual(45)` -> `toBeLessThanOrEqual(75)`
Empty diff for src scripts test/build vitest.config.ts package.json package-lock.json. yaml parse of head: gates 75, totals 5. workflow.test.ts still 11 describe/it blocks and 22 expect(.

T1 baseline: workflow.test.ts + test-totals-ci.test.ts + workflow-hardening.test.ts = 3 files, 31 passed.
T3 red first: O-1 alone, workflow.test.ts alone = 1 failed, 9 passed; the failing case is "uses the matrix for runner and node, with a bounded timeout", "expected 75 to be less than or equal to 45" at :133.
T4: O-1 + O-2, the file = 10 passed.
T5 kill checks (scratch worktree, node_modules symlinked, removed after): gates=76 fails that case ("expected 76 to be less than or equal to 75", 1 failed 9 passed); gates=0 fails that case ("expected 0 to be greater than 0", 1 failed 9 passed). test-totals-ci.test.ts on the unmutated head: 12 passed.

Gates on 30da8043, CI order, unfiltered, all exit 0:
- npm run lint 0; npm run typecheck 0
- vitest gate (timeout -s KILL 1500, max-old-space-size=4096, coverage, default+skip-guard+json reporters, json at the scratch path): exit 0, 317 files, 8770 passed of 8770, 0 failed; N = numPendingTests + numTodoTests = 0, no guard line; skip-integrity.js --skip-count 0 "No findings", exit 0. Wall 867 s.
- npm run build 0; node scripts/check-licences.mjs 0; npm audit --audit-level=high 0.
- npm test alone: exit 0, 317 files, 8770 passed, 784 s.
Base total measured at c9c3dc82 (npm test in a scratch worktree): 8770 passed, 317 files, 960 s, exit 0. Candidate total equals base (8770). No kill-bound death, no rerun.
Scratch evidence: /tmp/claude-1000/s/303344377090/scratchpad/cap134-dev/ (t1, t3-red, t4-green, t5-kill, gate.txt, vitest.json, npmtest.txt, base-npm-test.txt).

Deviation: T7's `rm -rf node_modules dist coverage` + second `npm ci` was not repeated (the worktree's npm ci was done by the Orchestrator and /tmp is near its inode limit); gates ran on that install. The base `npm test` ran in a scratch worktree on a symlinked node_modules; one transient "fatal: not a git repository" line appeared in its log and the run still passed 8770/8770 with exit 0. Worktree clean at the candidate (git status --porcelain empty).

Not checked: no hosted run (T10 is the Orchestrator's); the projections in the Architect note (UNKNOWN - verify) are measured by criterion 6; the 75 limit is unsigned until the owner signs O-1/O-2 by name.
