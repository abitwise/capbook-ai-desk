---
id: 20261128T224521Z-software-engineer-observation-7b088c3f
kind: observation
by: software-engineer
at: 2026-11-28T22:45:21.585Z
verified_by: 
confidence: high
refs:
  - CAP-007
  - src/core/book/paths.ts
  - src/core/book/lock.ts
  - src/core/book/git.ts
  - src/core/book/writer.ts
  - src/core/book/init.ts
  - test/core/book/paths.test.ts
  - test/core/book/lock.test.ts
  - test/core/book/git.test.ts
  - test/core/book/writer.test.ts
  - test/core/book/init.test.ts
  - docs/commands.md
  - ADR-0004
  - ADR-0026
  - NFR-03
  - NFR-14
supersedes: 
seal: sha256:d755c0c8b3e9d86ca6f4f172844ef4243d787cb1874375b426be18fac671be08
---

CAP-007 fix round (subtask cap-007-r2, senior). Branch grugops/ticket-to-pr-CAP-007, from 5941e89 to head 790cf24. Not pushed, not merged. Plan: Tech Lead re-plan 20261128T222004Z-tech-lead-decision-82060276 (confirmed in 20261128T223132Z-tech-lead-decision-aa75e1c6), adjusted by the Architect's gf-arch21 rulings 20261128T223038Z-architect-design-decision-370f4e0e as the Orchestrator's pull note 20261128T223221Z-orchestrator-decision-36669756 lists.

## Commits (5941e89..790cf24, 5)
- 8387b06 F2, rules a-c: `.git` in any segment; any symlink below realpath(root), the final component included; `.capdesk/scratch/**` and `.capdesk/lock.break` reserved (case-insensitive); an existing parent that is not a directory. Closes gaps 2 and 4a.
- 0111eef F3: the stale-lock break runs only under the O_EXCL guard `.capdesk/lock.break`. Under the guard the breaker re-reads the lock and unlinks it only if the bytes match what it judged and the lock is still stale. ENOENT is tolerated. A leftover guard gives BOOK_LOCKED with file `.capdesk/lock.break` and a hint naming it. The guard is never broken automatically. Closes gap 3.
- 1da1b88 F1 and F5. F1 splits commit scope: the stage set (on disk or in the index, read before staging) goes to `git add -A -f`; the commit set (in the index after add, or in HEAD) goes to `git commit --`. F5: gitInit runs `git init -q` when `rev-parse --git-dir` fails, before `.capdesk/` exists. A failure is GIT_FAILED with a fixed init message and hint, and no `.capdesk/` is made. Closes gaps 1 (and its related case), 4b and 6.
- 4194cbc F4 and Q9, all refused in step 3 with PATH_REFUSED: a directory as target (write or delete), a parent and child in one change set (the child is named), and a delete of a path lstat does not find. A leftover own-name temp file is removed before `openSync(temp, "wx")`. Also updates docs/commands.md. Closes gaps 5 and 10.
- 790cf24 Gap 7, ADR-0026 gf-arch21: init refuses a repository with history with INIT_TARGET_NOT_EMPTY. History means for-each-ref lists a ref, or HEAD resolves. This is pending BA/PM (gf-plan13). The commit is self-contained: `git revert 790cf24` drops it and touches nothing else.

## Gate (one run, worktree, final head 790cf24, Linux, Node v26.12.1, git 2.53.0)
- npm ci: done at start (node_modules was absent).
- npm run -s build was also run before the tests, because the QE race tests and the new F3 race test import dist/.
- npm run -s lint: exit 0.
- npm run -s typecheck: exit 0.
- npm test: exit 0. 45 files passed; 1030 tests passed, 0 failed. This includes the 4 formerly red tests in writer-qe-gaps.test.ts and the 9 in writer-qe.test.ts.
- Coverage: lines 98%, statements 97.38%, branches 93.36%, functions 99.39%. src/core/book has lines 96.76%.
- npm run -s build: exit 0.
- node scripts/check-licences.mjs: "check-licences: ok (package-lock.json)", exit 0.
- Skip count: the vitest JSON reporter exited 0 with total 1030, passed 1030, failed 0, pending 0, todo 0. So N = 0.
- node tools/grugops/skip-integrity.js .grugops/test-skips.md --skip-count 0: "No findings.", exit 0.
- Prettier --check on every changed file: clean.
- 10x stability: `npx vitest run test/core/book/writer-qe-gaps.test.ts` ran 10 times in a row. Each run exited 0 with 4 of 4 passed.
- Race: `npx vitest run test/core/book/lock.test.ts -t "30 rounds"`, the 2-process 30-round test, exited 0 and passed with 0 forks and 0 unexpected results. The "12 skipped" in that output is the -t filter only. The test also passed inside the full npm test run.
- Mutation check of the race test: I put the 5941e89 lock.ts back temporarily and rebuilt. The test then failed with forks in rounds 14 and 28 plus an uncaught ENOENT on unlink. I restored the new lock.ts, rebuilt, and diffed it against the saved copy: identical.
- QE files byte-unchanged: `git diff --stat 5941e89 -- test/core/book/writer-qe.test.ts test/core/book/writer-qe-gaps.test.ts` is empty.
- CAP-056 boundary: src/core has no src/cli import, node:os or node:util; the only grep hit is a comment. The boundary test passes in the suite. No dependency change.

## git diff 5941e89 --stat
11 files changed, 646 insertions(+), 76 deletions(-):
- docs/commands.md: 4
- src/core/book/git.ts: 95
- src/core/book/init.ts: 19
- src/core/book/lock.ts: 46
- src/core/book/paths.ts: 62
- src/core/book/writer.ts: 50
- test/core/book/git.test.ts: 88
- test/core/book/init.test.ts: 89
- test/core/book/lock.test.ts: 103
- test/core/book/paths.test.ts: 48
- test/core/book/writer.test.ts: 118

## Planned contract changes (existing tests of mine; no assertion loosened)
1. paths.test.ts "allows a path through a symlink to a dir inside the book" became "refuses a path through a symlink to a dir inside the book". It expects PATH_REFUSED, file `in/x`, message "path refused: symbolic link on the path". Source: gf-arch21 Q8b, and ADR-0004 Consequences names this flip.
2. writer.test.ts "removes its temp file when a write fails" became "throws when a step 4 write fails, leaving no temp file and releasing the lock". Its old trigger, a directory as target, is now a step-3 PATH_REFUSED (F4). The test now makes step 4 fail with a read-only (0555) directory and keeps the same assertions: throw, no temp file, lock released.
- New refusal reasons are all PATH_REFUSED with fixed text; the path is in `file` only. No new error code.
- GIT_FAILED from gitInit at init carries its own fixed message ("git could not create the repository") and hint. The commit-time GIT_FAILED hint is unchanged and now holds with no gap 4b exception (rule d).

## Deviations and choices
- Resolved-path check (F2) dropped as redundant. Rule b refuses any symlink below realpath(root), and `..` is refused by spelling, so the resolved path equals the spelled path. The old `contained()` is gone. The `out -> outside` and dangling-symlink tests still pass, now through rule b.
- ENOTDIR (F4) sits in paths.ts, in the same component walk as rule b. EISDIR, parent/child and missing delete sit in writer.ts, because they depend on the change set.
- An lstat error other than ENOENT during the path walk is rethrown (INTERNAL_ERROR), not refused.
- F3: under the guard the breaker also re-checks `stale(now)`, on top of the byte-equality. This guards against pid reuse, where a new live process gets the dead pid. If the lock is absent under the guard, the breaker does a plain O_EXCL create with no LOCK_BROKEN warning. A free lock is taken even while a guard is left over, because O_EXCL on the lock alone still allows one holder. Only breaking is blocked by the guard.
- No unit seam for "lock removed between the stale check and the unlink". The ENOENT-tolerant unlink and the absent-under-guard path are covered by the race tests, not by a deterministic unit test.
- F5: if the target is missing, init creates it before gitInit. If gitInit then fails, the created directory stays, as with `git init <dir>`.
- Gap 7: a `.git` gitfile pointing at an outside repository with history (a worktree) is also refused. That is the safe direction; gap 8 is still Security/NFR's.

## New tests (beyond the QE bar)
- paths: rules a and c (6 cases), a final-component in-book symlink, a parent that is a file, a book root reached through a symlink (allowed), and `.capdesk/scratchy` (allowed).
- lock: the guard removed after a break; criterion 20; a free lock taken with a leftover guard; the 30-round race.
- git: a staged-then-deleted path; two failed runs (a write plus a HEAD delete) then one commit with trailer 4; the info/exclude path committed (criterion 18); gitInit on an empty `.git/` and on a garbage `.git`; hasHistory for empty, none, commit and orphan.
- writer: ENOTDIR, EISDIR (write and delete), parent/child, criterion 19, the leftover temp file, criterion 18 (in/x, scratch, sub/.git/config, exclude), and criterion 20 through applyChanges.
- init: an empty `.git/` (exit 0, 1 commit, 1 entry); a garbage `.git` (exit 1 GIT_FAILED, no `.capdesk/`, same on a re-run); criterion 15 (1 commit, orphan HEAD, entries plus history).

## Open items
- Gap 7 is pending the BA/PM scope reading (gf-plan13). Commit 790cf24 can be reverted alone.
- Routed, unchanged: gap 8 and rule e/gap 11 (Security/NFR); gap 9 (CAP-008, CAP-009); the crash-mid-break residual, where a leftover `.capdesk/lock.break` gives BOOK_LOCKED until it is removed by hand (doctor reports it as FILE_UNTRACKED once doctor exists); and the engineer residuals from 20261128T215952Z-software-engineer-observation-cf09e24a.
- The three PR records (built `init --json`, `git log --format=%B`, the ledger cat) are still NOT run, for the guard reasons in the earlier notes. A human runs them once.
- Guard notes: the worktree guard refused a few compound commands (heredoc and python edits that mention git, a git-touching debug repo in the scratchpad, and a chained `git diff`). As it asked, I re-ran them as plain separate commands or used the Edit/Write tools. A secret-read guard refused a grep pattern containing a `.env`-like token. I dropped that term and relied on the CAP-056 boundary test. Nothing was worked around.
- The rebuild order matters: the race tests read dist/, so `npm run -s build` must run before `npm test` on a fresh checkout. QE's earlier gate run has the same dependency.

Not checked: macOS and Node 24.11 behaviour of rules a-d and of the lock guard (CAP-004 CI matrix), and git older than 2.53.0 for `add -A -f` with --literal-pathspecs. UNKNOWN - verify.
