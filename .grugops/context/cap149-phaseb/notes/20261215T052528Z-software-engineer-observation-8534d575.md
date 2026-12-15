---
id: 20261215T052528Z-software-engineer-observation-8534d575
kind: observation
by: software-engineer
at: 2026-12-15T05:25:28.043Z
verified_by: 
confidence: high
refs:
  - CAP-149
  - 8dbf9339
  - grugops/ticket-to-pr-CAP-149
supersedes: 
seal: sha256:86654842b1a65b663ce137728e87e8403288b725c646aab02d80e18c26f6592f
---

CAP-149 Phase B, P8: PASS (criterion 8). Tree /tmp/capdesk-cap149 at 9b64e42a, one core, --maxWorkers=1.
- Changed run: appended the line `// p8 probe` to src/core/book/unknowns.ts (git status: ` M src/core/book/unknowns.ts` only), ran `npm run test:changed`. Exit 0. Ran 121 files, 1954 tests, all passed, 181 s. 121 is fewer than the 348 light files.
- Includes test/core/book/unknowns.test.ts: yes (the only light file importing the module directly per `git grep -l 'src/core/book/unknowns.js"' -- test/`; the other hit, test/cli/instruments-heap.test.ts, is heavy).
- Excludes test/cli/instruments-heap.test.ts: yes (--project light).
- Clean tree: `npm run test:changed` printed "No changed files found, exiting with code 0", ran 0 files, exit 0, so no extra --passWithNoTests flag is needed.
- Restore: `git checkout -- src/core/book/unknowns.ts` (by EXIT trap and explicitly); `git status --porcelain` empty afterwards, HEAD still 9b64e42a.
- Observation for the record: the changed run selects 121 files (transitive importers via --changed), not only the direct importer; that is within the criterion (fewer than all, includes the direct importer) and takes 181 s.
