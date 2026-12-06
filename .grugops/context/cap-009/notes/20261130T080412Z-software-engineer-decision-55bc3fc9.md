---
id: 20261130T080412Z-software-engineer-decision-55bc3fc9
kind: decision
by: software-engineer
at: 2026-11-30T08:04:12.257Z
verified_by: 
confidence: high
refs:
  - CAP-009
supersedes: 
seal: sha256:a454e72f644999e0aff6b0019c2ff2abe9b54bc8ea281c9112ff2836f0c91268
---

Software Engineer (senior), subtask cap-009-dev4, 2026-11-30. The CAP-009 integration round (Tech Lead plan note b4663efc, "Branch base and merge point"; Orchestrator 7fdd0ffa). Branch grugops/ticket-to-pr-CAP-009, from 354b30f to df23edd. Not pushed; nothing on main.

## Commits
- d1e8789 merge: local main aba623a (batches 15-17: CAP-062, CAP-081, CAP-087) merged into the branch (a merge, not a rebase). Conflicts, each resolved as the union:
  - src/core/codes.ts: REF_AMBIGUOUS (main) then OUT_OF_BAND_PENDING and NOT_ADOPTABLE.
  - test/core/codes.test.ts: the CAP062 group (length 1) and the CAP009 group (length 2), both spread into the sorted list; the test title names both. This is D1: `toHaveLength(58)`. Verified: Object.keys(CODES) is 58 (33 + 6 + 3 + 4 + 3 + 5 + 1 + 1 + 2).
  - src/cli/commands.ts: both imports; DEFAULT_COMMANDS is [init, doctor, positions diff, ledger adopt].
  - test/cli/book.test.ts: the pinned registry list in the same order (positions diff, then ledger adopt).
  - Auto-merged without conflict: docs/commands.md (REF_AMBIGUOUS row and the positions diff section next to the two CAP-009 rows), src/cli/main.ts (CAP-062's positional counts next to the bookGate hook), read.ts, approval-qe, cap076-qe. Typecheck clean on the merge.
- aa31281 test: class B declared edit, test/cli/positions-diff-heap.test.ts.
- a6cbfce test: C2-T5b, test/cli/positions-diff.test.ts.
- df23edd docs: C4-T12, docs/commands.md; plus the stale header line of this ticket's own test/cli/out-of-band-read.test.ts (it said no read command is registered; positions diff now is).

## Discovery run on the merged-in tests (after the merge, before any edit)
- The 14 test files main added or changed against ba6a8ac (approval-qe, book, cap062-qe, cap087-book-check, cap087-qe, positionals-counts, positions-diff-golden, positions-diff-heap, positions-diff, cap076-qe, config-bounds, resolve-ref, codes, diff-command): 240 passed, 1 failed.
- The one flip, class B: positions-diff-heap H2 (text mode) `expect(h2.stderr).toBe("")` received 4 OUT_OF_BAND_PENDING lines: FILE_MODIFIED on .capdesk/config.yaml and .capdesk/state.yaml, FILE_UNTRACKED on the two hand-placed positions/ files. H1 (--json) carries warnings in stdout and does not assert them, so it stayed green.
- Fix (aa31281), the method the Orchestrator accepted in 7fdd0ffa item 2 (recordHandEdit): the fixture builder child records the 4 hand-placed files as one "test record" ledger entry through the dist ledger module (bareSha256, makeEntry, readLedger, appendEntry: exactly what test/helpers/book.ts recordHandEdit does). It runs inside the builder child, so the header claim "the test worker never holds a 16 MiB version" still holds. No assertion was changed. Green after.
- No class A or class C flip among the merged-in tests. No flip outside classes A to C.

## C2-T5b (a6cbfce)
- Four new tests, named "[scan]", in the criterion 6, 7 and 12 describes of test/cli/positions-diff.test.ts, through run() with --json. Existing tests untouched; the header now says CAP-009 carries the [scan] clauses.
  - criterion 6 second case: a byte-identical copy `positions/0009-<V1 id16>.yaml`; exit 0; warnings[] exactly [OUT_OF_BAND_PENDING FILE_UNTRACKED, file the copy].
  - criterion 7 bullet 1: one changed byte in V1; exit 2, errors [FILE_MODIFIED V1]; warnings[] exactly [OUT_OF_BAND_PENDING FILE_MODIFIED, file V1's path].
  - criterion 12 bullet 5: an untracked `prices/2026-11-27.yaml`; exit 0; data equal to the clean run's; warnings[] exactly [OUT_OF_BAND_PENDING FILE_UNTRACKED] (the clean run's warnings[] is []).
  - criterion 12 bullet 6: state.yaml hand-edited to V1's id; exit 0, data.from null; warnings[] exactly [OUT_OF_BAND_PENDING FILE_MODIFIED, file .capdesk/state.yaml].
  - Each asserts the exact message `<CODE>: <message>`, file and hint, and the NFR-10 snapshot unchanged.
- Mutation check (reverted, not committed): with the bookGate read hook's filter forced to false, exactly these 4 tests fail and the other 31 pass.

## C4-T12 (df23edd), docs/commands.md
- Book checks: the read-side scan as check 3 (before the config check, now 4); the writer order names the out-of-band scan after the lock and before the config check.
- New "Out-of-band edits" subsection: the blocking set, the write refusal shape (exit 2, errors[] every blocking finding uncapped in doctor order, the lock warnings then the one fixed OUT_OF_BAND_PENDING with its exact message and hint, data {}), and the read shape (one warning per blocking finding, `<CODE>: <message>`, file, line when present, hint; before the command's own warnings; kept on a config refusal).
- New `ledger adopt <path>...` section: gated, no --as-of, no own flags, min 1 path; the ADR-0026 order (usage, NOT_A_BOOK, PROFILE_DENIED, BOOK_LOCKED, CHAIN_BROKEN only with no warning, config, APPROVAL_REQUIRED, path check); the path check table with the NOTHING_TO_ADOPT row and the 12 NOT_ADOPTABLE rows, message and hint copied from src/core/book/adopt.ts; what is accepted; the success data {seq, adopted} and the text form.
- doctor: the rule f CHAIN_BROKEN message `the ledger is more than 67108864 bytes shorter than the ledger in git HEAD`, no line.
- New "Recovery" section: after a crash (doctor, revert, re-run; do not adopt), after CHAIN_BROKEN (restore the ledger from git, doctor, then revert or adopt), after OUT_OF_BAND_PENDING.
- The docs-reading tests (codes, contract-qe codes table, escape-source) pass.

## Gate (at df23edd, in the worktree)
- npm ci: ok (the esbuild postinstall is held by the install-scripts policy, as before; no effect). No lockfile change.
- npm run lint: clean. npm run typecheck: clean. npm run build: clean.
- npx vitest run --coverage --coverage.reportOnFailure=true: 177 files, 3431/3431 passed, 0 skipped, 0 todo. Coverage: statements 98.29%, branches 94.84%, functions 99.72%, lines 98.88%. Load average about 7 during the run (another gate was likely running); no load-sensitive test timed out, so no single-file re-run was needed.
- node scripts/check-licences.mjs: ok.
- node tools/grugops/skip-integrity.js .grugops/test-skips.md --skip-count 0: no findings, exit 0.
- prettier --check on every file changed this round: clean.

## Integrity edits this round (for QE and the human; test_integrity: warn)
- D1: codes.test.ts count 57 -> 58 with the CAP062 and CAP009 groups (the mandated registry union).
- Registry: book.test.ts DEFAULT_COMMANDS list as the union [init, doctor, positions diff, ledger adopt] (the dev2 cdec335 pattern, confirmed by 7fdd0ffa item 1).
- Class B: positions-diff-heap.test.ts fixture records its hand-placed files (no assertion changed).
- Nothing deleted, loosened or skipped. Skip count 0.

## Left for QE / review
- Everything in the plan is done: C1, C2 (T5 and T5b), C3, C4 (T11, T12), D1 at 58, the merge, the gate.
- The Orchestrator's 7fdd0ffa item 4 (three tests that now pass because step 2a refuses first) is still for QE.
- No background process is left running.
