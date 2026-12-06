---
id: 20261205T222915Z-software-engineer-observation-bf9cc914
kind: observation
by: software-engineer
at: 2026-12-05T22:29:15.184Z
verified_by: 
confidence: high
refs:
  - CAP-127
  - 20261205T215953Z-tech-lead-decision-46899b7c
  - ADR-0016
  - CAP-109
supersedes: 
seal: sha256:7f2f3e40b4d6d256f55b0d5b68555cf23f641af8ff58c72f154b7a65e2ce2424
---

Software Engineer (mid) observation for CAP-127, 2026-12-05. Candidate branch `grugops/ticket-to-pr-CAP-127`, worktree `/tmp/capdesk-cap127`, candidate SHA `4b50a68ae3ed50d34f7c8797d5751eceeb6cf12a` (one commit on local main 43bc461 `43bc4611d232941ede1f7bc7aabaf844192f98f7`). Not merged, not pushed. Plan: Tech Lead note 20261205T215953Z-tech-lead-decision-46899b7c, tasks T1-T7 followed in order. T8 (owner sign-off O-1/O-2) and T9 (hosted run) are not done and are not mine. Node v26.12.1, npm 11.20.0, Linux. Evidence: `/tmp/cap127-evidence/`.

## Diff (git diff 43bc461 HEAD, `t6-diff.patch`, `t6-diffstat.txt`)
Two files, 6 insertions, 2 deletions.
- `.github/workflows/ci.yml` (O-1): +1 line, 0 removed. `          check-latest: true` (10 spaces) directly after the totals job's `node-version: "26.x"` (line 76).
- `test/build/test-totals-ci.test.ts` (O-2), S6 only: title becomes "the totals job's setup-node step takes exactly node-version 26.x and check-latest true (S6)"; the assertion becomes `expect(setup?.["with"]).toEqual({ "node-version": "26.x", "check-latest": true })`, formatted over four lines the way prettier formats it (hence 5 added, 2 removed lines in the test file; the removed lines are the old title and the old expect). Still one `it`, one `expect`.

## Criterion 1 (T6)
Added lines in ci.yml 1, removed 0. `yaml` parse of head ci.yml (`t6-yaml.txt`): totals setup-node `with` = `{"node-version":"26.x","check-latest":true}`; gates setup-node `with` = `{"node-version":"${{ matrix.node }}","check-latest":true}`.

## Criterion 2, red then green (T1, T3, T4)
- T1 baseline, file alone, base form: 12 tests passed (12) (`t1-baseline.log`). 13 describe/it blocks, 12 of them tests.
- T3 red, workflow edited, S6 still at base: `Tests 1 failed | 11 passed (12)`; the one failure is S6; the toEqual diff shows `+ "check-latest": true` (`t3-red.log`).
- T4 green, S6 updated: `Tests 12 passed (12)` (`t4-green.log`).

## Criterion 3, kill checks (T5, `/tmp/cap127-kill`, detached worktree of main plus the two head files, node_modules symlinked; removed afterwards, `git worktree list` shows no trace, repo `git status --porcelain` empty)
- Control (head files): 12 passed (`t5-kill-0-control.log`).
- (a) totals `check-latest: true` line removed (gates line kept): `1 failed | 11 passed`, S6 fails (`t5-kill-a-removed.log`).
- (b) totals line set to `check-latest: false`: `1 failed | 11 passed`, S6 fails (`t5-kill-b-false.log`).

## Criterion 4
`git diff --stat 43bc461 HEAD` lists exactly the two files. Blocks (`^\s*(describe|it)(\.each)?\(`): 13 at base, 13 at head. `expect(` count: 30 at base, 30 at head. `git diff 43bc461 HEAD -- scripts package.json package-lock.json test/ci test/build/test-totals.test.ts test/build/test-totals-qe.test.ts vitest.config.ts src` is empty (0 bytes). Working tree clean after the gates.

## Criterion 5, gates (head tree after `rm -rf node_modules dist coverage` and `npm ci`, exit 0)
- `npm run lint` exit 0, 11 s. `npm run typecheck` exit 0, 3 s. `npm run build` exit 0, 1 s. `node scripts/check-licences.mjs` exit 0, "check-licences: ok (package-lock.json)". `npm audit --audit-level=high` exit 0 (it reports 1 LOW minimatch advisory GHSA-3924-r96c-gp9w, which is CAP-126's scope).
- CAP-099 gate, `timeout -s KILL 1500 node --max-old-space-size=4096 node_modules/vitest/vitest.mjs run --coverage --coverage.reportOnFailure=true --reporter=default --reporter=./test/helpers/skip-guard.ts --reporter=json --outputFile=/tmp/cap127-scratch/vitest.json`, no filter: exit 0, 804 s wall. 304 files, 8,454 tests passed of 8,454, 0 failed. From the JSON: pending 0, todo 0, so N = 0; the skip-guard line does not appear in the log. Copy of the JSON: `t7-vitest.json`; counts `t7-counts.txt`.
- `node tools/grugops/skip-integrity.js .grugops/test-skips.md --skip-count 0`: exit 0, "No findings."
- `npm test` alone: exit 0, 793 s wall, 304 files, 8,454 passed of 8,454 (`t7-npm-test.log`).
- Total 8,454 equals the base total stated in the ticket (8,454 at 43bc461). I did not re-run the base; the equality is against the ticket's figure.

## Notes
- Prettier: `npx prettier --check test/build/test-totals-ci.test.ts` already fails on main (an unrelated array at lines 103-106). I did not reformat it (out of scope, would widen the diff); my S6 hunk is in prettier's shape. `npm run lint` does not run prettier and passes.
- The kill-check worktree was made from main plus the two head files because the commit is made after T5 in the plan's order; the content is byte-identical to the head files.

Not checked: criterion 6 (hosted run; the `node:` equality between the totals job and both gates jobs) and the owner's O-1/O-2 sign-off are UNKNOWN - verify, both after integration. The Linux run is on Node 26.12.1 only; macOS leg not run locally.
