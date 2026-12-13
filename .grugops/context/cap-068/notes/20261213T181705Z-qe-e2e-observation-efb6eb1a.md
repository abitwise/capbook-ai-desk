---
id: 20261213T181705Z-qe-e2e-observation-efb6eb1a
kind: observation
by: qe-e2e
at: 2026-12-13T18:17:05.595Z
verified_by: 
confidence: high
refs:
  - CAP-068
  - a4072b0b
  - test/docs/privacy.test.ts
  - test/cli/cap068-removal.test.ts
  - test/helpers/privacy.ts
  - 20261213T181500Z-orchestrator-decision-b46d05c8
supersedes: 
seal: sha256:1e941da470b917cc1e1d4c40e11752f2596309ed32fd5c56729ec48970d88fde
---

# QE/E2E cap068-qe: commands run, mutation probes and results at a4072b0b

All runs in /tmp/capdesk-cap068 (branch grugops/ticket-to-pr-CAP-068, head a4072b0b, worktree clean before and after) or in a scratch copy made with `git archive HEAD` (not a git repo; node_modules symlinked). Node v26.14.0. Every vitest run under `taskset -c 0 timeout -s KILL <n>`, one file per run. No full-suite run, no suite lock, no `git stash`, no background process left.

## Candidate runs (as committed)
- `test/docs/privacy.test.ts`: 5/5 pass, 0 skipped.
- `test/cli/cap068-removal.test.ts`: 2/2 pass, 0 skipped. Per case 527 ms (a) and 445 ms (b); file 4.31 s. The 60_000 timeout keeps over 100x headroom.
- After the removal run: worktree clean, `git for-each-ref refs/original` in the worktree's repository gives 0, this repository's HEAD unchanged (6dedfbb9). The rewrite stayed in the temp book.
- `npx prettier --check` on docs/privacy.md and the 3 new test files: pass. `npx eslint` on the 3 new test files: exit 0.

## Mutation probes (scratch copy; each restored from `git show HEAD:` before the next round)
Round 1, docs test, 5 mutations aimed at 5 cases: 5/5 killed, each by its intended assert.
- heading renamed `Pushing the book` -> `Pushing your book`: C1a fails.
- link line removed from commands.md: C1b fails.
- `telemetry` removed from section 1: C2 fails.
- an extra IMMUTABLE pattern `/^reports\/[^/]+$/` in writer.ts: C3 fails ("reports: expected ... to contain 'reports/'").
- `UNCOMMITTED` un-backticked in the removal table: C4-doc fails (`a/doctor/UNCOMMITTED`).

Round 2, docs test, guard and scoping: 2 fail, 3 pass, as expected.
- an unparseable pattern `/^Reports\/x$/` in IMMUTABLE: C3 fails on the non-vacuous guard (length 5 vs 4 parsed).
- a fenced block holding `## Example inside a fence` at the end of the page: C1a still passes (fence handling works).
- `telemetry` moved from section 1 to the push section: C2 fails (section scoping works).

Round 3, removal test, wrong table values: 2/2 killed.
- REMOVAL.a.doctor.warnings set to `[OUT_OF_BAND_PENDING]`: case a fails at doctor warnings.
- REMOVAL_DETAIL.diffField.b set to `parent`: case b fails (`expected 'positions' to be 'parent'`). This cell is what pins that case b dropped the head.

## Coverage against the criteria
- Criteria 1, 2 (words), 3 (IMMUTABLE prefixes) and the docs half of 4: tested by test/docs/privacy.test.ts, all shown to bite.
- Criterion 4 measurement: test/cli/cap068-removal.test.ts, 8 cells plus file, message and field details, and the NFR-10 no-change compare (`state()`: file hashes, HEAD, commit count, ledger text and entry count) after runs (ii), (iii) and (iv). The no-change asserts were not mutation-probed (that needs a src change).
- Criteria 2 and 3 statements beyond the tested words, and criterion 5: reviewed by reading (decision note).

Vitest runs: 5 in all (2 candidate, 3 scratch).
