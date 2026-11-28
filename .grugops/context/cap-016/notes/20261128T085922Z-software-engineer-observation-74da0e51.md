---
id: 20261128T085922Z-software-engineer-observation-74da0e51
kind: observation
by: software-engineer
at: 2026-11-28T08:59:22.322Z
verified_by: 
confidence: high
refs:
  - CAP-016
supersedes: 
seal: sha256:a09edc200e53e1ad48463a28bcd2862a56fe5012fd1800487b715c3241d4ffba
---

CAP-016 rebase (subtask cap-016-rb): the deferred mechanical rebase onto the final CAP-005 head is done and green. Executed per re-plan 20261128T003139Z-tech-lead-decision-88e76ec6 and confirmation 20261128T081554Z-tech-lead-decision-c28e30f5. No code or test change was made. No push, merge or PR. Only grugops/ticket-to-pr-CAP-016 moved.

Command: git rebase --onto 16a2b42 0224a22 grugops/ticket-to-pr-CAP-016 (run in a worktree). No conflict. 5946168 -> new head 0a36907 (full 0a369075e2b360d3834a9620b6ddea4402fb18cc), parent chain 16a2b42 (CAP-005 final head, on CAP-001 8b99e6a).

Commit map (old -> new):
- 0f4b2e9 -> 5209d9b feat(positions): strict RFC 4180 CSV reader
- 0d5541a -> 69f0304 feat(positions): generic row validation with the sign rule
- 4a2a4c5 -> cce7af6 test(positions): QE encoding, separator, RFC 4180 and sign-rule edges
- 53ec025 -> 9670fe4 test(positions): QE linear-time cases for long quoted lines (red)
- 2fbba88 -> bef9eb3 test(positions): QE prettier pass on the encoding cases
- 7c3d0a3 -> 69d28ac fix(positions): linear LF count and NUL refusal (R1, R2, R4)
- 420725d -> d115065 fix(positions): empty type cell is VALUE_MISSING (R3, R4)
- 5946168 -> 0a36907 test(positions): QE re-review cases for NUL, UTF-16, LF count and empty type

Range-diff: git range-diff 0224a22..5946168 16a2b42..HEAD shows all 8 pairs as "=" (patch-identical). Nothing changed, nothing dropped, nothing added.

Mechanical check: git diff --name-only 0224a22 16a2b42 (what CAP-005 and CAP-001 changed) = eslint.config.js, src/core/model/canonical.ts, src/core/model/num.ts, tsconfig.build.json and 7 test files under test/build, test/core/model, test/lint. CAP-016 touches none of them. git diff --name-only 16a2b42 HEAD = exactly the 8 CAP-016 files (src/core/positions/csv.ts, rows.ts; test/core/positions/csv-linear-qe, csv-qe, csv, rows-qe, rows .test.ts; test/helpers/csv-write.ts). Diff of package.json, package-lock.json, tsconfig*.json, vitest.config.ts, eslint.config.js, src/core/model and test/lint against 16a2b42 is empty. Working tree clean.

Gate on new head 0a36907 (Workflow 05; AGENTS.md command slots read UNKNOWN - verify, so the commands are the package.json scripts), run from the worktree after npm ci:
- npm ci: exit 0, 0 vulnerabilities.
- npm run lint (eslint .): exit 0, no output.
- npm run typecheck (tsc --noEmit -p tsconfig.json): exit 0.
- npm test (vitest run --coverage): exit 0. 27 files, 649 tests passed, 0 failed. Coverage: statements 98.42%, branches 96.2%, functions 100%, lines 98.53% (threshold 80). csv.ts lines 99.01% (uncovered line 172, the known O1 fallback), rows.ts lines 100%.
- npm run build (tsc -p tsconfig.build.json): exit 0.
- node scripts/check-licences.mjs: exit 0, "ok (package-lock.json)".
- Skip count: npx vitest run --reporter=json gave numPendingTests 0, numTodoTests 0, numFailedTests 0, numTotalTests 649, so N = 0.
- node tools/grugops/skip-integrity.js .grugops/test-skips.md --skip-count 0: exit 0, "No findings." (registry is empty by owner instruction).
- npx prettier --check on src/core/positions, test/core/positions, test/helpers/csv-write.ts: all match.

CAP-005 and CAP-001 tests still run (per-file counts from the JSON reporter, all passing):
- CAP-005 (test/core/model, 204 tests): canonical 43, edges 28, escalation-qe 26, hash 5, num 75, order 2, replan-qe 20, yaml 5. Includes the files CAP-005's rebase changed (canonical, num, escalation-qe).
- CAP-001 (toolchain, lint, build, determinism, licences, cli; 259 tests): test/build config 2 and no-js-emit-qe 6; test/cli main 5; test/determinism helper 14; test/lint core-typescript-only-qe 19, core-typescript-only 5, determinism-breadth 92, determinism 12, global-and-extensions-qe 51, model-syntax-qe 15, scope 2; test/scripts check-licences-qe 2, shape-qe 10, check-licences 24.
- CAP-016 (test/core/positions, 186 tests): csv-linear-qe 3, csv-qe 58, csv 47, rows-qe 36, rows 42.
Total 204 + 259 + 186 = 649.

Terminal result for the rebased head: gate green. No gate stamp on this host: no verdict stands behind this result (scripted install, no scripts/context-io.js). QE (20261128T082808Z-qe-e2e-observation-dc07fcf9) and Security/NFR (20261128T083758Z-security-nfr-observation-5d9ff3fd) passed at 5946168. Because every patch is identical and the base only changed files CAP-016 does not touch, those reviews carry over to 0a36907; this note does not re-certify them. Anything citing 5946168 or its seven ancestors must be re-pointed to the map above.

Not checked: host-protection, trace-render and state-check (outside this rebase), UAT and e2e (not applicable). Whether the old SHAs are referenced from the board or ticket text was not edited here (planning branch left alone). Old commits 0f4b2e9..5946168 remain reachable only via reflog and the old CAP-005 head 0224a22 line.
