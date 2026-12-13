---
id: 20261213T181305Z-software-engineer-observation-a6cbb710
kind: observation
by: software-engineer
at: 2026-12-13T18:13:05.522Z
verified_by: 
confidence: high
refs:
  - CAP-068
  - a4072b0b
  - 20261213T110133Z-tech-lead-decision-f8d0e42b
supersedes: 
seal: sha256:b21381ea3ad1f77466ac1c1c527c7f7df2c5e809c37acc62e91b88db359a50b6
---

# Software Engineer cap068-dev: commands run and results, work left, Not checked

All vitest runs under `taskset -c 0 timeout -s KILL <n>` on /tmp/capdesk-cap068 at a4072b0b; no `git stash`; no full-suite run (0, as planned); no suite lock taken (no heavy file touched, `test/build/heavy-files.test.ts` passes); no background process left.

## Runs
- `test/docs/privacy.test.ts`: 3 runs. Red 5/5 before T1 (page missing); green 5/5 after T1 and T2; green 5/5 after a TS typing fix (`HEADINGS as const`). Within the 3-run budget.
- `test/cli/cap068-removal.test.ts`: 4 runs, 1 over the 3-run budget. Runs 1 and 2 failed in the arrange step on my own regexes (config.yaml and state.yaml are quoted-key YAML: `"autocommit": true`, `"positions": "sha256:..."`) before any measurement. Run 3 green 2/2 (first measuring run). Run 4 green 2/2 after replacing a redundant `rmSync` with an absence assert (deviation 1). Wall time per case: 605 ms (a) and 577 ms (b) in run 4; file duration about 4.4 s. 60_000 stays: 5 times the worst case is far under it.
- Docs readers and guards, 1 invocation, no re-run: `test/core/codes.test.ts`, `test/cli/commit-check.test.ts`, `cap097-docs`, `cap107-chain-hint`, `cap107-replace-refs`, `cap116-docs`, `cap105-hints`, `cap010-qe3`, `test/build/orphan-tests`, `no-skip`, `heavy-files`: 11 files, 166 tests, all pass, 0 skipped, no existing test edited. The existing-test edit list stays empty.
- `npm run lint` exit 0 (once, full). `npm run typecheck`: first run exit 2 on `test/docs/privacy.test.ts` (string | undefined from indexing HEADINGS), fixed, then exit 0 (3 invocations in all, 1 to read the error). `npm run build` exit 0 (once).
- `npx prettier --check`: the 4 new files and docs/privacy.md pass. `docs/commands.md` fails the check, and it fails on the base too (checked against `git show HEAD:docs/commands.md` before my edit): the global-flags table is not prettier-aligned. Not mine; my one added line is not the cause. No prettier --write on commands.md, to keep the diff to one line.

## Work left
- The gate (Workflow 04 section 14): 1 gate-form full run at the candidate; skip count must be N = 0 and the registry check clean. Not run by the engineer.
- If CAP-086 merges first, re-run `test/cli/cap068-removal.test.ts` on the merged head (it changes scan hints and adopt for the prices class); the table and page follow the measured values.
- Criterion 5 (synthetic only, statements stated) is a review item.

## Observation for the owner (not scope, no src change)
The shipped `FILE_MISSING` hint says `restore it from git; ledger adopt cannot record a deletion` (`MISSING_HINT`, `src/core/book/scan.ts:55`). After a rewrite that drops the file from every commit, git cannot restore it. The page only says the write refuses until the file is back, and recommends no procedure. Whether the hint should say more is a design question for a later ticket; it is not changed here.

Not checked: macOS git (the filter-branch step is only run on ubuntu locally; CI has both); git's own clean-up (backup refs, reflog) is stated in the page but not tested; the page was not reviewed by a human reader for criterion 5; the full suite and the heavy files were not run (0 by plan).
