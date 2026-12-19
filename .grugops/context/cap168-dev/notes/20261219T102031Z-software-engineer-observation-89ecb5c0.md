---
id: 20261219T102031Z-software-engineer-observation-89ecb5c0
kind: observation
by: software-engineer
at: 2026-12-19T10:20:31.258Z
verified_by: 
confidence: high
refs:
  - CAP-168
  - a71d5ab4
  - ad053cdd
  - FEAT-001
  - NFR-03
  - NFR-10
supersedes: 
seal: sha256:fa3b99a5b2f02dec7cb9a91fefa4003779de148bbd89b37295203c3e2386f8d5
---

CAP-168 built, tests first. Branch `grugops/ticket-to-pr-CAP-168`, worktree /tmp/capdesk-cap168, one commit on main c8f50b0f: **a71d5ab4e510971e0d02e815105f6999d26a0512**. Not pushed, no board move. Level: mid, as planned. (Kind is observation: no sha/gate_run/content_hash exists for an artifact-ref; the commit above is the artifact.)

## Files
- `src/core/book/write-all.ts` (new, T1): `writeAll(fd, bytes, done = {written: 0})`, the only `writeSync` under `src/` (criterion 5: `grep writeSync src` gives this file only).
- `src/core/book/writer.ts`: its `writeAll` and the `writeSync` import are replaced by an import.
- `src/core/book/ledger.ts` (T2): `appendEntry` takes the size by `fstatSync`, `writeAll`s the line as bytes; on a throw with `written > 0` it calls `cutBack` (size equals old + written, then `ftruncateSync` + `fsyncSync`, fault swallowed), then rethrows the first error. The normal `fsyncSync` is outside that catch.
- `src/core/book/lock.ts` (T3): `create` uses `writeAll`; on a write or close fault it closes, unlinks the file it made (fault swallowed) and rethrows the first error. EEXIST is never unlinked. `takeLock` unchanged.
- Tests: `test/cli/short-write.test.ts` (14), `test/core/book/append-cut.test.ts` (4). No existing test edited, no `vitest.config.ts` edit.

## Criteria and tests
- 1 (short write, first option: exit 0, 1 whole new line, HEAD equals disk, doctor clean): short-write.test.ts "criterion 1".
- 2 (half then ENOSPC, and half then 0 bytes; new and changed prices file; exit 1, 1 error, HEAD same, ledger byte-identical; following only the doctor hints, then the next `prices set` exits 0): "criterion 2", 4 cases. Hint-following restores a tracked file from git and removes an untracked one. Plus the autocommit-off case (exit 1, ledger byte-identical; third bullet not asserted).
- 3 (lock): `.capdesk/lock` with half+ENOSPC, half+0 bytes, ENOSPC at once; `.capdesk/lock.break` while a stale lock is broken (stale lock stays, next write gives exactly LOCK_BROKEN); `.capdesk/lock` again after the stale one was removed. Each: exit 1, 1 error, book byte-identical, no lock or guard left, next write exits 0.
- 4 (real `ulimit -f`, built CLI under bash, ledger grown until the next line crosses a 1024 multiple): non-zero exit, ledger and HEAD unchanged, prices file on disk.
- 5: the grep above. 6: no existing test failed (see below).
- append-cut.test.ts: own half cut back; other bytes added meanwhile means no cut and first error thrown; ftruncate fault means first error thrown and doctor CHAIN_BROKEN; fsync-only fault keeps the whole line, no truncate.
- Red at base (shown): 17 of 18 new tests red (the fsync-only case passes at base, as it should). Without the cut: 8 red. Without the size check: the "other bytes" case red.
- Wrapper takes a string and bytes; lock match is any `wx` open of a name starting `lock`, `lock.break` separate, so CAP-174's `scratch/lock.<pid>` fits.

## Deviations
- The "changed prices file" case sets a second instrument (ETF-OTHER, added to the test master) on the same date. Setting the same subject again is refused with PRICE_CONFLICT, so it cannot change an existing file.
- Autocommit-off test: no hand commit is needed (testWrite commits under the old config); it asserts a clean `git status` instead.
- T4 and criterion 8 skipped by order; `docs/commands.md` untouched.

## Ran (core 3, `taskset -c 3`)
- eslint on `src` and the two new test files: clean. `npm run typecheck`: clean. `npm run build`: clean.
- `vitest run --project light --coverage.enabled=false`: 414 files, **413 passed, 1 failed**; 10845 passed, 5 failed, 0 skipped. The 5 failures are all `test/build/package-files.test.ts`: `npm pack --dry-run --json` in this environment prints an object keyed by package name, not an array, so the test throws "npm pack did not list exactly one package". It does not touch the four changed files; I did not rerun it on `main` (UNKNOWN - verify there, likely a local npm version point).
- The vitest header said CAPDESK_T1_EXCLUDE left out the 5 T1-gated parse-work files for that run.

## Not run
- Heavy project, so `parse-work-p4b-children.test.ts` (the plan wanted it) and the other T1-gated files did not run; CI-mode check; full `eslint .` (only changed paths); macOS leg of criterion 4 (UNKNOWN - verify); E-168-3 manual look (adapter generate rerun, real SIGKILL during the append).
- Not checked: the cut runs only under the lock because of the callers of `appendEntry` (writeChangeSet under onLocked, `init` direct); I did not re-audit `init`. For the review: the cut is the first code that removes ledger bytes.
