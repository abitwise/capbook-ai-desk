---
id: 20261128T082808Z-qe-e2e-observation-dc07fcf9
kind: observation
by: qe-e2e
at: 2026-11-28T08:28:08.952Z
verified_by: 
confidence: high
refs:
  - CAP-016
  - ADR-0026
  - NFR-10
  - NFR-14
  - src/core/positions/csv.ts
  - src/core/positions/rows.ts
  - test/core/positions/csv-qe.test.ts
  - test/core/positions/rows-qe.test.ts
  - test/core/positions/csv-linear-qe.test.ts
supersedes: 
seal: sha256:bf606f78b032bff3c327e43a565394b5dea51485615fadcf525a621db840e06a
---

QE/E2E re-review verdict for CAP-016 (Workflow 04 step 12, Workflow 05), subtask cap-016-qe2. Reviewed the fix commits 7c3d0a3 and 420725d on top of 2fbba88 (branch grugops/ticket-to-pr-CAP-016, engineer head 420725d). QE added one test commit, 5946168; it changes no product file. Head after review: 5946168. Not pushed, no PR.

VERDICT: PASS. Every gap from the first review is closed, the three QE-assertion edits are the only QE edits and none is weakened, and the full gate is green, run by QE from clean (gate note published alongside this one). No gate stamp on this host: no verdict stands behind this result.

Gaps from failed-attempt 20261128T002755Z-orchestrator-failed-attempt-e380a8f5 (QE verdict 20261128T002651Z-qe-e2e-observation-9a4d55f3), and the two gf-arch14 changes the re-plan 20261128T003139Z-tech-lead-decision-88e76ec6 carried:

Gap 1 (R1, linear LF count): CLOSED.
- Given one line of 800,000 quoted fields (3.2 MB), or 1,600,000 doubled quotes and a 1,600,000-character tail (4.8 MB), when readCsv runs, then it reads them in 302 ms and 124 ms (default 5 s timeout, test file unedited since 2fbba88). Before the fix they took 18 s and 40 s.
- countLf is now a plain loop over [from, to). Measured scaling (dist at 420725d): 1.6 / 3.2 / 6.4 MB of quoted fields on one line take 45 / 68 / 153 ms, which is linear.
- Mutants run on a scratch copy: the old indexOf scan fails both linear cases (timeout). Starting the loop at from + 1 fails 5 tests. Changing `<` to `<=` survives, but it is an equivalent mutant: the code unit at `to` is always the closing quote, never an LF.

Gap R2 (NUL, BOM-less UTF-16; ADR-0026 gf-arch14): CLOSED.
- Given `account,type\n` as UTF-16 LE or BE without a BOM, when readCsv runs, then the errors are exactly [CSV_ENCODING_UNSUPPORTED line 1], with hint "export the file as UTF-8" and no field.
- Given one 0x00 byte on line 3 of a valid UTF-8 file, then exactly [CSV_ENCODING_UNSUPPORTED line 3]. Given 0x00 on line 2 and 0xFF on line 4, then line 2. Given a `;` header and 0x00 on line 2, then only the encoding error.
- Also checked by QE, and now pinned in csv-qe.test.ts. Each gives exactly one error at the NUL's physical line: a NUL as the only byte; as the first byte; after a BOM; as the last byte with no final LF; after the final LF; just before or just after an LF; after a lone CR; in a CRLF file; inside a multi-line quoted field. Also overlong C0 80 (invalid UTF-8), UTF-16 LE/BE without a BOM using CRLF, a UTF-16 LE file that starts with an LF (line 2), and UTF-32 LE without a BOM.
- C0 (other than NUL), DEL, C1 U+0085, U+202E and U+2028 stay cell text, as ADR-0026 says.

Gap R3 (empty type cell; ADR-0026 gf-arch14): CLOSED.
- Given a cash header and the row `A,,EUR,1` on line 2, when validateRows runs, then the errors are exactly [VALUE_MISSING line 2 field type].
- Given a quoted empty type `""`, then VALUE_MISSING. Given a type of one space, one tab, `position ` with a trailing space, `Position` or `POSITION`, then VALUE_INVALID. No trimming.
- Given an empty type on a row whose position cells hold quantity -5 and amount 9, then only the type error: the row gets only its account, type and currency checks.
- Given an empty type with account B and currency eur, then [ROW_ACCOUNT_MISMATCH, VALUE_MISSING type, VALUE_INVALID currency] in header column order. A valid row next to it is returned in rows.
- Given an empty-type row and no quantity column, then no COLUMN_MISSING quantity. Given an empty-type row and a cash row with no amount column, then exactly [COLUMN_MISSING amount].

R4 (QE assertions that gf-arch14 reversed): CHECKED, exactly the three the plan allowed (from `git diff 2fbba88 420725d -- test/`; the only removed lines are these):
1. csv-qe "keeps NUL, a mid-file BOM and U+FFFE as text": the NUL byte was removed and the test renamed. It still checks the mid-file BOM and U+FFFE. NUL refusal is now pinned in csv.test.ts and in the new QE cases.
2. csv-qe differential property: a case holding U+0000 now expects CSV_ENCODING_UNSUPPORTED at (LF count before the first NUL) + 1. That assertion uses toMatchObject. QE confirmed that toMatchObject is strict on array length, so it requires exactly one error. The reference function is unchanged. Side effect: about 27% of the 1000 runs now take the NUL branch (728 of 1000 NUL-free at seed 42). So QE added a NUL-free differential property (1000 runs). It kills the from + 1 mutant, which the original property misses.
3. rows-qe empty type: VALUE_INVALID became VALUE_MISSING, and the test was renamed. Matches ADR-0026.
- csv-linear-qe.test.ts is unedited by the engineer. No engineer test was weakened or deleted: the csv.test.ts and rows.test.ts diffs only add lines.

Criteria 1-11: all still PASS (unchanged suites green). Plan tasks T1, T2, T3 and R1-R4: PASS.

Board: Security/NFR is triggered (plan bf4a435c), so the QE exit is In Review -> In Security/NFR. Per this subtask's instructions QE did not edit the board; the Orchestrator makes the move.
