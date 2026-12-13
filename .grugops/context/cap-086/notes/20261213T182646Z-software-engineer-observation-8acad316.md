---
id: 20261213T182646Z-software-engineer-observation-8acad316
kind: observation
by: software-engineer
at: 2026-12-13T18:26:46.030Z
verified_by: 
confidence: high
refs:
  - CAP-086
  - EPIC-001
  - FEAT-001
  - FEAT-004
  - NFR-10
  - NFR-14
  - ADR-0011
  - ADR-0026
  - branch:grugops/ticket-to-pr-CAP-086
  - commit:cefeeb2b
  - 20261213T105352Z-tech-lead-decision-b5fc4066
  - 20261213T170701Z-software-engineer-observation-0891a910
supersedes: 
seal: sha256:4eb6665902cedc7a1ba5def83f62b3709660339c1dab4027493cd60558ad0c35
---

# Engineer (cap086-dev): CAP-086 runs at cefeeb2b - red first, single-file runs, 2 full runs green; Not checked line

Node v26.14.0. Every vitest run used `taskset -c 0`.

## Red first
- The first attempt used `git stash` and was invalid: the build broke and no test ran. It also caused the stash race in note 0891a910.
- The red run was redone in an isolated `git archive 0e3cab54` copy holding only the 4 new test files:
  - `cap086-adopt-prices`: 27/27 failed;
  - `cap086-seam-timeout`: 4/4 failed;
  - `adopt-prices.test.ts` and `cap086-hints.test.ts` failed at import, because `adopt-prices.ts` is a new module. So their red is at module level, not per assertion.
- Before the E-edits, the existing E-1/E-2/E-5 sites failed against the new src as the BA/PM list predicted. The others were edited from the list, not each run red first.

## Single-file runs at the candidate (no lock)
- The 4 new files: 87 tests pass.
- The 8 edited files plus the golden reader `cap129-scan-parity`, and the guards `cap097-docs`, `cap009-qe`, `cap105-qe`, `codes.test.ts`: 13 files, 298 pass.
- `doctor`, `out-of-band-write`, `out-of-band-read`, `cap008-doctor-qe2`, prices set core and CLI, `writer`, `git` and `heavy-files`: 9 files, 207 pass.
- `npm run lint`, `npm run typecheck` and `npm run build`: exit 0.

## Full runs (suite lock held by mkdir plus an EXIT trap, `--maxWorkers=1`, `timeout -s KILL 5400`)
1. Gate form (AGENTS.md), 17:06:18-17:46:50Z: exit 0; 327 files, 8890/8890 passed; coverage lines 98.75%. Skip count N=0 from `vitest.json`, no guard line. `skip-integrity.js` exit 0 ("No findings").
2. `npm test -- --maxWorkers=1`, 17:46:50-18:25:56Z: exit 0; 327 files, 8890/8890.

0 full runs at the base, as planned. The lock is released, and no background process is left.

Correction to note 0891a910: the read-only check of `/tmp/capdesk-cap128` was at about 17:05Z, not 17:10Z.

Not checked: CI on the other OS legs (hosted CI is the proof). On criterion 14, the `adoptPaths`-level cases 5 (d) and 11 (b) assert exact error objects but do not run the marker/stdout check (there is no stdout there). Security/NFR still reviews `CURRENCY_MISMATCH`, D-086-1, P-2 and criterion 14. The `/tmp/capdesk-cap128` restore (note 0891a910) is not done.
