---
id: 20261128T082814Z-qe-e2e-observation-95be76ce
kind: observation
by: qe-e2e
at: 2026-11-28T08:28:14.579Z
verified_by: 
confidence: high
refs:
  - CAP-016
  - NFR-10
  - NFR-14
supersedes: 
seal: sha256:adaa3b2ca1dc78474b6aa5f8d7a2ab43963f6ea054f32d4d0095296f79f19f92
---

QE/E2E gate run for CAP-016 re-review (Workflow 05), subtask cap-016-qe2, from clean (rm -rf node_modules dist coverage, then npm ci) in the QE worktree on grugops/ticket-to-pr-CAP-016. Node v26.12.1. AGENTS.md command slots read UNKNOWN - verify, so the commands are the package.json scripts the plan names. No gate stamp on this host: no verdict stands behind these results.

At 420725d (engineer head, before QE tests):
| Step | Command | Result |
|---|---|---|
| install | npm ci | exit 0, 0 vulnerabilities (warning: esbuild postinstall not covered by allowScripts) |
| lint | npm run lint | exit 0 |
| typecheck | npm run typecheck | exit 0 |
| unit | npm test (vitest run --coverage) | exit 0: 22 files, 551 passed, 0 failed, 0 skipped. Lines 98.51% (331/336), statements 98.39%, branches 96.08%, functions 100%. csv.ts lines 99.01% (line 172 uncovered: the firstBadLine `return 1` fallback, QE O1), rows.ts lines 100% |
| build | npm run build | exit 0 |
| licences | node scripts/check-licences.mjs | exit 0, "check-licences: ok (package-lock.json)" |
| skip count | vitest JSON reporter | numPendingTests 0, numTodoTests 0, success true |

The engineer's numbers (551 tests, lines 98.51%) match.

At 5946168 (QE head, QE re-review tests added):
| Step | Command | Result |
|---|---|---|
| install | npm ci (from clean) | exit 0 |
| lint | npm run lint | exit 0 |
| typecheck | npm run typecheck | exit 0 |
| unit | npm test | exit 0: 22 files, 577 passed, 0 failed, 0 skipped. Coverage unchanged (lines 98.51%, threshold 80) |
| build | npm run build | exit 0 |
| licences | node scripts/check-licences.mjs | exit 0 |
| skip count | vitest JSON reporter | pending 0, todo 0; grep of test/ for .skip, .todo, .fails, .only, xit, xdescribe, skipIf, runIf: 0 |
| test integrity (main checkout) | node tools/grugops/skip-integrity.js .grugops/test-skips.md --skip-count 0 | exit 0, "No findings." The registry grants no skips and none are taken |
| prettier | npx prettier --check src/core/positions test/core/positions test/helpers/csv-write.ts | all match |
| diff scope | git diff --name-only 0224a22 HEAD | exactly 8 files: the five planned plus csv-qe, rows-qe and csv-linear-qe tests. The QE commit adds no file |
| deps | diff of package.json and package-lock.json against 0224a22 | empty |
| eslint-disable in src | grep | 0 |
| host protection (main checkout) | node tools/grugops/host-protection.js | exit 1: branch main unprotected (no ruleset, no classic protection). The git host does not enforce review before merge, so a human must confirm. prod environment UNKNOWN - verify by design (33.1 D-31) |

Linear-time cases at 5946168: 800,000 quoted fields 302 ms; 1,600,000 doubled quotes 124 ms; 1,600,000 LFs between doubled quotes 115 ms (default 5 s timeout).

Not run: e2e and UAT (not applicable: library, no CLI), trace-render and state-check (the Orchestrator's), the deferred rebase onto the final CAP-005 head. Self-fix attempts: 0 (QE does not fix product code).
