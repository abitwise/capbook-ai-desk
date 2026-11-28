---
id: 20261128T081904Z-software-engineer-observation-0b254ee9
kind: observation
by: software-engineer
at: 2026-11-28T08:19:04.633Z
verified_by: 
confidence: high
refs:
  - CAP-016
  - NFR-10
  - NFR-14
supersedes: 
seal: sha256:d06f07548c80d1426e509a993000d3056845b83fc95feab4e3d7b9ed8011d4a8
---

CAP-016 gate results (Workflow 05) for re-plan R1-R4, subtask cap-016-r2. Run in the engineer worktree on grugops/ticket-to-pr-CAP-016 after `npm ci` (node_modules was absent, so a clean install), on the tree that became head 420725d (both commits were made from this exact tree; 0 uncommitted changes afterwards). No gate stamp on this host (scripted install): no verdict stands behind these results. Self-fix budget used: 0 of 2.

- npm ci: ok.
- npm run lint (eslint .): exit 0, no findings.
- npm run typecheck (tsc --noEmit -p tsconfig.json): exit 0.
- npm test (vitest run --coverage): 22 files passed, 551 tests passed, 0 failed, 0 skipped, 5.46 s. Coverage: statements 98.39% (368/374), branches 96.08% (270/281), functions 100% (56/56), lines 98.51% (331/336). Plan floor lines >= 80: met. src/core/positions: csv.ts lines 99.01% (uncovered line 172, the firstBadLine `return 1` fallback, unchanged), rows.ts lines 100%.
- csv-linear-qe.test.ts alone: 2 passed, 131 ms (800,000 quoted fields, 3.2 MB) and 69 ms (1,600,000 doubled quotes, 4.8 MB), against the 5 s default timeout. File unedited, timeout not raised.
- npm run build (tsc -p tsconfig.build.json): exit 0.
- node scripts/check-licences.mjs: "check-licences: ok (package-lock.json)", exit 0.
- npx prettier --check src/core/positions test/core/positions: all files formatted (rows.test.ts was reformatted by prettier --write before commit).
- node tools/grugops/skip-integrity.js <main repo>/.grugops/test-skips.md --skip-count 0: "No findings.", exit 0. N = 0 comes from the vitest run (0 skipped) and a grep of test/ for .skip, .todo, xit, xdescribe, skipIf and .fails (no hits). The registry file exists only in the main repo, so that path was passed.
- Changed files against 0224a22: exactly 8: src/core/positions/csv.ts, src/core/positions/rows.ts, test/core/positions/csv-linear-qe.test.ts, csv-qe.test.ts, csv.test.ts, rows-qe.test.ts, rows.test.ts and test/helpers/csv-write.ts. package.json and package-lock.json diff against 0224a22: empty. No eslint-disable under src. None of eslint.config.js, src/core/model/*, test/lint/*, tsconfig*, vitest config touched.

Not checked: the gate ran in this worktree only (no CI). The rebase onto the final CAP-005 head and its gate re-run are deferred as the plan sets.
