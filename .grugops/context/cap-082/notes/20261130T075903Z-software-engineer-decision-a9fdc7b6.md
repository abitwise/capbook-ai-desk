---
id: 20261130T075903Z-software-engineer-decision-a9fdc7b6
kind: decision
by: software-engineer
at: 2026-11-30T07:59:03.756Z
verified_by: 
confidence: high
refs:
  - CAP-082
  - NFR-10
  - NFR-14
supersedes: 
seal: sha256:b6197e78ca33c2ad485160fcb6c1ca4fce2c8eb0adbf6a0cdb354cd3204ac1fc
---

Software Engineer (mid), subtask cap-082-dev, CAP-082 (S80-1). Branch grugops/ticket-to-pr-CAP-082 from aba623a. Head d6fe986 (3 commits: 5224759 red tests, be42efe fix, d6fe986 test-helper narrowing).

## What changed
- src/core/book/versions.ts: new `Unlisted {ok:false; errors: VersionProblems}`. `candidates()` returns `DirEntry[] | Unlisted`: only listDir `unreadable` refuses, with 1 FILE_MODIFIED, file = the folder, `the directory cannot be listed (<ERRNO>)` (errno from errnoOf, else UNKNOWN). `missing` and `not-dir` still give []. `nextNumber` returns `string | Unlisted`. `readCandidates` returns the listing error first, so readVersion and resolveRef refuse with no data and no REF_*. `checkRef` returns `{ok:false, error}` with that error (CheckRefResult widened to RefProblem | VersionProblem).
- src/core/positions/store.ts: narrows nextNumber before the file name; refuses before the self-parse and any write.
- src/core/positions/commands.ts diffRefs: the `reported` set moved above the check loop and applied to it, so two refs on one unlistable positions/ give 1 error.
- docs/commands.md: one sentence in `positions diff` (T4).
- test/core/book/cap082-unlisted.test.ts (new, 33 tests): readdirSync seam, EACCES (stands for 0300), EIO, ESTALE, malformed codes to UNKNOWN. No chmod, no skip.

## Red first
Test file committed alone (5224759) on the base: 30 failed, 3 passed (the 3 criterion 5 guards). Failure shapes: '0001' instead of the refusal (7 nextNumber, 3 more via store), FILE_MISSING instead of FILE_MODIFIED (readVersion, diff), checkRef ok / resolveRef REF_NOT_FOUND, store ok:true writing a second 0001. After the fix: 33/33.

## Criteria to tests (cap082-unlisted.test.ts)
- C1: describe "criterion 1" (V1+V2 head V2, and positions null with a hand-placed 0001; x EACCES, EIO, ESTALE; no new file, snapshot equal).
- C2: "criterion 2" (policy and positions x 3 codes, never "0001"; malformed codes eio, "", E-IO give UNKNOWN).
- C3: "criterion 3" (readVersion positions and policy x 3 codes, no data key; checkRef and resolveRef).
- C4: "criterion 4" (positions diff --json, no argument and `-- <id16> <id16>`, exit 2, exactly 1 error, snapshot equal).
- C5: "criterion 5" (no positions/: 0001 and FILE_MISSING with data.missing; symlinked positions/ still candidates [] (not-dir pinned); listable 0002).
- C6: `clean()` on every result: no marker, no "scandir '", no root path, messages ^[ -~]+$.

## Deviations from the plan
- test/helpers/positions-book.ts (storeLedgered) used `${nextNumber(...)}` in a template; lint (restrict-template-expressions, no-base-to-string) failed on it. The plan's reach list missed this helper. I narrowed it (throw if not a string): a helper, not a test expectation. No test expectation was edited; declared edits to existing tests: none.
- The real chmod 0300 test is not a test (seam instead, as ordered). A bounded manual probe as uid 1000 on the built dist (positions/ mode 0300 holding 0001 and 0002): nextNumber gave {"ok":false,"errors":[{"code":"FILE_MODIFIED","message":"the directory cannot be listed (EACCES)","file":"positions",...}]}, not "0001". Not a test.

## Gate (worktree, d6fe986)
npm ci ok; npm run lint exit 0 (after the helper fix; first run had the 2 helper errors above); typecheck 0; build 0; vitest --coverage: 167 files, 3336/3336 passed, 0 skipped, coverage All files 98.31 stmts / 94.93 branch / 100 funcs / 98.85 lines, exit 0; check-licences ok; skip-integrity --skip-count 0: No findings, exit 0. No load-sensitive timeout seen.

## For CAP-010 and review
- CAP-010's src/core/policy/commands.ts:180 (`policy/${nextNumber(root,"policy")}-...`) must narrow the new `string | Unlisted`; lint flags it (confirmed on the helper). CAP-010 must not merge before CAP-082.
- Security list item 7: locate-level failures (book root readdir, non-ENOENT lstat of <kind>) map to `unreadable` and give the same text naming the folder; I did not change that.

Not checked: macOS and the EOPNOTSUPP leg (S80-2); a real network file system EIO/ESTALE (seam only); CAP-010's own policy set case.
