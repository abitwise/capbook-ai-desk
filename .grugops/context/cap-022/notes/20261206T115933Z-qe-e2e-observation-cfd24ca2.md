---
id: 20261206T115933Z-qe-e2e-observation-cfd24ca2
kind: observation
by: qe-e2e
at: 2026-12-06T11:59:33.423Z
verified_by: 
confidence: high
refs:
  - CAP-022
  - 20261206T102533Z-orchestrator-decision-fde74343
  - 20261206T100756Z-orchestrator-decision-2d8e0e50
  - 20261206T112133Z-software-engineer-observation-e21f655a
supersedes: 
seal: sha256:37582a8e5a43048c876cd178295b66aa949dc2cabb106dd09627a357000e1c66
---

QE/E2E, subtask cap-022-qe. Existing-test edit audit, git diff 43bc461 641a23b, every pre-existing test file and helper (point 2 of the QE task).
Result: every edit to an existing line is inside the signed lists; no existing assertion is removed, relaxed or changed outside them; the only other removed lines are widened imports.
- test/determinism/helper.test.ts: :26 comment (E-3); :28-30 and :36-38 12->24 with titles; :51 6->12 (f620ae8d); :170 title, :172 count, :188 length 12->24 (E-2, fde74343). Nothing else.
- test/cli/contract.test.ts: :53 comment only (E-3).
- test/core/codes.test.ts: E-1 lines exactly (title gains "the WEIGHTS_UNAVAILABLE code", 68->69, CAP022 const and spread, warning list). Also additive: one comment line above the CAP022 const and one new it ("CAP-022 criterion 21: ... documented once for compute"), which Tech Lead plan T2 named. Criterion 21 says "nothing else in the file changes"; these are additions, not edits, but are outside the literal signed line list. For owner awareness, not blocking.
- test/core/policy/check.test.ts: :401 message only (2d8e0e50).
- test/cli/book.test.ts: one row ["compute", true, false] after "prices set" (E-4).
- test/helpers/determinism.ts: LOCALES gains sv_SE.UTF-8 and tr_TR.UTF-8; doc comment 12->24 (criterion 13 scope).
- vitest.config.ts: HEAVY_TEST_FILES gains test/cli/compute-heap.test.ts (addition, planned, no sign-off needed per plan).
- test/core/model/num.test.ts: 0 lines removed; import list gains isZeroDecimal, ROW_BOUND, SHARE_BOUND, toBasisPoints, toNumber; new describes appended after the last existing one.
- test/core/model/date.test.ts: 1 line removed, the import widened to add civilDays; one describe appended.
- test/core/prices/file.test.ts: 1 line removed, the node:fs import widened (chmodSync, rmSync, symlinkSync added; mkdirSync, writeFileSync kept); the prices/file.js import gains listPriceDates and readLatestPrices; new describes appended after the last existing one.
No edit falls outside the signed lists. Merge-order note stands: if CAP-017 merges first, E-1 and E-4 are re-declared at the new base and the owner confirms them.
