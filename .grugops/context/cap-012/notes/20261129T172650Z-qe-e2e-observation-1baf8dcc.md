---
id: 20261129T172650Z-qe-e2e-observation-1baf8dcc
kind: observation
by: qe-e2e
at: 2026-11-29T17:26:50.722Z
verified_by: 
confidence: high
refs:
  - CAP-012
supersedes: 
seal: sha256:43db2db2761b96cbc6ce7a1b263f491d1e975ce15a185655c32ca61b45f3c268
---

QE/E2E, subtask cap-012-qe2. Delta review of the CAP-012 rebase round on grugops/ticket-to-pr-CAP-012. The head under review was dd7c61f, rebased onto local main 58227f0. The new head is 105f7f0, which adds one QE commit containing only new test files. Checked against Security/NFR M1-M3 (20261129T150532Z-security-nfr-decision-431fd29b), the engineer's rebase note 20261129T171431Z-software-engineer-decision-00ebbb08, the Orchestrator re-check 20261129T171604Z-orchestrator-observation-81773761, and my pre-rebase PASS 20261129T145613Z-qe-e2e-observation-aab2e091. Nothing was pushed or merged. The board, tickets and queue were not edited. No src file or existing test file was touched.

VERDICT: PASS. No product defect. M1, M2 and M3 hold, and their tests catch the faults they target. The gaps below are LOW or INFO.

## M1: group 4 placement (PASS; a miss here would be HIGH)
Code: src/core/book/writer.ts onLockedBook runs the profile check, then the lock, then loadConfig, then group 4 (readInstruction), then step(). applyChanges and applyChangesOrUnchanged both pass the checked instruction to writeBuilt. storeScopedVersion (src/core/positions/store.ts:52) calls applyChangesOrUnchanged with the caller's ctx unchanged.
Mutations, each run in a scratch copy of the tree with src restored afterwards (diff -r against the worktree src was clean):
- A, the pre-M1 layout (group 4 moved out of onLockedBook and into applyChanges only): 4 of the 5 rows in writer-approval-unchanged.test.ts fail. These are "gated, no approval, unchanged" (NO_CHANGE returned), "blank instruction refused before the build", "storeScopedVersion no approval", and "storeScopedVersion with approval records the instruction" (the entry has no approval key). The row that passes is "with approval, unchanged: NO_CHANGE". It is a positive control and is correct under both layouts. The T5 rows for applyChanges and the CLI approval tests still pass under A, as expected.
- B, the check left in the writers but moved after build() (the build runs even when the approval is refused): 4 rows fail. Two are M1 rows ("unchanged, no approval" and "blank", both on build-not-called). Two are T5 rows ("no input: the build never runs" and "unusable instruction refuses before the build").
- C, applyChangesOrUnchanged returns NO_CHANGE before the check: 2 M1 rows fail (a NO_CHANGE result instead of APPROVAL_REQUIRED, and the build called).
- E, storeScopedVersion strips ctx.approval: both storeScopedVersion rows fail.
Writers that bypass onLockedBook: only init.ts:189 calls writeChangeSet directly. It is ungated and passes no approval, and step 1 refuses init with an approval (existing QE test). The CAP-064(a) writer-call grep gives only init.ts:176 and init.ts:189, plus store.ts:52 through applyChangesOrUnchanged.
QE additions (new file test/core/book/writer-approval-unchanged-qe.test.ts, 13 tests):
- applyChangesOrUnchanged: config error, BOOK_LOCKED and PROFILE_DENIED each win over group 4, and the build is not called. A build refusal after an accepted approval gives only the build's error. Ungated unchanged gives NO_CHANGE. An ungated write has no approval key. items() is called once, with the exact built change set.
- storeScopedVersion: a change equal to the head with no approval gives exactly APPROVAL_REQUIRED, not NO_CHANGE, and the book is byte-identical. With an approval it gives NO_CHANGE, no entry, and items() is not called. A missing head file with no approval gives APPROVAL_REQUIRED only, with no FILE_MISSING and no data. This proves the check runs before the build reads the head. With an approval it gives FILE_MISSING. A blank instruction gives field approval. Two approved stores each keep their own instruction.
Bite check: under A, 5 of the 13 fail. Under B, the missing-head row fails. Without it, B would slip past storeScopedVersion's own rows.

## M2: the --json fallback line (PASS)
src/cli/main.ts:666 is `  error: result could not be serialised: ${escapeValue(thrown)}\n`. textEscape works per character, so the output is byte-identical to main's `  error: ${escapeValue(message)}`. The CAP-065 files test/cli/stderr-lines.test.ts and stderr-lines-qe.test.ts are byte-unchanged against 58227f0 and pass. Criterion 18 (serialise-escape.test.ts) passes. Mutation with the label removed: 5 CAP-065 tests fail. Mutation with escapeValue removed: 4 fail, including criterion 18.

## M3: approval_mode inside CAP-066's cut and cap (PASS)
src/core/book/config.ts:118-127 sits inside the issue loop, before the sort and the CHECK_ERRORS_MAX cap. cutKey is untouched. The CAP-066 config-bounds files (core and cli, plus their -qe files) are byte-unchanged and pass. config.test.ts differs from 58227f0 only in the line-114 case.
QE additions (new file test/core/book/config-approval-bounds-qe.test.ts, 7 tests): 205 problems where approval_mode sorts first give approval_mode, then 199 unknown keys, then "has 205 faults". 205 problems where it sorts last push it past the cap. Exactly 200 problems give no count line. 201 problems give the count line. A cut 70-code-point key together with approval_mode gives both. A missing approval_mode among 204 keys stays CONFIG_INVALID "missing key". approval_mode and dispatch both wrong give one problem each. The probe value is never echoed.
Mutation (the approval_mode problem prepended after the cap, which bypasses it): 3 of the new tests fail. CAP-066's own tests and config.test.ts all still pass under it, so only the new file pins M3 (gap 1).

## Conflict resolutions (PASS)
- src/core/codes.ts: the CAP-015 block, then the 3 APPROVAL codes, all usage (exit 2). 49 keys.
- test/core/codes.test.ts: the CAP-015 union and its own case are intact. APPROVAL is added. The count goes 46 to 49 = 33+6+3+4+3. A new approval case is added. Nothing is removed or loosened.
- docs/commands.md Codes table: 49 rows, unique, in code-unit order. Every row has the same column widths (0,29,9,6,178,43 once `\|` is counted as one character). prettier --check is clean.

## gf-arch37 helper (PASS)
ARTIFACT = /^(strategy\.md|reports\/(strategy-digest|profile)\/[^/]+)$/. This matches ADR-0006 gf-arch37 on the bootstrap branch (reports/<kind>/<as-of>-<NNNN>.md, with only strategy at the root). ledger-replay-arch37.test.ts covers both reports/ paths, strategy.md, root profile.md and strategy-digest.md (not gated), and reports/strategy/ (not gated). ledger-replay.test.ts and ledger-replay-qe.test.ts were not edited in dd7c61f and pass. G1 (kind and duplicate checks, the adopt id form) stays open at its CAP-010/CAP-011 deadline, as Security rated it.

## Test integrity against 58227f0 (PASS)
`git diff --diff-filter=M 58227f0 HEAD -- test` gives exactly test/core/book/config.test.ts and test/core/codes.test.ts, the two declared edits. No file is deleted or renamed. vitest.config.ts, eslint.config.js, package.json, the lock file, the tsconfigs and .grugops are unchanged. There are 13 added test or helper files, the 2 new ones among them. None contains .skip, .only, .todo, it.fails, skipIf or runIf.

## CAP-072 interplay (INFO, not a criterion)
A scratch probe through run(), not committed: `--approval "ok \uD800 end"` (a lone surrogate in the in-process argv) exits 0. The ledger stores `"instruction":"ok \ud800 end"` as a JSON escape. parseLedger reads it back today, with isWellFormed() false, and a second gated apply on top also exits 0. readInstruction does not check that `--approval` text is well-formed UTF-16. Once CAP-072 makes parseLedger refuse a lone surrogate, such a book would fail every later ledger read. Reachability: on Linux, a real argv cannot carry one. Node decodes the bytes ED A0 80 to three U+FFFD (checked with node -e, isWellFormed true). The --approval-file path refuses those bytes through the fatal decoder (APPROVAL_REQUIRED, "not valid UTF-8"). So the only routes are an in-process run() caller, and possibly Windows UTF-16 argv, which is not a supported platform and is UNKNOWN - verify. Suggested for CAP-072's Tech Lead: refuse non-well-formed `--approval` text in readInstruction, the same way as the file path.

## Gate (this worktree, head 105f7f0, Node 26.12.1, Linux; load average 1.3 at the start)
- npm ci: exit 0.
- npx vitest run --coverage: exit 0. 99 files, 2205/2205 passed, 0 failed (the engineer's 2185 plus 20 QE tests). Coverage: statements 97.68, branches 93.89, functions 100, lines 98.39. There was a single run with no timeout, so no re-run was needed.
- JSON reporter: numPendingTests 0, numTodoTests 0. skip-integrity --skip-count 0 gives "No findings."
- Lint: npx eslint . --ignore-pattern '.claude/' exits 0. Typecheck exits 0. Build exits 0. check-licences exits 0. prettier --check on both new files is clean.

## Gaps
1. LOW, closed by this QE commit. Without the new config-approval-bounds-qe.test.ts, no test pinned M3. An approval_mode problem that bypassed the sort and the cap passed every CAP-012 and CAP-066 test.
2. LOW, closed by this QE commit. The 5 M1 rows did not show that storeScopedVersion refuses before its build reads the head. Mutation B, a refusal after the build, passed them. The new missing-head row catches it.
3. INFO. writeChangeSet is exported and skips onLockedBook and group 4. Its only caller is init (ungated, no approval), so there is no risk today. A future writer that calls it directly would skip the approval check, so CAP-064's (a) grep should keep watching for it.
4. INFO (CAP-072). A lone surrogate in `--approval` text reaches the ledger. See the section above. It is not reachable from a real Linux argv.
5. INFO, outside CAP-012. prettier --check flags test/cli/escape-qe.test.ts, which is unchanged against 58227f0 (a main issue).
6. INFO, UNKNOWN - verify. macOS and Node 24 are left to the CI matrix.

Test commit: 105f7f0 "test(approval): QE delta break tests for M1 order and M3 cap (CAP-012, cap-012-qe2)", which adds test/core/book/writer-approval-unchanged-qe.test.ts and test/core/book/config-approval-bounds-qe.test.ts. Move: In Review -> In Security/NFR (the delta re-check cap-012-sec2 is due). The board is left to the Orchestrator, as instructed.
