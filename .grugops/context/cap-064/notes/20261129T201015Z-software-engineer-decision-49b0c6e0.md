---
id: 20261129T201015Z-software-engineer-decision-49b0c6e0
kind: decision
by: software-engineer
at: 2026-11-29T20:10:15.500Z
verified_by: 
confidence: high
refs:
  - CAP-064
supersedes: 
seal: sha256:2274519d8ada6111bea56b6651d45c0d43dbc7c3d402e21fd8cc924d794d152e
---

Software Engineer (mid) report, CAP-064, subtask cap-064-dev, 2026-11-29. Branch grugops/ticket-to-pr-CAP-064, base 46df4f9, head 27d91b6. Followed the Tech Lead plan (note 20261129T200206Z-tech-lead-decision-e16aa22d) T1 to T3. T3b not needed. Nothing pushed, main untouched, no existing test edited.

## Commits (46df4f9..27d91b6)
- 1b7eaee test: red first, T1 (writer-book-gate.test.ts)
- 3dca0b5 test: fix the storeScopedVersion row (compare the positions/ listing; a makeBook root already has positions/)
- 1e7dcc7 feat: T1, writer.ts onLockedBook runs notABook(root) first, then profileDenied, then takeLock. Doc comment updated.
- 0dc613a test: red first, T2 (lock-nofollow.test.ts)
- 3b7da37 test: type the child pipes (stdout and stderr nullable once stdin is a variable)
- 54426dd feat: T2, lock.ts readLock on readBookFile(root, LOCK_FILE, 4096); missing is undefined, any other fault null; readFileSync import gone; header comment updated; LOCKED, GUARDED and BROKEN text unchanged.
- 27d91b6 test: T3, writer-dotgit-i.test.ts (one test, every leg, evidence on Linux, not red first; said so in the commit body)
Files: src/core/book/writer.ts, src/core/book/lock.ts, 3 new test files. 5 files, no paths.ts change.

## Criteria against tests
- Criterion 1, 2, 3 (NOT_A_BOOK inside the writer, nothing touched, every entry): test/core/book/writer-book-gate.test.ts. C1 linked .capdesk (outside copy snapshot equal, 1 ledger line, no lock or lock.break, a.txt absent, commit count same). C2 linked ledger (target byte-identical, no lock files). C3 rows: applyChanges, applyChangesOrUnchanged (NOT_A_BOOK, not NO_CHANGE), storeScopedVersion (outside snapshot equal, positions/ listing equal), positive row (ordinary book: ledger +1 line, +1 commit). Order row: readonly profile on the linked fixture gives NOT_A_BOOK, not PROFILE_DENIED. Extra row: an empty directory gives NOT_A_BOOK and no .capdesk is created.
- Criterion 4 (FIFO lock): lock-nofollow C4, child process on dist, 5 s SIGKILL. One BOOK_LOCKED error with the exact message and hint, no warnings, ledger byte-identical, a.txt absent, link and readlink target in place.
- Criterion 5 (/dev/stdin lock): lock-nofollow C5, two rows (stdin a socket pair, stdin a real FIFO fd). Same assertions.
- Criterion 6 (stale-looking file behind a link, in process): lock-nofollow C6. One BOOK_LOCKED, no LOCK_BROKEN, link in place, target byte-identical, JSON of the result holds neither the fake path nor its content, no lock.break, ledger byte-identical.
- Criterion 7 (releaseLock on a swapped lock): lock-nofollow C7, child process. Exit 0 within 5 s, link in place.
- Bound rows: lock-nofollow, a 4097-byte stale-looking regular lock is held, never broken, byte-identical; a stale lock of exactly 4096 bytes is still broken (LOCK_BROKEN), so the bound is exact.
- Criterion 8 (U+0130): test/core/book/writer-dotgit-i.test.ts. .git/config byte-identical; then (i) ok with empty git status --porcelain and the exact path in git ls-tree -r -z --name-only HEAD, or (ii) PATH_REFUSED for that file and an unchanged snapshot. A darwin-only plain `if` runs the CaseProbe/caseprobe check first and throws if the volume does not fold case. No skip, skipIf, runIf or todo. On Linux it passes (evidence, not red first). macOS result stays UNKNOWN - verify: needs a green macos-latest leg on CI that holds this test, or a run on a Mac by the owner.
- Criterion 9 (existing tests unedited): no existing test file is edited; full suite green.

## Red-first evidence (46df4f9 src code, new tests)
- T1 at 3dca0b5 test with 46df4f9 writer.ts: 7 of 8 failed (C1, C2, C3 applyChanges, C3 applyChangesOrUnchanged, C3 storeScopedVersion, order row, empty-dir row); positive row passed. Failures: GIT_FAILED or FILE_MISSING instead of NOT_A_BOOK; ELOOP thrown from readLedger for C2 (the writer followed the ledger link); PROFILE_DENIED in the order row; ENOENT thrown from takeLock in the empty dir.
- T2 at 0dc613a with 46df4f9 lock.ts: 5 of 7 failed. C4, C5 (FIFO stdin) and C7 were killed by the 5 s SIGKILL ("timed out", about 5.05 s each). C6 and the 4097-byte row failed on the stale link being broken and the padded lock being judged stale. Passed before and after: C5 with a socket-pair stdin and the exactly-4096-byte row (guards).
- T3: Linux evidence only, as planned.

## Gate (Linux, Node 26, in the worktree)
- npm ci ok; npm run lint exit 0 (npm run lint ran clean in the worktree); npx eslint . --ignore-pattern '.claude/' exit 0; npm run typecheck exit 0; npm run build exit 0.
- npx vitest run --coverage: 128 files, 2690 of 2690 passed, 0 failed. Coverage report printed: Statements 98.32%, Branches 94.86%, Functions 100%, Lines 98.73%. lock.ts: 89.28 stmts, 75.67 branches. Threshold held.
- node scripts/check-licences.mjs: ok.
- prettier --check on the 5 changed files: clean.
- vitest --reporter=json: 2690 total, 2690 passed, 0 failed, numPendingTests 0, numTodoTests 0. skip-integrity.js .grugops/test-skips.md --skip-count 0: "No findings", exit 0.
- No timeouts under load, no failure that is not mine, no flake seen in 3 full runs (the Tech Lead's 1707 of 1708 did not reappear). The full run prints "fatal: not a git repository (or any parent up to mount point /)" on stderr from some existing test; the run still passes. I did not trace it and it is not from the CAP-064 tests as far as I saw.

## Deviations
1. C5 on Linux: the plan's stdio ["pipe","pipe","pipe"] gives the child a socket pair as stdin. open() on /dev/stdin then fails with ENXIO, so unpatched code survives and C5 is not red. I kept that row (a guard that stays green) and added a second row where the parent opens a FIFO with "r+", never writes, and gives that fd to the child as stdin. That row blocks unpatched code and is killed at 5 s (red), then passes after the fix. The parent closes the fd after the child exits.
2. Two small test fixes in separate commits (3dca0b5, 3b7da37), not amended into the red commits after the first amend: a positions/ check that wrongly assumed the directory is absent in a makeBook book, and nullable child pipes under tsc.
3. Extra rows beyond the plan: empty-directory NOT_A_BOOK, and the exactly-4096-byte stale lock is broken.
4. No other deviation. No hint pointing to doctor, bookGate and writeChangeSet untouched, no /dev/zero test.

## For QE and Security
- T1 refusal covers applyChanges, applyChangesOrUnchanged and storeScopedVersion through onLockedBook; if CAP-010 lands first, add a setPolicy row per the plan.
- Residual K4 (swap between notABook and takeLock) unchanged and accepted.
