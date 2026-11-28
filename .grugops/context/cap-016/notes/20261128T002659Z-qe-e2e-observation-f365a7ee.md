---
id: 20261128T002659Z-qe-e2e-observation-f365a7ee
kind: observation
by: qe-e2e
at: 2026-11-28T00:26:59.951Z
verified_by: 
confidence: high
refs:
  - CAP-016
  - NFR-10
  - NFR-14
supersedes: 
seal: sha256:252bf7612ff5e423f6909a80cb2338f04087db15dbff3963b4b1adfeb35b90f8
---

QE/E2E gate run for CAP-016 (Workflow 05), from clean (rm -rf node_modules dist coverage) in the QE worktree on grugops/ticket-to-pr-CAP-016. AGENTS.md command slots read UNKNOWN - verify, so the commands are the package.json scripts the plan names.

At 0d5541a (the engineer's head, before the QE tests):
| Step | Command | Result |
|---|---|---|
| install | npm ci | exit 0 (warning: esbuild postinstall not covered by allowScripts) |
| lint | npm run lint | exit 0 |
| typecheck | npm run typecheck | exit 0 |
| unit | npm test | exit 0: 19 files, 469 passed, 0 skipped; lines 98.48%; csv.ts 98.97% (line 172 uncovered), rows.ts 100% |
| build | npm run build | exit 0 |
| licences | node scripts/check-licences.mjs | exit 0, "check-licences: ok" |
| skip count | vitest JSON reporter | numPendingTests 0, numTodoTests 0 |

At 2fbba88 (QE head, the three QE test files added):
| Step | Command | Result |
|---|---|---|
| lint | npm run lint | exit 0 |
| typecheck | npm run typecheck | exit 0 |
| unit | vitest run --coverage | exit 1: 540 tests, 538 passed, 2 failed, 0 skipped. The 2 failures are the red QE linear-time cases in test/core/positions/csv-linear-qe.test.ts, both a 5 s timeout (Gap 1). |
| prettier | npx prettier --check on all 8 changed files | all match |
| deps | diff of package.json and package-lock.json against 0224a22 | empty |
| eslint-disable in src | grep | 0 |
| test integrity (main checkout) | node tools/grugops/skip-integrity.js .grugops/test-skips.md --skip-count 0 | exit 0, "No findings."; N=0 measured from the vitest JSON (pending 0, todo 0) |
| host protection (main checkout) | node tools/grugops/host-protection.js | exit 1: branch main unprotected (no ruleset or classic protection; the git host does not enforce review before merge, so a human must confirm). prod environment UNKNOWN - verify by design (33.1 D-31). |

Probes run outside the suite (scratchpad scripts, not committed), against dist at 0d5541a:
- A differential fuzz of readCsv against an independent char-by-char reference tokeniser over CSV punctuation, BOM, NUL and astral characters: 300,000 cases, 0 mismatches, 0 throws.
- An invariant fuzz of validateRows: 200,000 random tables. 0 failures on partition, ordering, unaltered values, no "" values, the sign rule held in passing rows, no rows on a header fault, and at most one error per cell.
- Timing: validateRows on 1,000,000 rows in 235 ms; a 10,000,000-digit figure in 4-15 ms. readCsv on 2,000,000 records, 2,000,000 count mismatches, 2,000,000 quoted multi-line records, a 200,000-column header, a 10 MB unterminated quote, and a bad byte on line 2,000,001 all scale linearly (at most 580 ms). Only the long-line quoted case is quadratic (Gap 1).

Not run: e2e and UAT (not applicable: library with no CLI), trace-render and state-check (the Orchestrator's, after the fix). Self-fix attempts: 0 (QE does not fix product code).
