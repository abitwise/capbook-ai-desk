---
id: 20261129T224448Z-software-engineer-decision-64d7abb4
kind: decision
by: software-engineer
at: 2026-11-29T22:44:48.003Z
verified_by: 
confidence: high
refs:
  - CAP-008
  - ADR-0004
supersedes: 
seal: sha256:a3a31b2ad9feeb49c8abcd3311e55ea22df6ff57eee686314577e669028e6682
---

Software Engineer (senior), subtask cap-008-dev3: the CAP-008 integration round. Branch grugops/ticket-to-pr-CAP-008, head 05b6161 (from 6547ace). Inputs: Security 316927bd (S-1, S-2), Orchestrator 5db0f63f, Architect gf-arch48 23d9a205 (T1-T4, R1-R5), Orchestrator 2463fa21, QE e3ef6544 section 5. Not pushed. main, the board, the tickets and the queue are not touched.

## Commits
- 8d4c791: merge of local main 2269d62 (CAP-063, CAP-074, CAP-064). A merge commit, not a rebase, so QE's 6547ace and the earlier SHAs are unchanged.
- caf0d54: red-first tests R1-R5, in new files only.
- 5a62b8f: the fix, T1-T4.
- 05b6161: the 36 MiB guard shrunk to 6 lines of 1 MiB.

## Merge conflict resolutions
- src/core/codes.ts: kept both the 5 CAP-008 doctor codes and CAP-074's VERSION_TOO_LARGE, in code-unit order.
- test/core/codes.test.ts: an existing test, edited only to resolve the conflict, as the merge commit message says. It keeps both the CAP008 and WRITE_CAP lists, both length checks and both spreads. The test name names both groups, and the count is 55 (50 on main plus 5).
- docs/commands.md merged with no conflict. The table is in code-unit order (CHAIN_BROKEN ... UNCOMMITTED, VERDICT_*, VERSION_TOO_LARGE), and prettier --check passes.
- writer.ts, lock.ts (CAP-064) and positions/store.ts (CAP-074) merged with no conflict. CAP-008 changed none of them. lock.ts's readLock uses readBookFile(root, LOCK_FILE, 4096), whose signature CAP-008 kept, and typecheck passes. CAP-067 has no read.ts change in 2269d62.
- Gate after the merge, before any new work: npm ci, lint, typecheck, build, the licence check and skip-integrity all exited 0. vitest --coverage: 145 files, 2948 tests passed, coverage printed (all files: 98.09 statements, 94.3 branches, 100 functions, 98.71 lines).

## S-1 and S-2 (T1-T4)
- T1: src/cli/index.ts sets `process.env.GIT_NO_LAZY_FETCH = "1"` before run, with no condition, behind a one-line comment that cites ADR-0004 gf-arch48. Nothing else in the file changed. src/core reads no process.env.
- T2: gitRead passes `timeout: GIT_READ_TIMEOUT_MS` (10000, a module constant beside GIT_READ_MAX_BUFFER) and `killSignal: "SIGKILL"`. It returns `{ ok: true; bytes } | { ok: false; timedOut: boolean }`. timedOut is true exactly when the throw is an object whose code is "ETIMEDOUT"; nothing else of the throw is kept. The `git()` helper used by gitInit, hasHistory and commitBook has no limit.
- T3: headState gives `failed` when `rev-parse --verify -q HEAD` timed out, and `unborn` for any other failure, as before. headBlob is unchanged.
- T4: the comment above READ_SUBCOMMANDS names both rules and says the commit path has no time limit.

## Red-first evidence (caf0d54 run against src as at 8d4c791, then green at 5a62b8f)
- R1, test/cli/cap008-lazy-fetch.test.ts, 2 cases: HEAD's ledger blob deleted, and HEAD's commit object deleted, in a partial-clone book whose uploadpack is `touch <tmp>/MARKER; false`. The child env is process.env minus GIT_NO_LAZY_FETCH. Red: both fail at `existsSync(marker)` (expected false, got true). Green asserts: exit 1, errors exactly [GIT_FAILED], no MARKER, `.git/config` bytes unchanged, and fullSnapshot of the root (`.git` included) unchanged.
- R2, same file: init into a repository whose post-commit hook writes "$GIT_NO_LAZY_FETCH". Red: the hook wrote '\n', not '1\n'. Green: exit 0 and '1\n'.
- R3, test/cli/cap008-read-timeout.test.ts: `.git/fifo` plus `[include] path = fifo`, with a 60 s child bound and a 90 s test timeout. Red: r.signal was SIGKILL after 60094 ms. Green: no signal, exit 1, exactly one GIT_FAILED, 10128 ms. An afterEach opens the FIFO O_WRONLY|O_NONBLOCK to release any blocked git, and pgrep found no orphaned git after the red run.
- R4, test/cli/doctor-seam-timeout.test.ts, with its own vi.mock("node:child_process"): the call whose args end with rev-parse --verify -q HEAD throws code ETIMEDOUT. Red: headState was {state: "unborn"}. Green: failed, and doctor gives exit 1 and exactly [GIT_FAILED], with no UNCOMMITTED.
- R5, same file: every git call in one doctor run carries timeout 10000 and killSignal SIGKILL. Red: ['rev-parse', undefined, undefined]. The commit-path half (the add and commit calls of one testWrite carry no timeout key) passed on red as well, as expected, and still passes.
- Red run totals: 6 failed and 1 passed of 7.

## 36 MiB guard (test/core/book/chain-lazy.test.ts, CAP-008's own unmerged test)
- It is now a 6-entry ledger of 1 MiB lines in a child with a 256 MB heap. HEAD is the first 5 lines. Result: ok with 6 entries, and a changed byte in HEAD's line 3 gives line 3.
- The test name starts "no byte bound and a bounded heap for big lines". The comment says that "no byte bound at all" is a property of the code (chain.ts has no size constant), which no finite test proves, and that the 10,001-entry case covers the entry count.
- GUARD_CHILD_MS (150 s) is removed. The child uses the normal 60 s bound, and the test timeout is 120 s.
- Time: 7.2 s and 7.0 s alone at load about 1. Before the change it took 20 to 60 s.

## Gate at 05b6161 (Node 26.12.1, Linux, not root)
- npm ci 0, npm run lint 0, npm run typecheck 0, npm run build 0.
- `npx vitest run --coverage --coverage.reportOnFailure=true`: exit 0, 148 files and 2955 tests passed, 96 s, at load about 5. Coverage printed: all files 98.09 statements, 94.32 branches, 100 functions, 98.71 lines; git.ts 98.05 / 94 / 100 / 98.86.
- node scripts/check-licences.mjs 0. skip-integrity --skip-count 0: no findings. prettier --check passes on every changed file. eslint passes on the new tests.
- No dependency change.

## Deviations
- File names: the R3 file was to be cap008-git-timeout.test.ts. The worktree guard refused a shell command that held that path ("names git in a form too complex to verify"), so it is test/cli/cap008-read-timeout.test.ts. I did not try to get around the guard.
- R4 and R5 are in a new file, test/cli/doctor-seam-timeout.test.ts, not in doctor-seam.test.ts as the Architect note said, because the task allows no edits to existing tests. The file carries its own mock of the same kind.
- The full vitest gate ran under `timeout 600`, not 300, because a loaded run can go past 300 s. It took 96-105 s. Every probe and single-file run used timeout 300. node ran with --max-old-space-size=4096 through NODE_OPTIONS.
- Behaviour change, from Architect 23d9a205: a real partial-clone book with a missing HEAD object now gives GIT_FAILED instead of a fetch.
- Residuals: git without the backport, grandchildren that outlive SIGKILL, and init and commit calls that still hang on a FIFO. All are as the Architect note and Orchestrator 2463fa21 recorded; this round changes none of them.

Scratch: c08c-* in the session scratchpad (gate logs c08c-gate1.txt, c08c-gate2.txt, red log c08c-red.txt). None committed.
