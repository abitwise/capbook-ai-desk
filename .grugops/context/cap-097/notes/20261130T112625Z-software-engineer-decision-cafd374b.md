---
id: 20261130T112625Z-software-engineer-decision-cafd374b
kind: decision
by: software-engineer
at: 2026-11-30T11:26:25.223Z
verified_by: 
confidence: high
refs:
  - CAP-097
  - ADR-0011
supersedes: 
seal: sha256:cfd70cd1808bcccb9a4f5aeb38c59a448069f4896a5c5582af9e37f5ee6172b7
---

Software Engineer (senior), subtask cap-097-dev, 2026-11-30. CAP-097 implemented on branch `grugops/ticket-to-pr-CAP-097` from local main 9990a2e, following the Tech Lead plan (note 3d8d74f2) as amended by the Plan delta (gf-plan67, note e4fc78b5). Not pushed, not merged.

## Commits
1. 5cf9636 `test(book): CAP-097 red` - the new tests only (red first, T1).
2. 1645faa `fix(book): CAP-097 remedy hints ...` - src (adopt.ts, scan.ts, writer.ts), docs/commands.md and the 14 owner-signed-off line edits. **The branch at 1645faa is green** (full gate below). This is the head to ship if the owner declines the final commit.
3. ab23d00 `fix(book): CAP-097 R-notregular ...` (HEAD) - the separate final commit: `ADOPT_ROWS.notRegular.hint`, the docs not-regular hint cell, adopt.test.ts:102, ledger-adopt.test.ts:89, the adopt.test.ts:141 title, and the literal R-notregular checks (helper constant `R_NOTREGULAR`, a unit row check, the criterion 10 ASCII case, the docs hint-cell check).

## Files
- src: `src/core/book/adopt.ts` (exported `adoptClass` and `AdoptClass`, the one class-shape definition used by rules 3 and 4; rule 5 passes `FILE_UNTRACKED` on to rule 6; R-policy; R-notregular in the final commit), `src/core/book/scan.ts` (T1-T5; exported `untrackedHint` and `modifiedHint`, which choose by `adoptClass`; the 5 `FILE_MODIFIED` sites use `modifiedHint(file)`), `src/core/book/writer.ts` (T6).
- docs: `docs/commands.md` (step 2a T6; the FILE_MODIFIED line with T3 at the config and T4 elsewhere; T5; "five hints" with T2 at strategy.md and T1 elsewhere; R-policy; the not-regular, too-large and encoding paths cells name a new (untracked) strategy.md; the Accepted sentence; R-notregular cell in the final commit). Prettier-clean.
- New tests: `test/helpers/cap097.ts` (the ruled texts, the guarded test write, in-process runners), `test/core/book/cap097-adopt-untracked.test.ts` (unit, with the node:fs open recorder), `test/cli/cap097-hints.test.ts` (criteria 1-4, 6 second half), `test/cli/cap097-strategy-loop.test.ts` (criterion 5), `test/cli/cap097-docs.test.ts` (criterion 9).
- Mechanisms as the TL picked them: criterion 8 reads the source of scan.ts and writer.ts (double-quoted literals; the set containing `capdesk ledger adopt` equals {T2, T3, OWNER_EDIT hint, T6}); the docs guard collects scan.ts `*_HINT` literals from source plus `OUT_OF_BAND_PENDING.hint`.
- FIFO cases: each runs the built CLI in a child with `timeout: 10_000, killSignal: SIGKILL` (doctor via `runDoctor`, adopt via `spawnSync`), and an afterEach releases any FIFO reader. No test skips on any platform (mkfifo exists on Linux and macOS); no skip/todo/runIf used.

## Red evidence (T1, at 5cf9636 against src 9990a2e)
`npx vitest run` of the 4 new files: **71 failed, 21 passed**. Typecheck is red at 5cf9636 only (adoptClass, untrackedHint, modifiedHint not yet exported); lint of the helper and CLI files was clean.
- Red (fail before the src change): every T1/T2/T3/T4/T5/T6/R-policy hint assertion at the CLI (criteria 1-4, 6), the whole criterion 5 loop (a)-(f), the untracked too-large/encoding/accepted (1048576, BOM) cases (rule 5 refused them before), the mode-000 EACCES case, adoptClass/untrackedHint/modifiedHint tables, the ADOPT_ROWS keys + R-policy check, criterion 8 (old literal set), and all criterion 9 docs checks.
- Guards (pass at base, by design): the unit FIFO / symlink / absent untracked strategy.md giving the not-regular row (base reached it via rule 5, now via rule 6), FILE_MODIFIED at rule 5 with no read, the untracked config core-file row, the "pattern written once" check, T1/T4/T5 wording, criterion 10 ASCII, the CLI symlink and FIFO adopt refusals, (g) move-out, the text-mode marker check, the unchanged lock/guard/other hints and the config T3 cases.

Final commit red (pin edits and literal checks applied, adopt.ts:66 and the docs cell still old): 3 failed / 114 passed over adopt.test.ts, ledger-adopt.test.ts, cap097-adopt-untracked, cap097-docs, cap009-qe. Failing: `adopt.test.ts` "the remaining rows hold the ADR text" (the line 102 pin), the new R-notregular row check, the docs hint-cell check. Then green after adopt.ts:66 + docs: 126/126 over those files plus cap097-strategy-loop.
- **Finding:** `test/cli/ledger-adopt.test.ts:89` does NOT fail against the old hint. `ROW.notRegular[1]` is never read in that file; the only use is `ROW.notRegular[0]` at :549 (message prefix in the FIFO case). So that pin is a dead value: editing it is harmless and keeps the table true, but it proves nothing either way. The R-notregular hint is proven by adopt.test.ts:102, the new unit row check and the CLI FIFO/symlink cases (which compare the whole row via `ADOPT_ROWS.notRegular`).

## Gate at 1645faa (the commit before the final one)
`npm ci` 0; `npm run lint` 0; `npm run typecheck` 0; `npm run build` 0; `npx vitest run --coverage --coverage.reportOnFailure=true` exit 0: 222 files, 4883 tests passed, 0 skipped, 0 todo, lines 98.96%; `node scripts/check-licences.mjs` 0 (ok); `node tools/grugops/skip-integrity.js .grugops/test-skips.md --skip-count 0` 0 (No findings). **Green.**

## Gate at ab23d00 (HEAD)
`npm ci` 0; lint 0; typecheck 0; build 0; licences 0; skip-integrity 0 (No findings).
- vitest run 1: exit 1, 1 failed / 4884 passed: `test/core/model/yaml-duplicate-keys-property.test.ts` H3 `TestTimeoutError: Test timed out in 5000ms` (the known load timeout, fix in CAP-094; another session's vitest suite was running on the machine). Re-run alone: 1/1 passed, exit 0.
- vitest run 2 (full, same command): exit 0, 222 files, 4885 tests passed, 0 skipped, 0 todo, lines 98.96%.

## Existing-test lines edited (value only; no constant renamed; no assertion removed or loosened)
In 1645faa (the 14 owner-signed-off lines, owner-decisions 7c9aeb91 item 3); each still pins the exact hint the code gives at that path, now the ruled text:
1. test/core/book/adopt.test.ts:47 BEFORE `      "restore it from git; change the policy with capdesk policy set",` AFTER `      "restore it from git, or move it out of the book if it is new; change the policy with capdesk policy set",`
2. test/cli/ledger-adopt.test.ts:85 BEFORE `    "restore it from git; change the policy with capdesk policy set",` AFTER `    "restore it from git, or move it out of the book if it is new; change the policy with capdesk policy set",`
3. test/cli/out-of-band-write.test.ts:67 BEFORE `  hint: "run capdesk doctor; record an allowed edit with capdesk ledger adopt <path>, or restore the path from git; then run the command again",` AFTER `  hint: "run capdesk doctor and follow the hint of each listed path: record an allowed edit with capdesk ledger adopt <path>, restore a changed or deleted file from git, or move a new file out of the book; then run the command again",`
4. test/core/book/rule-f.test.ts:59 same BEFORE/AFTER as 3.
5. test/core/book/cap009-cap082.test.ts:59 same BEFORE/AFTER as 3.
6. test/core/book/cap009-cap082.test.ts:62 BEFORE `  "the core manages this location: record it with capdesk ledger adopt, or remove it";` AFTER `  "the core manages this location and ledger adopt cannot record a new file here: move it out of the book, then run the command again";`
7. test/core/book/cap009-cap082.test.ts:64 BEFORE `  "restore it from git, or record the removal with capdesk ledger adopt";` AFTER `  "restore it from git; ledger adopt cannot record a deletion";`
8. test/core/book/cap009-cap082.test.ts:66 BEFORE `  "restore it from git, or record it with capdesk ledger adopt";` AFTER `  "restore it from git; ledger adopt cannot record a change to this file";`
9. test/cli/doctor.test.ts:582 BEFORE `            hint: "restore it from git, or record it with capdesk ledger adopt",` AFTER `            hint: "restore it from git; ledger adopt cannot record a change to this file",`
10. test/cli/cap008-doctor-qe2.test.ts:49 same BEFORE/AFTER as 6.
11. test/cli/doctor-unsearchable.test.ts:41 same BEFORE/AFTER as 8.
12. test/cli/doctor-unsearchable.test.ts:43 same BEFORE/AFTER as 7.
13. test/cli/positions-diff.test.ts:93 BEFORE `  hint: "restore it from git, or record it with capdesk ledger adopt",` AFTER `  hint: "restore it from git; ledger adopt cannot record a change to this file",`
14. test/cli/positions-diff.test.ts:99 BEFORE `  hint: "the core manages this location: record it with capdesk ledger adopt, or remove it",` AFTER `  hint: "the core manages this location and ledger adopt cannot record a new file here: move it out of the book, then run the command again",`

In ab23d00 only (NOT yet signed off; the owner's sign-off by name is needed before merge):
15. test/core/book/adopt.test.ts:102 BEFORE `      hint: "restore it from git, then run the command again",` AFTER `      hint: "restore it from git, or move it out of the book if it is new, then run the command again",`
16. test/cli/ledger-adopt.test.ts:89 BEFORE `    "restore it from git, then run the command again",` AFTER `    "restore it from git, or move it out of the book if it is new, then run the command again",` (dead value, see the finding above)
17. test/core/book/adopt.test.ts:141 (title only; lines 142-161 byte-identical) BEFORE `  it("rule 5: strategy.md untracked or FILE_MODIFIED is not-regular; the config untracked is core-file", () => {` AFTER `  it("rule 5: strategy.md FILE_MODIFIED is not-regular, and FILE_UNTRACKED goes on to rule 6 (absent here, so not-regular); the config untracked is core-file", () => {`

Not edited: adopt.test.ts:100-101/103/112, ledger-adopt.test.ts:87-88/90, cap009-qe.test.ts:322/332, doctor.test.ts:790, cap008-doctor-qe.test.ts:290, out-of-band-read.test.ts:116 (all pass unedited). No other existing test line changed; no change was STOPped.

## Deviations from the plan
- Criterion 4's "errors[] equals the scan's blocking findings as doctor gives them" compares with the in-process `doctor --json` errors for that book (it gives only the one blocking finding), because `doctor()`'s public errors carry no `blocking` field. A literal T4 assertion is next to it.
- The criterion 2 config non-regular case uses a symlinked config in process (the FIFO config is already pinned unedited by doctor.test.ts:790).

Not checked: macOS run of the new FIFO tests (Linux only here; mkfifo and O_NONBLOCK|O_NOFOLLOW are the same paths ledger-adopt.test.ts already exercises on the CI matrix). Risk for a human: the owner sign-off on lines 15-17 gates the final commit.
