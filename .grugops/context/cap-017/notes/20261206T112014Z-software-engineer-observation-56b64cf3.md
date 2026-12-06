---
id: 20261206T112014Z-software-engineer-observation-56b64cf3
kind: observation
by: software-engineer
at: 2026-12-06T11:20:14.851Z
verified_by: 
confidence: high
refs:
  - CAP-017
  - FR-02
  - NFR-01
  - NFR-10
  - NFR-14
  - ADR-0007
  - ADR-0014
  - ADR-0026
  - 20261206T101624Z-tech-lead-decision-f5ca42ca
  - 20261206T102533Z-orchestrator-decision-a2a665f7
  - 20261206T102829Z-orchestrator-decision-22221a7f
supersedes: 
seal: sha256:05a7413182188003e5e0fdef7161c3b06736def45d2eb81dd73b943f46ca9e9c
---

Artifact pointer, recorded as an observation because a scripted install has no gate stamp, so an artifact-ref is refused (Workflow 16 step 3, residual R-41-10).

Software Engineer (senior), subtask cap-017-dev, 2026-12-06. CAP-017 `positions import` is built. The candidate is on branch grugops/ticket-to-pr-CAP-017, in worktree /tmp/capdesk-cap017, cut from local main 43bc461. Not pushed, no PR, not merged.

## Candidate
- Candidate SHA: 182f3d4427390438c2d0d2224673db3ac164557f (HEAD of grugops/ticket-to-pr-CAP-017).
- 602f32f feat(CAP-017): the source, the docs and the new tests (T1 to T8).
- 182f3d4 test(CAP-017): the owner-signed existing-test edits O-1 to O-10, last (T9).

## Source and docs
- src/core/codes.ts: the 9 codes, one block at the end. The 6 CSV_*/COLUMN_* codes, HEAD_MOVED and ROW_UNMAPPED are exit 2. CASH_NEGATIVE is a warning and is last in CODES.
- src/core/book/writer.ts: WriteContext.headCheck, run in onLocked after readConfig and before the approval check.
- src/core/positions/store.ts: planScoped(root, change), extracted from storeScopedVersion's closure with the same calls in the same order. storeScopedVersion now calls it.
- src/core/positions/import.ts (new): resolveRows, expectHead, planImport and importPositions.
- src/cli/commands.ts: positionsImportCommand, registered last in DEFAULT_COMMANDS. The `positions diff` text renderer is now the named diffText (same body).
- docs/commands.md: the 9 code rows; `positions import` in the DECIMAL_INVALID, VALUE_INVALID, VALUE_MISSING, FLAG_NOT_APPLICABLE and FILE_MISSING/FILE_MODIFIED cells; the "Built and gated so far" line; a `### positions import` section.

## New tests (CAP-017 criteria)
- test/core/book/writer-head-check.test.ts (T2): 6 tests.
- test/core/positions/plan-scoped.test.ts (T3): 3 tests.
- test/core/positions/import.test.ts (T4): 28 tests. Resolution cases a-i, the B6 stage order with readMaster spied, AMBIGUOUS_ISIN, the 200 cut, the 64-code-point cut, hints, map kinds, the draft and expectHead.
- test/cli/positions-import.test.ts (T5): 59 tests. Criteria 1-15, 23, 24, 25, 26 and 30, plus the docs cells.
- test/cli/positions-import-rules.test.ts (T6): 26 tests. Criteria 31-35, the 0-byte file, the B5 warning order and the B7 field values.
- test/cli/positions-import-input.test.ts (T7): 14 tests, criteria 16-22.
- test/cli/positions-import-golden.test.ts (T8): 2 tests, with fixtures test/fixtures/positions/import-account-a.golden.json and .txt.
- test/helpers/import-book.ts: the shared helper.

## Signed existing-test edits, as made (owner note 20261206T102533Z-orchestrator-decision-a2a665f7)
- test/core/codes.test.ts:
  - O-1: the CAP017 const after the CAP021 const, with its 2-line comment. Prettier wraps the list one code per line.
  - O-2: the title ends `..., the 2 CAP-021 codes and the 9 CAP-017 codes`.
  - O-3: toHaveLength(68) becomes 77.
  - O-4: `...CAP017,` after `...CAP021,`.
  - O-5: "CASH_NEGATIVE" after "SLEEVES_UNCHECKED".
- test/cli/book.test.ts:
  - O-6: `["positions import", true, [true, false]]` after the prices set row.
  - O-7: "positions import" after "prices set".
  - O-8a: the FORM_FLAGS block before the argvFor doc comment.
  - O-8b: the doc comment gains "its form flags,".
  - O-8c: `...(FORM_FLAGS[spec.name] ?? []),` after the required flags.
- test/cli/out-of-band-write.test.ts:
  - O-9a: the FORM_FLAGS block before the describe.
  - O-9b: the spread after the required flags.
- test/cli/stderr-lines.test.ts:
  - O-10: the "positions import" C3 row, with the plan's exact values, before the closing `};`. Prettier wrapped it over 21 lines.
- No other existing test file changed. No assertion was removed or relaxed.

## Gate (AGENTS.md form, at 182f3d4, Node 26.12.1, Linux)
- npm run lint: exit 0.
- npm run typecheck: exit 0.
- Gate test run (CAP-099 form, coverage, skip guard and JSON reporter): exit 0. 8594/8594 tests passed, 311 files. N = numPendingTests + numTodoTests = 0, with no guard line. Coverage: statements 98.16%, branches 94.82%, functions 99.15%, lines 98.66%. src/core/positions/import.ts: 97.86% statements; the only uncovered lines are three impossible-state type guards.
- node tools/grugops/skip-integrity.js .grugops/test-skips.md --skip-count 0: "No findings.", exit 0.
- npm run build (after rm -rf dist coverage): exit 0.
- node scripts/check-licences.mjs: exit 0.
- npm test alone: exit 0, 8594 passed (311 files).
