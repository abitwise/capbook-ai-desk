---
id: 20261129T234243Z-qe-e2e-observation-0a6cbdf2
kind: observation
by: qe-e2e
at: 2026-11-29T23:42:43.439Z
verified_by: 
confidence: high
refs:
  - CAP-080
supersedes: 
seal: sha256:72a2aecac91cf67185ac2177305d082f4b5089a7f4642a68d389577e3beb9906
---

QE/E2E observation, CAP-080 (book read hardening), subtask cap-080-qe, 2026-11-29. Branch grugops/ticket-to-pr-CAP-080, reviewed at 1d96a75 (on local main 9614e79). Reads: Tech Lead plan 941a6030, engineer note ea6ecd22, Orchestrator re-check 0795a169, CAP-008 Security 316927bd (listDir pointer, J5) and 7165ad66.

Result: PASS. No product gap. One test-strength gap (LOW), one residual outside scope (INFO), one probe blocked by a guard.

## Test commit
- 0e58a22 test(book): new file test/core/book/cap080-qe.test.ts, 67 cases, seam only (no chmod, no skip). Every caller in the plan's table: listDir, readVersion (lstat and open), readHeads (lstat and open), nextNumber, storeScopedVersion (head-file change; a write next to an unreadable 0002), doctor in process (install.json and ledger, lstat and open). For EACCES, EIO, ELOOP, ENXIO, EOPNOTSUPP, plus ENOENT (still dropped) and non-ASCII-upper codes (UNKNOWN, still kept). The thrown errors look like real Node errors (code, syscall, path), and the message holds a marker plus the absolute path. Every result is checked for no marker, no thrown text and no root path. Doctor messages are checked to be printable ASCII.
- Head after the commit: 0e58a22. No src/ edit and no edit to an existing test.

## Criteria against tests, red first on 9614e79 src
Run: `git checkout 9614e79 -- src/core/book/read.ts src/core/book/versions.ts`, then vitest, then restore.
- read-hardening.test.ts plus the 3 edited tests: 12 failed, 41 passed (53). This matches ea6ecd22. C1 EACCES and EIO, C2 (2 cases), C3 EACCES, C4 ENXIO and EOPNOTSUPP, C4 through readVersion, C4 through readHeads, and the 3 edited tests are red. The guards pass on the old code.
- cap080-qe.test.ts on 9614e79: 30 failed, 37 passed (67). Every red case is a change the plan names:
  - listDir keeps each errno (8);
  - readVersion lstat gives FILE_MODIFIED (5) and the 200-cap case (1);
  - readVersion and readHeads open ENXIO/EOPNOTSUPP give not-regular (4);
  - nextNumber gives 0003 (5);
  - store head lstat EACCES/EIO gives FILE_MODIFIED with no data.missing (2);
  - a write next to an unreadable 0002 takes 0003 (1);
  - doctor install and ledger open ENXIO/EOPNOTSUPP (4).
  Every other row is the same on both sides: lstat errnos at readHeads, install and ledger; EACCES/EIO/ELOOP/ENOENT at the open; ENOENT at the lstat.
- C1 to C4 each pass on 1d96a75. C5: no message holds a path, a file byte or err.message, across 67 seam cases and the real probes. There are exactly 3 edited test files' worth of declared edits: `git diff 9614e79..1d96a75 -- test/` shows only the two declared files plus the new one. Skip count 0.

## The three declared integrity edits: each still proves its original claim
1. cap067 `sock` case. readListedFile does no lstat, so the open is reached. probe.opened is 6 and probe.fds is 2, which still proves the socket was opened and gave no fd, and that every fd closed. Only the value changed (unreadable ENXIO to not-regular), and it is still an exact toEqual.
2. cap067 race-at-open. The socket is swapped in by a beforeOpen hook, after listDir's lstat saw a regular file. "not a regular file" can now come from the lstat or from the open, but here the lstat saw a regular file and, without the swap, the message would be MISMATCH. So the exact message still proves the race at the open, with no path, and the MISMATCH and fd checks are unchanged. Weakness, INFO: the test does not assert that the hook fired. The proof is the message.
3. read-walk ENXIO: the hashBookFile half is unchanged. The readBookFile half's claim ("keeps unreadable ENXIO") is reversed on purpose. It is an exact toEqual.

## Callers through the built CLI and real cases (no root; uid 1000)
Probe: scratchpad qe80-probe.mjs, run on dist built from 1d96a75 and on dist built from 9614e79's read.ts/versions.ts, with a diff of the two. Each child has a 10 s SIGKILL timer.
- P0 baseline: doctor exit 0, []. Same on both.
- P1 real listening sockets in positions/, one named with the head's id16 and one numbered 0009:
  - readVersion and storeScopedVersion give FILE_MODIFIED `the stored version is not a regular file`, through the lstat with no open, and nothing is written;
  - nextNumber gives 0010;
  - doctor exit 2 with 2 x FILE_UNTRACKED.
  - Same on both. A real socket never reaches the open (the lstat sees it), so real ENXIO at the open needs the race, which the cap067 race test covers.
- P2 positions/ chmod 0444 (listable, not searchable; the realistic case in the ticket): the only difference between the builds.
  - New: readVersion and store give FILE_MODIFIED `the stored version cannot be read (EACCES)` naming positions/0002-..., with no data.missing; nextNumber gives 0003; the store writes nothing.
  - Old: FILE_MISSING with data.missing; nextNumber gave 0001.
  - doctor is the same on both: exit 2, 2 x FILE_MODIFIED `the ledgered file cannot be read (EACCES)`.
- P3 positions/ chmod 000 (unlistable): FILE_MISSING with no errno, nextNumber 0001, the store writes nothing. doctor is the same on both: exit 2, `the directory cannot be listed (EACCES)` plus 2 x FILE_MISSING `cannot be reached (EACCES)`. See residual R1.
- P4 state.yaml chmod 000: `the heads file cannot be read (EACCES)`. doctor reports `the ledgered file cannot be read (EACCES)`. Same on both.
- P5 a socket as state.yaml: `the heads file is not a regular file`. doctor reports `the ledgered path is not a regular file`. Same on both.
- P6 init into a directory that holds .capdesk/ with a socket lock: BOOK_EXISTS, exit 2. Same on both. init cannot reach a changed read: it reads only its own lock, and readLock maps every non-missing reason to null.
- P7 `init --dispatch claude` exit 2, so no install.json was made. The install read is covered in process by the seam instead: a real install.json can only give ENXIO at the open through a race.

## Write never reuses its number
- Seam: head 0001, plus an out-of-band positions/0002-2222222222222222.yaml whose lstat throws EACCES. storeScopedVersion writes positions/0003-<id16>.yaml, and the stray's bytes are unchanged and never opened.
- On 9614e79 the same write succeeded as positions/0002-<id16>.yaml. That is a duplicate number: O_EXCL does not catch it because the id16 differs, so the plan's "O_EXCL catches a collision" holds only for an equal name. CAP-080 closes this. A real reproduction is not possible without root: an unsearchable directory also blocks the create.

## store.ts head-file change
- Head lstat EACCES/EIO: `{ ok: false, errors: [FILE_MODIFIED cannot be read (<ERRNO>) naming the head file], warnings: [] }`, with no data key.
- Head removed: FILE_MISSING with data.missing.
- The book snapshot (files, HEAD, commit count) is unchanged in both cases. The real P2 and P3 probes also leave the tree unchanged.

## Leaks
No result in the 67 seam cases holds the marker, the `lstat '`/`open '` text or the root path. Every doctor message is printable ASCII. The real probes show only fixed text plus an ASCII errno, and book-relative names.

## Gaps
- G1 LOW (test strength): read-hardening.test.ts "never opens the candidate" does not observe opens. If the errno branch opened the file and then still pushed the errno message, that test would pass. cap080-qe.test.ts closes it: the opened paths are recorded, and the candidate's path is asserted absent for each errno and for 201 strays. I found this by reading the code. The mutation probe that would have confirmed it was blocked by the guard (G3).
- R1 INFO (residual, outside the ticket's scope): an unlistable positions/ (chmod 000) still gives readVersion FILE_MISSING with no errno, and nextNumber 0001. candidates() returns [] on a listDir failure, as documented ("A missing, unlistable or linked directory holds no candidates"). Nothing is written, because the create fails. doctor names it with EACCES. The ticket fixes only per-entry lstat failures. Owner: BA/PM, if wanted.
- G3 blocked by a guard: a temporary src mutation probe (python edit of versions.ts and read.ts, to be reverted afterwards) was refused by the auto-mode classifier. I did not work around it. A temporary `git checkout 9614e79 -- <2 src files>` for the red runs and the old-build probe was allowed and was restored every time (git status clean apart from the new test).
- macOS EOPNOTSUPP: UNKNOWN - verify (seam only; Linux only here).

## Gate (Linux, Node 26, worktree at 0e58a22)
- npm ci: ok. lint (`eslint .`) exit 0. typecheck exit 0. build exit 0. check-licences: ok. skip-integrity `--skip-count 0`: "No findings.", exit 0. Pending + todo = 0 (from the JSON reporter).
- Full suite, once: `npx vitest run --coverage --coverage.reportOnFailure=true`, with the host load average at 16 to 33 on 24 cores while another QE suite ran. Exit 1: 3083 tests, 3080 passed, 3 failed, 0 skipped. All 3 failures were load timeouts:
  - test/cli/doctor.test.ts "an unsorted list, a duplicate path ..." (5 s);
  - test/core/positions/cap074-qe.test.ts "refuses 16777217 bytes ..." (120 s);
  - test/core/positions/write-cap.test.ts "(a) refuses it on a book with no head ..." (120 s).
  Each was re-run alone: doctor.test.ts 41/41. cap074-qe plus write-cap together gave 6/7. The failure that time was write-cap "stores it, and its read accepts it, in a child under --max-old-space-size=1536" (50 s, load average 33; the error was not captured), and that case alone then passed. None touches a changed path: the regular-file read and the write are unchanged. This is the same class as CAP-081. cap076-qe was not seen failing.
- Coverage printed: All files 98.15 stmts / 94.54 branches / 100 funcs / 98.77 lines. read.ts 99.43 / 98.85 / 100 / 99.3 (line 100 uncovered). versions.ts 100 / 94.66 / 100 / 100.
- The Orchestrator's clean-room 3016/3016 plus 67 new cases is 3083, which matches the count.

## For the Orchestrator
PASS: there is no product failure. Proposed move: In Review -> In Security/NFR. The plan triggers NFR-04, NFR-14 and NFR-10, and its Security review list (items 1 to 9) is open. G1 is already covered by 0e58a22. R1 is the BA/PM's call. The board, tickets and queue are not edited, and nothing is pushed.
