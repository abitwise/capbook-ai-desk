---
id: 20261214T090524Z-uat-planner-observation-93dda78c
kind: observation
by: uat-planner
at: 2026-12-14T09:05:24.603Z
verified_by: 
confidence: high
refs:
  - CAP-060
  - cap060-uat
  - UAT-CAP-060
  - c9031a02
  - f71365a0
  - 20261214T085550Z-orchestrator-decision-d9133251
supersedes: 
seal: sha256:e26dcea3ebd986f2492a5787011566ff2eb59cd8ae6b5ff131cdf5b94c91c628
---

# UAT-CAP-060 rehearsal: commands run and results (cap060-uat)

## Worktree build
Detached worktree /tmp/capdesk-cap060-uat at `c9031a02` (`git worktree add --detach`), `npm ci` exit 0, `npm run build` exit 0, Node v26.14.0, npm 11.21.3, git 2.53.0, Linux. A second detached worktree at base `f71365a0` (node_modules symlinked, `npm run build` exit 0) measured the "before" lines. Both removed afterwards. No `git stash`, no push, main untouched, suite lock not taken.

## Single-file test runs (taskset -c 0, --coverage.enabled=false; no full or heavy run)
At c9031a02: cap060-init-head 2/2, cap060-qe-init 4/4, cap060-gap2 6/6, cap060-gap2-seam 4/4, cap060-qe 7/7, cap060-width 7/7, cap060-write-order 4/4 (34/34). The pack's optional block, extracted from the pack, gave 34/34 again in run 2's build.

## Pack rehearsal
U1 to U7 run twice under dash, each on a fresh scratch folder in the task scratchpad (outside the repo), including U1's `git archive c9031a02`, `npm ci` and build. Run 2 took the blocks out of the pack file as written (only `U` and the checkout path replaced, npm output hidden): dash exit 0, and the 105 expected lines of U1 to U7 equal the output line for line (path prefix normalised to `…/capdesk-uat-060`). Between runs only the `errs` helper changed (it now also prints warnings, so U7's OUT_OF_BAND_PENDING shows). Measured: U2 exit 1 GIT_FAILED, 0 `garbage`, only `.git`, HEAD and refs unchanged, 1 commit, re-run exit 2 INIT_TARGET_NOT_EMPTY; U3 2x GIT_FAILED with only `.git`, then a whole book (1 entry, 1 commit); U4 exit 1 "git could not commit the change" with 11 book entries made, re-run BOOK_EXISTS; U5 INTERNAL_ERROR EACCES on `positions/.0002-8e7a6d97e3701eb0.yaml.<pid>.capdesk-tmp`, state.yaml unchanged, 4/4, doctor clean, retry id 8e7a6d97…, 5/5; U6 EACCES on `policy/.0002-a3c4d674…`, both pointers unchanged, retry 6/6 with files in code-unit order; U7 orphan `imports/d3779aae5a36b7cf.csv`, retry exit 2 FILE_UNTRACKED + OUT_OF_BAND_PENDING, after mv the import lands (id 51b861fa…), same bytes, doctor `no findings (7 ledger entries, 14 ledgered paths)`, 7/7.

## Base f71365a0 (own build, same day)
- Gap 3 (U2 shape): exit 1 GIT_FAILED "git could not commit the change", every book entry made, re-run exit 2 BOOK_EXISTS.
- positions/ 0555, re-import of A (U5 shape): state.yaml changed (` M .capdesk/state.yaml`), retry at 0755 refused FILE_MODIFIED at `.capdesk/state.yaml` + OUT_OF_BAND_PENDING.
- policy/ 0555 (U6 shape): ` M .capdesk/state.yaml`, ` M policy.yaml`; retry refused with two FILE_MODIFIED + OUT_OF_BAND_PENDING.
- positions/ 0555, import of B (U7 shape): ` M .capdesk/state.yaml` and `?? imports/d3779aae5a36b7cf.csv`.

## Other checks
- `git merge-tree --write-tree main c9031a02` (main f77493e4): rc 0, clean (tree 98610882).
- `git diff --stat f71365a0 main -- src test docs package.json`: empty.
- `storeScopedVersion` has no CLI caller (`positions import` uses `planScoped` + the writer), so criterion 6 as written stays test evidence; `ledger adopt` refuses every path under `positions/` and `policy/` (docs/commands.md), so criteria 8 and 9 have no owner route.

## Not checked (UNKNOWN - verify)
- zsh, macOS, running as root, an owner global `core.hooksPath` or signing config beyond `commit.gpgsign=false`.
- `npm test` / skip registry / full gate at c9031a02 (expected 347 files, 9118 tests, N=0).
- What the R1 failed genesis commit leaves under `.git/`.
