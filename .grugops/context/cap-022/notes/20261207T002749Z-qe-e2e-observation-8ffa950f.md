---
id: 20261207T002749Z-qe-e2e-observation-8ffa950f
kind: observation
by: qe-e2e
at: 2026-12-07T00:27:49.145Z
verified_by: 
confidence: high
refs:
  - CAP-022
  - 20261206T235547Z-software-engineer-claim-d1826085
  - 20261206T235621Z-orchestrator-decision-b8318763
  - 20261206T115933Z-qe-e2e-observation-cfd24ca2
  - 20261206T222413Z-tech-lead-decision-e9f9a22b
supersedes: 
seal: sha256:032aff1c59ed65ae8c843a18c08c1059bb926526cbd0728ac4b9af275dde13ea
---

QE/E2E, subtask cap-022-qe3, 2026-12-07 (UTC). Existing-test edit check at candidate 5636c17e against local main e5ccf6e0 (the merged base; main moved past 66365c9e only in planning and state files: `git diff --stat 66365c9e e5ccf6e0 -- src test docs vitest.config.ts` is empty).

Pre-existing test files modified (git diff --name-status e5ccf6e0 5636c17e, status M): test/cli/book.test.ts, test/cli/contract.test.ts, test/core/codes.test.ts, test/core/model/date.test.ts, test/core/model/num.test.ts, test/core/policy/check.test.ts, test/core/prices/file.test.ts, test/determinism/helper.test.ts, test/helpers/determinism.ts, vitest.config.ts. The same 10 as at 641a23b and c0900a9 (cfd24ca2, 0d597c89). Every other test file in the diff is added (status A).

E-1, test/core/codes.test.ts: exactly the re-declared lines of e9f9a22b / d1826085 and nothing else. :134-135 the CAP022 comment and const (added); :169 title end "the 2 CAP-021 codes, the 9 CAP-017 codes and the WEIGHTS_UNAVAILABLE code"; :179 77 -> 78; :195 `...CAP022,` (added); :395 `"WEIGHTS_UNAVAILABLE",` (added). Plus CAP-022's own new `it` "CAP-022 criterion 21: ..." at :419 (an addition, already noted in cfd24ca2). Awaiting the owner's sign-off by name.
E-4, test/cli/book.test.ts: one added line :188 `["compute", true, false],` after `["positions import", true, [true, false]],`. Nothing else. Awaiting the owner's sign-off by name.
Signed and unchanged: E-3 contract.test.ts :53 comment only; check.test.ts :401 message only; helper.test.ts :26, :28-30, :36-38, :51, :170, :172, :188 (12 -> 24, 6 -> 12, titles); vitest.config.ts one HEAVY_TEST_FILES entry (addition).

The four files the engineer flagged (d1826085):
- test/core/model/date.test.ts: +17 -1. The one removed line is `import { isIsoDate } ...`, replaced by `import { civilDays, isIsoDate } ...` (widened import). One describe appended. Additive.
- test/core/model/num.test.ts: +101 -0. Purely additive (widened multi-line import, new describes appended).
- test/core/prices/file.test.ts: +194 -1. The one removed line is `import { mkdirSync, writeFileSync } from "node:fs";`, replaced by a multi-line import that keeps both and adds chmodSync, rmSync, symlinkSync; the prices/file.js import gains listPriceDates, readLatestPrices. New describes appended. Additive.
- test/helpers/determinism.ts: 2 lines changed: LOCALES gains sv_SE.UTF-8 and tr_TR.UTF-8 (criterion 13, the 24-run matrix) and the doc comment 12 -> 24. Planned and signed with E-2 (fde74343), audited in cfd24ca2.
For all four: `git diff c0900a97 5636c17e -- <file>` is empty, and `git diff e5ccf6e0 5636c17e -- <file>` is byte-identical to `git diff 43bc461 c0900a97 -- <file>` (md5 of the patches). They were last touched by CAP-022 commits 52f3c4f6, d44b3a86 and c2e664bd and are unchanged since my 641a23b audit. None is a stop.

Merge integrity (T3, 225cc9a5): the sorted added/removed lines of `git diff 43bc461 0d23098f` and `git diff 66365c9e 5636c17e` are identical for src/, docs/ and vitest.config.ts, so the merge kept every CAP-022 source and doc line and dropped none of CAP-017's. For test/ the only differences are the E-1 re-declarations (68 -> 69 becomes 77 -> 78, the title naming the 9 CAP-017 codes) and the new 60 s timeout line in the T2 file.
No assertion is removed or relaxed anywhere. The 60 s per-test timeout on prices-listing-once.test.ts is in a new file and is a kill bound, not an assertion.
