---
id: 20261129T211815Z-software-engineer-decision-352c7d58
kind: decision
by: software-engineer
at: 2026-11-29T21:18:15.685Z
verified_by: 
confidence: high
refs:
  - CAP-076
supersedes: 
seal: sha256:063adc54f3fba3269c5bf8aab238e67b5b8b63452361900118d13b627ba873a0
---

Software Engineer (mid), CAP-076, subtask cap-076-dev, 2026-11-29. Branch grugops/ticket-to-pr-CAP-076 from 2269d62, worktree-isolated. Plan followed (Tech Lead note a5d8b348), no deviation of substance.

## Commits (2 on 2269d62)
- a17f60a test(book): the red test file, test/core/book/ledger-nonregular.test.ts (16 tests), committed first.
- HEAD (see the reply) fix(book): src/core/book/ledger.ts, +20/-3.

## T1, src/core/book/ledger.ts
READ_FLAGS gains O_NONBLOCK; APPEND_FLAGS gains O_NONBLOCK; fstatSync imported; module-private mustBeRegular(fd) throws the fixed `ledger: the ledger is not a regular file` (no path, no bytes). It is the first statement inside the existing try of readLedger (before readFileSync) and of appendEntry (before writeSync); the existing finally closes the fd on every path. ENOENT at the read open still gives []; a missing ledger is still created on append. Signatures and exports unchanged; no other src file touched. Comment above the flags updated.

## Criteria against tests (all in ledger-nonregular.test.ts; (i) FIFO, (ii) socket, (iii) symlink to an outside file, (iv) FIFO with a reader)
- C1 readLedger direct: it.each (i)-(iii), act child on dist, threw, ms < 5000, no ZZLEDGER in message or stack, outside file byte-identical, object kind unchanged.
- C2 appendEntry direct: it.each (i)-(iii) as above plus saved ledger and outside file (still 1 line) byte-identical; (iv) a separate reader child opens the FIFO O_RDONLY|O_NONBLOCK, says ready, polls until a stop file, and must report bytes 0.
- C3 applyChanges, swap at the ledger read: it.each (i)-(iii) on a 2-entry committed book; seamFired, threw, ms < 5000, a.txt absent, saved ledger and outside file byte-identical, commit count unchanged, .capdesk/lock absent, object in place.
- C4 applyChanges, swap at the append: same, a.txt not asserted (ticket Out of scope).
- C5 in-process on regular files: missing ledger reads [], append creates a regular file holding exactly entryLine(entry), two appends read back in order. Guards, green before and after. The rest of criterion 5 is the existing suite, unedited.
- Harness: SIGKILL timer 10 s per child, awaits close of every child, afterEach kills leftovers; the swap wraps fs.openSync and calls syncBuiltinESMExports before dist is imported (config-race.test.ts); per-test timeout 20 s ((iv) 30 s, reader has its own 15 s kill). No skip, skipIf, runIf, todo or platform branch. The tests assert threw, never an errno.

## Red first (a17f60a, ledger.ts at 2269d62, 5 failed, 11 passed, 42 s)
- C1(i) FIFO: child hung, killed at 10 s (10115 ms).
- C2(i) FIFO: hung, killed (10132 ms).
- C2(iv): reader received 257 bytes (the plan measured 246; the entry text differs), expected 0.
- C3(i) FIFO: hung, killed (10059 ms).
- C4(i) FIFO: hung, killed (10061 ms).
- The (ii) and (iii) rows already pass before the fix (ENXIO and ELOOP), as the plan said. `ps` after the run: 0 leftover child processes.
After the fix: 16/16 pass in 2.65 s, 0 leftover processes.

## Caller-watch (at HEAD)
- readLedger definition ledger.ts:145 (was 130); appendEntry definition ledger.ts:168 (was 152). The plan's prototype said 139 and 162; the comment I wrote is 6 lines longer.
- Writer-entry grep `git grep -nE "\b(writeChangeSet|takeLock|releaseLock|readLedger|appendEntry)\(" -- src`: 13 hits (unchanged).
- `appendEntry(` in src: 2 (ledger.ts:168, writer.ts:261). `readListedFile(`: 2. Trigger (a) grep: 4 (init.ts, store.ts, as before). readLedger caller: writer.ts:218; appendEntry caller: writer.ts:261.

## Gate (Linux, Node 26, worktree at HEAD)
- npm ci ok; npm run lint clean (eslint . ran clean in the worktree); npm run typecheck exit 0; npm run build exit 0.
- npx vitest run --coverage --coverage.reportOnFailure=true: 133 files, 2757 tests passed (2741 at 2269d62 + 16 new), 0 skipped, 0 failed; the coverage report printed: Statements 98.39%, Branches 95.24%, Functions 100%, Lines 98.81%. ledger.ts: 97.5 / 96.55 / 100 / 100 (only uncovered statement is line 87, not changed here). No load timeout, no re-run needed.
- node scripts/check-licences.mjs: ok. prettier --check on both changed files: clean. skip-integrity.js .grugops/test-skips.md --skip-count 0: No findings, exit 0.
- No existing test edited. Scratch files (c76-*) are in the scratchpad only, not committed.

## Deviations
None of substance. Line numbers differ from the prototype (above). Reader byte count 257, not 246.

Not checked: macOS (EOPNOTSUPP for a socket open, ENXIO for a write-only O_NONBLOCK FIFO open with no reader, socket path length): UNKNOWN - verify until a macos-latest leg runs; the tests assert only threw. Residuals as in the plan: K4/R-064-1, a regular-file or hard-link swap (passes fstat), R-064-2b (unbounded read), the path in the ELOOP and ENXIO text. A swap before the append leaves the step 4 files for doctor, as for an EIO.
