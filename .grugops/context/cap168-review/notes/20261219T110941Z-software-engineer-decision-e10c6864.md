---
id: 20261219T110941Z-software-engineer-decision-e10c6864
kind: decision
by: software-engineer
at: 2026-12-19T11:09:41.616Z
verified_by: 
confidence: high
refs:
  - CAP-168
  - a71d5ab4
  - 89ecb5c0
  - ad053cdd
  - 90ece17f
  - NFR-03
  - NFR-10
supersedes: 
seal: sha256:c5e01ada6d0f1cffb71f7eba37df2c859c041573008e392c92e43c9863c340b7
---

Review: pass
Commit: a71d5ab4e510971e0d02e815105f6999d26a0512

Agent code review of CAP-168, diff c8f50b0f..a71d5ab4. I did not write it. No blocking finding. T4 and criterion 8 are left out as routed.

## The cut (first code that removes ledger bytes)
- **Callers.** `appendEntry` has one caller in `src/`: `writeChangeSet`. That has three:
  - `writeBuilt` (applyChanges, applyChangesOrUnchanged, adoptPaths), inside `onLocked`;
  - `applyInstall`, inside `onLocked`;
  - `initBook`, direct, after its own `takeLock` and before the `releaseLock` in its `finally`. Its exclusive `mkdir .capdesk` also stops a second init first.
  All are synchronous, so the lock is held for the whole append and cut. No path runs the cut without the lock.
- **Only this call's bytes.** It cuts to the size taken on the same descriptor before the write, and only if size = old + written. It never runs with 0 bytes written or after a whole line: the normal fsync is outside the catch.
- **Residual, accepted:** between the size check and `ftruncateSync`, a writer that ignores the lock could append and lose bytes. No capdesk path does that, and D-168-1 rules this check sufficient.

## `create` in lock.ts
- EEXIST returns before the unlink, so another holder's file is never unlinked there. The unlink is reached only after our own `wx` open made the file.
- While our file is partial, another process reads no valid JSON, so it is not stale and not broken. While it is whole, our pid is alive, so it is not stale either.
- **Not "never" in the absolute sense.** The unlink is by path with no content check. Our lock would have to be replaced between our open and our unlink: by hand, or by a capdesk in another pid namespace with the same host name, and then only if our close also fails after a whole write. The second needs the existing pid-liveness limit of ADR-0004. Not blocking; CAP-174 rewrites `create` and can weigh it.

## Deviations: both accepted
1. ETF-OTHER in the "changed prices file" case: `prices/set.ts` does refuse a different value for the same key with PRICE_CONFLICT, so a second instrument is the way to change an existing file. The case still tests what the plan asked.
2. Autocommit-off with no hand commit: `testWrite` goes through `applyChanges`, and the test asserts a clean `git status`. Same precondition.

## Criteria
1 to 4 have meaningful tests, and they pass. 5: one `writeSync` call under `src/`, in `write-all.ts`, count used. 6: no existing test file in the diff, lint (changed paths) and typecheck exit 0; the gate run is still to come. No test-skips row, dependency or secret in the diff.

## Ran (core 3, light, scratch copy of the commit)
- The 2 new test files pass. All of `test/core/book`: 1512 passed, 3 failed, all `layout-names.test.ts`, because the copy is no git repository; that file passes 3/3 in the worktree.
- Mutations, all caught: no size check (1 red), no truncate (8), fsync inside the catch (1), `create` never unlinks (7), unlink on EEXIST (26 red across the lock tests and short-write).
- Own probes: a lock close fault removes the lock and throws the first error; a foreign, empty or cut lock file is kept byte for byte; `adapter generate` with the append cut leaves the ledger identical, and after moving `install.json` out as the hint says, the rerun exits 0 and doctor is clean (first half of E-168-3).

## Advisory, no change asked
- **A1, `init`.** With the first append cut, init exits 1 and leaves a 0-byte ledger and the genesis files. A rerun gives BOOK_EXISTS, and doctor gives CHAIN_BROKEN with a "restore it from git" hint although there is no commit. Nothing of value is lost; deleting the new directory clears it. Better than base, which ignored the short count. Outside the criteria; BA/PM may want a ticket.
- **A2.** The lock's close-fault branch has no test in the branch; my probe covered it once.

Not checked: heavy and T1-gated files, full `eslint .`, the CI-mode check, macOS for criterion 4, a real SIGKILL in the append, and the 5 `package-files.test.ts` failures (the board puts them on npm 12; not rerun here).
