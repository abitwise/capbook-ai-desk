---
id: 20261129T171016Z-qe-e2e-observation-194af5ae
kind: observation
by: qe-e2e
at: 2026-11-29T17:10:16.589Z
verified_by: 
confidence: high
refs:
  - CAP-070
supersedes: 
seal: sha256:4aaa0d897450274e6db7fe2706b4eae53371114bf6931a1d7e8d2f879fd2fdbf
---

QE/E2E result for CAP-070 (subtask cap-070-qe), 2026-11-29. Branch grugops/ticket-to-pr-CAP-070, head 82c1d2b (a35af3c plus one QE test-only commit). Linux, Node 26.12.1. Result: PASS. Security/NFR re-check of R-066-2 is next, per the Tech Lead plan.

## Criteria against tests
- Criterion 1 (symlink swap): config-race.test.ts "criterion 1" checks the exact single problem via toEqual (no line or field), that the secret is absent from JSON.stringify(result), no throw, outside bytes equal, and the flags O_NOFOLLOW|O_NONBLOCK with no write bit. QE re-ran it in a child on the built dist module with the real node:fs (no vitest mock): refused, the secret is absent from stdout, and the outside file is unchanged.
- Criterion 2 (FIFO swap): child process with a 10 s SIGKILL timeout. It checks swapped=true, elapsed < 5000 ms and the exact problem. A throw in the child exits non-zero, so execFileSync fails the test.
- Criterion 3: the full suite passes, and no existing test file changed (see integrity). A regular config still gives ok:true. A missing config still gives "missing".

## Red-first re-check (QE, independent)
I wrote f817566:src/core/book/config.ts into the worktree, then ran `npx vitest run test/core/book/config-race.test.ts --coverage.enabled=false`. Result: 5 failed, 3 passed. Criterion 1 got `field: secret_from_outside_the_book` / `unknown key`. The dangling-symlink test got `missing`. The in-process FIFO test hit `blocking open of a FIFO`. The directory test got EISDIR. The criterion 2 child timed out (ETIMEDOUT at 10042 ms). The 3 passes are the intended guards: EIO rethrow, regular load and missing. On the same base, QE's own file gave 6 failed and 5 passed; the 5 passes are guards that hold before and after the fix. config.ts was restored with git checkout, and the worktree was clean afterwards. The engineer's red-first claim is confirmed.

## Orchestrator probe: deletion between lstat and open
Ruling: the probe does not hold, so this is not a gap. The open's own catch rethrows ENOENT. That catch sits inside the outer try, whose catch maps ENOENT to `the config file is missing`. The ticket says exactly this: "ENOENT still gives the config file is missing". loadConfig never throws there, so the CLI never shows INTERNAL_ERROR for it. A QE test pins the behaviour: the file is deleted after the real lstat, the result is the single "missing" problem, there is 1 open and no fd.

## Swap paths (QE file test/core/book/config-race-qe.test.ts)
- Symlink to an outside file, absolute (engineer) and relative (QE): refused, outside bytes unchanged.
- Symlink to an outside directory: refused, no fd left open, 0 bytes read.
- Dangling symlink: refused, not reported as missing (engineer).
- Symlink to a FIFO: ELOOP, refused, no block.
- FIFO: refused by fstat, 1 open, 1 close, 0 bytes read (engineer, plus the child test).
- Directory: refused, exactly 1 open, 1 close, 0 bytes read (QE tightened the engineer's closes===opens check).
- Unix socket (made with net.listen): the open fails with ENXIO on Linux, and the error is rethrown. No fd and 0 bytes read. See gap 1.

## fd closed on every path
- ELOOP and ENOENT: the open fails, so no fd exists.
- fstat refusal: closed (engineer).
- fstat throws EIO: closed, and the error is rethrown (QE).
- read throws EIO: closed, and the error is rethrown (QE).
- 65537-byte bound hit: closed, with exactly 65537 bytes read (QE).
- Regular load: 1 open, 1 close (engineer).

## No outside value in the result or any message
Every link-based swap is refused before any read, so 0 bytes reach the parser. The secret key was absent from the result in process and from the child's stdout.

## CAP-066 bounds
All CAP-066 bound tests pass unedited. Through the new open, a swapped-in in-book regular file with 205 long unknown keys gives 200 cut problems (`k`x64 + `...`, message "unknown key (key cut to 64 code points)") plus the count problem "has 205 faults; only the first 200 are listed". A 200 KB file reads 65537 bytes and is refused as larger than 65536 bytes.

## Test integrity
`git diff --stat 28face5 HEAD`: src/core/book/config.ts (+26/-2), plus the two new files test/core/book/config-race.test.ts and test/core/book/config-race-qe.test.ts. `git diff --name-status 28face5 HEAD -- test/` lists only A (added) entries, so every existing test file is byte-unchanged. No .skip, .only or .todo appears in either new file. .grugops/test-skips.md was not edited.

## Gate (worktree, after npm ci, run once)
- npm run lint 0; npm run typecheck 0; npm run build 0.
- npx vitest run --coverage: exit 0, 81 files, 1897/1897 passed (1886 + 11 QE), 0 failed, 0 pending, 0 todo. The known contract-qe-r2 test passed, so no re-run was needed.
- Coverage: all files 97.83 stmts / 94.15 branch / 100 funcs / 98.41 lines. config.ts: 98.87 / 93.61 / 100 / 100. Uncovered lines 133 and 145 were uncovered before this change.
- skip-integrity --skip-count 0: No findings, exit 0. check-licences: ok.

## Gaps
1. LOW. A socket swapped in after the lstat makes the open fail with ENXIO (Linux; macOS is believed to give EOPNOTSUPP, UNKNOWN - verify). loadConfig rethrows it, so the CLI reports INTERNAL_ERROR instead of "not a regular file". This matches the ticket's letter ("other errnos are rethrown as at 94422e6") and the base behaviour. There is no hang, no read and no outside value. The QE test pins the rethrow. Security/NFR may choose to map ENXIO/EOPNOTSUPP to the refusal. If it does, that test must change.
2. INFO, outside the ticket's scope. A swap to another regular file passes fstat and is read, including a hard link to an outside file on the same file system. The code does not compare dev/ino between the lstat and the fstat. Setting this up needs write access to .capdesk, which is the same precondition as writing the content directly. Raised for Security/NFR to consider; no test added.
3. INFO. macOS is UNKNOWN - verify until the CI legs run: syncBuiltinESMExports in the child and the socket errno. Windows is not in the matrix.
