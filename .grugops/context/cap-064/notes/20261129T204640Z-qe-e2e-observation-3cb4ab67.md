---
id: 20261129T204640Z-qe-e2e-observation-3cb4ab67
kind: observation
by: qe-e2e
at: 2026-11-29T20:46:40.817Z
verified_by: 
confidence: high
refs:
  - CAP-064
supersedes: 
seal: sha256:9b1c672d4d65f114af38ba8467512205d2b8fd36af5efa9dec4735564b4cae19
---

QE/E2E result, CAP-064, subtask cap-064-qe, 2026-11-29. Branch grugops/ticket-to-pr-CAP-064, reviewed head 27d91b6, new head 9972293 (1 QE commit, test files only). Linux, Node v26.12.1. Inputs: Tech Lead plan e16aa22d, engineer note 49b0c6e0, Orchestrator re-check 4a67078e.

Result: PASS. Criteria 1 to 7 and 9 hold. Criterion 8 holds on Linux only; macOS stays UNKNOWN - verify (owner action).

## Red first on 46df4f9 src (scratch copy: head tests + 46df4f9 writer.ts and lock.ts)
- Engineer tests: T1 7 of 8 fail, T2 5 of 7 fail (C4, C5 FIFO-stdin and C7 killed at 5 s). The positive row, C5 socket-pair and the 4096-byte row pass both ways. U+0130 passes both ways. This matches the engineer's numbers.
- QE tests: 20 of 43 fail on 46df4f9. Two of them show defects that no ticket row measured. A lock that is a FIFO (not a link) hung, and a FIFO ledger hung (both killed at 5 s). releaseLock removed the lock outside the root when the whole .capdesk had been swapped for a link (an NFR-14 write outside the root). An applyChanges on a book with no ledger returned ok true. All 43 pass at the head.
- An in-place checkout of 46df4f9 src was denied by the auto-mode guard. I did not work around it. I used a git archive scratch copy instead.

## Criteria against tests
- C1, C2, C3 (every entry): writer-book-gate.test.ts. QE adds the linked-ledger fixture for applyChangesOrUnchanged and storeScopedVersion. Also NOT_A_BOOK for a .capdesk that is a file, and for a ledger that is a directory, missing or a FIFO (the FIFO row runs in a child). The guard row is a book root that is itself a link, which still writes.
- Writer entries: every exported entry that reaches onLockedBook is applyChanges, applyChangesOrUnchanged or storeScopedVersion. writeChangeSet (caller: init only), takeLock, readLedger and appendEntry are exported without the check, as planned. The trigger (a) grep still gives the 4 known hits.
- Order: on the linked fixture with readonly and a held lock, NOT_A_BOOK. On a real book with a live lock and readonly, PROFILE_DENIED. Otherwise exactly LOCKED. Each of the 3 entries is checked.
- C4 to C7: lock-nofollow.test.ts. QE adds these lock kinds:
  - a FIFO with no writer (child process)
  - a FIFO held open with stale JSON queued, where the bytes stay unconsumed (child process)
  - a directory holding a file, a socket, a dangling link, an unreadable stale lock (chmod 000)
  - a live 4097-byte lock (held) and a stale 4096-byte lock (broken with exactly BROKEN)
  - a leftover guard plus a linked stale lock (LOCKED, both kept), and a leftover guard plus a regular stale lock (exactly GUARDED, both kept)
- Swaps (node:fs wrapped, the config-race precedent):
  - a link swapped in after create's EEXIST, or after the read's lstat (O_NOFOLLOW gives ELOOP): held, link kept
  - a FIFO swapped in after the lstat: fstat refuses it, held
  - after the guard is taken, the lock changes to other stale bytes, to a link holding the same judged bytes (red on 46df4f9), to a directory, or to the same bytes padded past 4096: LOCKED in each case, never removed, guard cleaned up
  - after the guard is taken, the lock is removed: the lock is taken with no warning
- A null lock is never broken or removed. releaseLock keeps a lock that was swapped for a link to a file with our exact bytes, for a directory, for an oversized file, or that sits behind a linked .capdesk. The guard row confirms our own lock is still removed.
- Concurrency (dist, child processes): 3 processes on a free lock, 12 rounds; 3 processes breaking one stale lock, 12 rounds. Results were only ok, ok+LOCK_BROKEN or BOOK_LOCKED, with at most 1 break per round. The chain stayed intact and no lock or guard was left over.
- Lock text: LOCKED, GUARDED, BROKEN and PROFILE_DENIED are asserted as whole objects (file and hint included). No message or hint line in lock.ts changed against 46df4f9. Results for non-regular locks hold no path and no errno text (ELOOP, ENXIO, EACCES, ENOENT, /tmp).
- C8 (writer-dotgit-i.test.ts): no skip, skipIf, runIf, todo or only. It ran on Linux and passed with outcome (i).
  - What it proves on Linux (ext4, case-sensitive, no Unicode folding): the R2 fold does not refuse .g+U+0130+t. The writer lands it as a separate directory, git commits it under that exact UTF-8 name, and .git/config is byte-unchanged. ext4 cannot alias, so this run says nothing about aliasing.
  - What it would prove on a case-insensitive macOS volume: the probe shows the volume folds ASCII case. A pass then shows that this volume does not resolve .gİt to .git for the writer. If the volume aliased, .git/config would change and the leg would go red, which leads to T3b.
- C5 deviation (engineer): sound. On Linux, libuv's "pipe" stdio is a socketpair, and open(/dev/stdin), through /proc/self/fd/0, fails with ENXIO. So the planned row cannot be red. The FIFO opened r+ is a real pipe object that receives no bytes and is never closed. That is the "open pipe" in criterion 5, and the row is red on 46df4f9. The socket-pair row stays as a guard.
- C9: no existing test edited (git diff 46df4f9 shows only 3 new test files plus the 2 QE files). Gate below.

## Merge check (git merge-tree --write-tree)
- HEAD with CAP-008 (34d46ae): clean, tree d8b5a77. On that tree the 3 CAP-064 tests, the 2 QE files and lock.test pass (72 of 72), and the doctor tests pass (89 of 89).
- HEAD with CAP-010 (dddab88): clean, tree 65e5a71. CAP-064, QE, lock and test/core/policy pass (165 of 165). A scratch probe (not committed) calls setPolicy on the linked .capdesk fixture. It gets the NOT_A_BOOK errors, with the outside copy and policy/ unchanged. CAP-010's QE still owes the committed setPolicy row (Tech Lead plan).
- For the Orchestrator, not CAP-064's: CAP-008 and CAP-010 conflict with each other in 6 files (docs/commands.md, src/cli/commands.ts, src/cli/main.ts, src/core/codes.ts, test/cli/book.test.ts, test/core/codes.test.ts).

## Gaps
- G1 LOW (open item, owner): criterion 8 has no macOS evidence. It needs a green macos-latest leg (the matrix has 2) on a CI run that holds this test, or a run on a Mac.
- G2 LOW: in the macOS test, the case probe proves ASCII folding only. If git on macOS refused the path, the result would be GIT_FAILED, which fits neither (i) nor (ii). The leg would go red and need triage. That fails safe and is never a false pass.
- G3 INFO (inside K4): readBookFile returns "missing" when .capdesk itself is a link, so readLock reads such a lock as gone. In takeLock's re-check, a .capdesk swapped for a link after the guard is taken makes create() write the lock through the parent link. Before the fix, the same create followed it too. This is not a regression, and it is the accepted K4 residual "create's wx follows a parent component".
- G4 INFO (inside K4/G2): readLedger still opens with O_RDONLY|O_NOFOLLOW, with no O_NONBLOCK, no fstat check and no bound. A FIFO ledger is now refused only by notABook's lstat. A FIFO swapped in after that check would block.
- G5 INFO: the unreadable-lock row branches on access(R_OK). As root the file is readable, so the row asserts a correct break instead. CI and this host are not root.
- Flaky risk, not from CAP-064: under load average 24 to 36, two CPU-heavy tests hit the 5 s vitest timeout in 2 of 4 full runs (one each). config-bounds.test.ts "5000 unknown keys" timed out in run 2 and passed alone in 448 ms. approval-qe.test.ts "exactly 1048576 bytes" timed out in run 3 and passed alone. Neither touches lock.ts or writer.ts. Run 4 was clean.

## Gate (worktree, head 9972293)
- npm ci ok. npm run lint exit 0. npm run typecheck exit 0. npm run build exit 0. node scripts/check-licences.mjs exit 0.
- Full suite, four runs:
  - run 1, `npx vitest run --coverage`: 2732 of 2733, the config-bounds timeout; no coverage report, because vitest prints none on failure
  - run 2, same command: 2732 of 2733, the config-bounds timeout again; no coverage report
  - run 3, same command: 2732 of 2733, the approval-qe timeout; no coverage report
  - run 4, `npx vitest run --coverage --coverage.reportOnFailure=true`: 130 files, 2733 of 2733 passed, 0 skipped, exit 0. Coverage printed: statements 98.38%, branches 95.22%, functions 100%, lines 98.8%. lock.ts 91.07% statements and 86.48% branches (the engineer had 89.28 and 75.67); read.ts 97.91 and 96.15; writer.ts 98.34 and 93.33. The 80% lines threshold held.
- Skip count 0 (no skipped or todo test in the summary). node tools/grugops/skip-integrity.js .grugops/test-skips.md --skip-count 0: "No findings", exit 0.
- Each full run prints 1 line on stderr, "fatal: not a git repository", from an existing test, as the engineer saw. The run still passes.

## Tests added (commit 9972293)
- test/core/book/cap064-qe.test.ts (34 tests)
- test/core/book/cap064-lock-race-qe.test.ts (9 tests, node:fs wrapped)
