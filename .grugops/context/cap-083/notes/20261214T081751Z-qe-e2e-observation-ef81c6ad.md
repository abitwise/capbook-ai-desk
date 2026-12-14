---
id: 20261214T081751Z-qe-e2e-observation-ef81c6ad
kind: observation
by: qe-e2e
at: 2026-12-14T08:17:51.946Z
verified_by: 
confidence: high
refs:
  - CAP-083
  - cap083-qe
  - 6c4fed6e
  - R62-2
  - NFR-10
  - test/cli/cap083-qe.test.ts
  - grugops/qe-CAP-083
  - b63492f0
supersedes: 
seal: sha256:2585ea3a54634633d6485a8537e11cc4db94bb72be2f42c50dfbf601be310dcf
---

# QE/E2E: CAP-083 QE tests on grugops/qe-CAP-083 at b63492f0 (artifact pointer)

Task cap083-qe, routing 6c4fed6e. Worktree /tmp/capdesk-cap083-qe, branch `grugops/qe-CAP-083` cut from candidate 78e02bd8. Commit b63492f0 adds one new file, `test/cli/cap083-qe.test.ts`, with 15 cases. No existing test was edited (`git diff --stat 78e02bd8 b63492f0` shows 1 file, 273 insertions). The branch is not pushed.

## Cases
- **Race (3 cases, EACCES/EIO/ESTALE):** the plan (a9c95d2d) dropped this test and the engineer (732fa4cf) left it open. `<a>` = X stops at 200 of 201, then `<b>`'s listing fails. node:fs is wrapped as in cap082-qe.test.ts: the scan's listings pass first, then 3 good listings (check a, check b, resolve a), then the 4th (resolve b) throws. Expect exit 2 and 202 errors: X's 200, X's count problem, then CAP-082's `the directory cannot be listed (<code>)`. The test also asserts that exactly 4 listings ran and that no forged text leaks.
- **Boundary:** X with exactly 200 broken files does not stop, and Y with 201 does. Expect 401 errors with one count problem, Y's, last. This guards against the fix inventing a count problem.
- **Two full ids with one id16** (`sha256:X+b*48`, `sha256:X+c*48`): 202 errors, X's 200 once, then two count problems.
- **Criterion 3 reversed** (`<a>` the full id, `<b>` the id16): 202.
- **Text output** (no `--json`): exit 2; stderr has one `201` count line, one `205` count line and 400 mismatch lines.
- **isCountProblem table (8):** true for the count problem of `positions` and of `policy`. False for the listing problem, a candidate file, a candidate file whose message carries the count prefix, the heads-file count problem (`.capdesk/state.yaml`), the count message with no file, and the count message under another code.

## Red at base
I copied the file into a throwaway worktree at base f71365a0 (removed afterwards, no `git stash`). There 14 of 15 fail. The race gives 201 (the listing problem is dropped behind `<a>`'s count problem), two full ids gives 201, reversed gives 201, and text output gives 0 lines for the 205 count. The 8 table cases fail because `isCountProblem` does not exist at base. The boundary case passes at base as well, which is expected because it is a guard.
