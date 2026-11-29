---
id: 20261129T200433Z-software-engineer-decision-889b6800
kind: decision
by: software-engineer
at: 2026-11-29T20:04:33.606Z
verified_by: 
confidence: high
refs:
  - CAP-074
  - ADR-0026
supersedes: 
seal: sha256:76145768271f730456a34b58e28efc1e38e2470afc5415065619c809dba2212f
---

Software Engineer cap-074-dev (mid): CAP-074 implemented and gated on branch grugops/ticket-to-pr-CAP-074. Never pushed, main untouched, board, tickets and queue not edited.

## Commits (base 46df4f9, local main batches 1-8)
- d0f6177 test(positions): CAP-074 failing tests (T1 + T2, one commit)
- 133f71d feat(positions): CAP-074 refuse a version over VERSION_FILE_MAX_BYTES (T3-T5). Head = 133f71d.
- Diff stat 46df4f9..HEAD: exactly 5 files (store.ts +14, codes.ts +2, docs/commands.md +7, codes.test.ts +38/-3, write-cap.test.ts new, 252 lines). No fixture committed.

## Criterion against test
- 1(a) and 5: write-cap.test.ts case A. Book with positions null, change for ZZMARK-B asserted at exactly 16777217 before the call. Shared refusal by toStrictEqual, keys code/hint/message, no `data`, snapshot (files, HEAD, commit count) unchanged, rev-parse HEAD unchanged, status --porcelain empty, `.capdesk/lock` absent, JSON.stringify(result) has no ZZMARK.
- 1(b) and 5: case B. A1 stored first (its id equals the serializeVersion id), then ZZMARK-B at exactly 16777217 on that head; same checks; readHeads still names A's id.
- 2 refused: case A (exactly 16777217). 2 accepted: case D. Child `node --max-old-space-size=1536` against dist, change of exactly 16777216 bytes, ok true, read true (readVersion from dist), parent statSync size 16777216, readHeads positions equals the id.
- 3: case C. Account `ZZMARK-` + U+D800 built in code, asserted over 16777216 (exactly 16777217), not.toThrow(), shared refusal, book unchanged.
- 4: codes.test.ts (count, WRITE_CAP list, new `it`) plus contract-qe.test.ts (unedited, green).
- 6: grep, see Gate.

## Red first (at 46df4f9 src; log c74-red.log in the scratchpad)
- A: result ok:true (stored positions/0001-e7f3560db0c0a03d.yaml), not the refusal. B: ok:true (0002-afac2f92b828dbbf.yaml). C: threw the CAP-015/CAP-072 TypeError "storeScopedVersion: the built version does not fit position version schema 1". D passed (non-regression, as planned). codes: count 49 vs 50 failed, and the new VERSION_TOO_LARGE `it` failed (CODES entry undefined). 5 failed, 10 passed in the two files.

## Declared codes.test.ts hunk (additive, nothing loosened)
- `const WRITE_CAP = ["VERSION_TOO_LARGE"];` with a comment (ADR-0006 "The write cap", ADR-0026 gf-arch39, CAP-074).
- First `it`: title extended ("... the 3 approval codes and the write-cap code"), `expect(WRITE_CAP).toHaveLength(1)`, toHaveLength(49) becomes toHaveLength(50), `...WRITE_CAP` added to the sorted expected list.
- New `it("has VERSION_TOO_LARGE as an exit-2 error, documented once with its ADR-0026 hint")`: CODES entry {kind: "error", exit: 2}; exactly one docs row {code, kind: "error", exit: "2"}; the doc contains the hint line; the row's Commands cell starts with "every command that writes a stored version" and the row contains "ADR-0026 (gf-arch39)".
- Warning and exit-1 lists unchanged.

## Measured (Node 26.12.1, Linux, 24 cores; this machine ran other work)
- Isolated run of the 3 files after the fix (verbose): A 16957 ms, B 18542 ms, C 16717 ms, D 16015 ms; whole run 69 s.
- Full-suite run under load (coverage, 2679 tests): A 36903 ms, B 27009 ms, C 26985 ms, D 16583 ms. All passed, inside the declared timeouts (120 s for A-C, 60 s for D, child killed at 50 s). No timeout was loosened and no case needed a re-run.
- D child maxRSS: 1242 MiB under --max-old-space-size=1536 (annotated in the test, never asserted). The TL measured about 1236 MiB.
- Red run: A 21993, B 21841, C 19995 ms (at red the store also parses, writes and commits).

## Gate (from the worktree root)
- npm ci exit 0; npm run lint exit 0 (also eslint with --ignore-pattern '.claude/' clean); npm run typecheck clean; npm run build exit 0.
- `npx vitest run --coverage`: 512 suites, 2679 tests, 2679 passed, 0 failed, 0 pending, 0 todo. Coverage report printed (statements 98.26%, branches 94.84%, functions 100%, lines 98.66%; threshold lines 80).
- node scripts/check-licences.mjs: ok. skip-integrity with --skip-count 0: No findings, exit 0 (pending + todo = 0, unchanged).
- prettier --check on the 5 changed files: clean.
- Criterion 6: no match in src outside read.ts (only read.ts:55 holds 16777216).

## Deviations
- The guard refused the planned criterion 6 command (the `git grep -nE` form with the `:!src/core/book/read.ts` pathspec) as "git in a form too complex to verify", in several rewrites. I did not work around the guard. I ran `grep -rnE` with the same pattern over src and filtered read.ts out with `grep -v`; it printed nothing. The two are equivalent here (src holds only tracked files), but a reviewer may want to re-run the exact planned command.
- The red commit's `changeOf` spread `importOrigin(account)` into the origin, which does not typecheck (union type). The typed literal origin is in the fix commit, and its message says so. Typecheck at red fails anyway on `CODES.VERSION_TOO_LARGE`.
- The full-suite log has one stderr line "fatal: not a git repository" at the top. It comes from an existing test and the run is green; I did not trace it. UNKNOWN - verify if it matters.
- The store.ts header comment is not extended (optional in the plan). The hint's "(16 MiB)" is the only other literal; the criterion 6 grep has no 16777216 hit in src outside read.ts.

## Merge note
CAP-010 also registers VERSION_TOO_LARGE (codes.ts, docs row, count). Whichever merges second drops the duplicate and sets the count to 56 (per the TL note). book.test.ts is unedited.

Not checked: one full-suite pass only; D's maxRSS is one sample. A CI box with less than about 1.3 GB per vitest worker for cases A-C (serialisation runs in the worker) is untested; the TL note says to move them into the child if so.
