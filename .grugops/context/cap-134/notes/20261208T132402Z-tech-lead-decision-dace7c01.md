---
id: 20261208T132402Z-tech-lead-decision-dace7c01
kind: decision
by: tech-lead
at: 2026-12-08T13:24:02.016Z
verified_by: 
confidence: high
refs:
  - CAP-134
  - 03eb5b80
  - 46899b7c
supersedes: 
seal: sha256:e0ebbacd8f85c40bd41eed6ac425489b760202bba50cb75adf5de73e6fe25020
---

Tech Lead plan, CAP-134 (the gates job's `timeout-minutes` goes from 45 to 75, and its pin follows), task cap-134-tl, 2026-12-08. Checked read-only on local main c9c3dc82 with `git show main:<path>`. Between 9053e9df (the ticket's base) and c9c3dc82, `.github/` and `test/` are unchanged, and the same holds back to origin/main c9da2dc1. No suite was run. Inputs:
- the ticket;
- BA/PM note 20261208T132156Z-ba-pm-decision-03eb5b80;
- CAP-127 and its Tech Lead note 20261205T215953Z-tech-lead-decision-46899b7c, the pattern followed here;
- CAP-114 O-4, the same two lines going from 20/30 to 45/45.

The Architect's ruling (cap-134-arch, context `cap-134`) was not published when this was written: `note.js read cap-134` returned 0 notes. This plan does not wait for it. See "The value" below.

## The value: one parameter V
- V = 75 by default (ticket, "The value").
- Before T2, the engineer runs `node tools/grugops/note.js read cap-134` and takes V from the Architect's current decision note on ADR-0016 gf-arch78.
- If that note rules another whole number, use it everywhere V appears below. O-1, O-2, the kill value V+1 and criteria 1 to 3 all follow it. Record the note id in the engineer's note.
- If the note is still missing at commit time, build with 75 and say so in the engineer's note. The owner does not sign O-1 and O-2 until the ruling is recorded (ticket, Dependencies). If the ruling then differs, the branch changes the same two lines again before sign-off.
- If the Architect rules something other than one number in the same two places, stop and hand back to the Tech Lead. Examples: a per-leg limit, a step-level timeout, or a new assertion shape. That would be a new approach (F2), not a new value.

## Checked on main c9c3dc82
- `.github/workflows/ci.yml:23`: the gates job holds `    timeout-minutes: 45` (4 spaces). `ci.yml:67` holds the totals job's `    timeout-minutes: 5`, which stays.
- `test/ci/workflow.test.ts`:
  - The case "uses the matrix for runner and node, with a bounded timeout" spans lines 126-134. Line 132 is `toBeGreaterThan(0)` and line 133 is `toBeLessThanOrEqual(45)`.
  - At base, `grep -cE '^\s*(it|it\.each|describe)\('` gives 11, and `grep -c 'expect('` gives 22. The ticket states the same counts.
- Every test that reads ci.yml, found with `git grep -l -E 'ci\.yml|workflows' main -- test`, and what each reads:
  - `test/ci/workflow-hardening.test.ts:37`: the gates job's key set includes `timeout-minutes`. It checks the key, not the value. No change.
  - `test/build/test-totals-ci.test.ts:49-54`: the totals job, `> 0` and `<= 5`. No change.
  - `test/build/test-totals.test.ts:28` and `test/build/test-totals-qe.test.ts:31,145`: they read the matrix-leg lines only, through `matrixLegs` and a regex on the `- { node: "26.x", os: macos-latest }` line. No change.
  - `scripts/check-test-totals.mjs:123`: matrix lines only. No change.
  - `test/kit/role-files*.test.ts` match the word "workflows" only and never read ci.yml.
  - No snapshot, hash or line-count test covers ci.yml.
- So the only edit to an existing test is O-2. A grep of `timeout-minutes` across test, scripts, src, docs and AGENTS.md finds no other reader.
- CAP-123 and CAP-129 are not on local main; their candidates are on branches, and the tickets are In UAT. CAP-130 touches only package.json and the lockfile, so it shares no file with this ticket.

## Scores
- F1 = 0. Two files: `.github/workflows/ci.yml` and `test/ci/workflow.test.ts`.
- F2 = 0. The exact lines, old and new text, indentation, red-first order, kill values and counts are all named. V is one literal from a named source, not an open approach.
- F3 = 2. Tags:
  - config: a CI workflow, which is the owner's under ADR-0016;
  - test integrity: an owner-held assertion bound changes (O-2), and the `test_integrity` checkpoint is set to block.
- F4 = 0. Precedents: CAP-114 O-4 (the same two lines, 20/30 to 45/45) and CAP-127 (one ci.yml line, a pinned value, red-first, kill checks and owner O-1/O-2).
- F5 = 0. One existing unit case changes one bound. No test is added.
- F6 = 0. One key in one job. One case asserts its value. The totals job, the matrix and the steps are untouched.
- Sum 2. Rules fired: 4 (a sum of 0-3 with F3 != 0 gives mid) and 7 (F3 = 2 gives at least mid). Size XS agrees, so no split.
- **Level MID, adapter `grugops-software-engineer-mid`.**

## Dev tasks
Branch from local main c9c3dc82 or later, which is `<base>`. Record `node -v`, `npm -v` and the base SHA.
- **T1 (baseline).** `npm ci`, then `npx vitest run test/ci/workflow.test.ts test/build/test-totals-ci.test.ts test/ci/workflow-hardening.test.ts`. All cases pass. Record the counts. At base, record the 11 blocks and 22 `expect(` in workflow.test.ts with the ticket's greps.
- **T2 (O-1, criterion 1).** In `.github/workflows/ci.yml:23`, the `gates` job, change `    timeout-minutes: 45` to `    timeout-minutes: V`, keeping 4 spaces. Touch nothing else. Leave the totals job's line 67 at 5.
- **T3 (red first, criterion 2a).** With workflow.test.ts still at base, run `npx vitest run test/ci/workflow.test.ts`.
  - **Given** O-1 applied, **when** the file runs alone, **then** exactly 1 case fails: "uses the matrix for runner and node, with a bounded timeout", with `expected V to be less than or equal to 45`. Every other case passes. Record the output.
  - If any other case fails, stop and report.
- **T4 (O-2, criterion 2b).** In `test/ci/workflow.test.ts:133`, change `toBeLessThanOrEqual(45)` to `toBeLessThanOrEqual(V)`. The title, line 132 and every other line stay.
  - **Given** O-1 and O-2, **when** the file runs, **then** every case passes.
- **T5 (kill checks, criterion 3).** Use a scratch copy, so the branch is never touched.
  - Set up: `git worktree add --detach <scratch>/cap134-kill HEAD`, then `ln -s <repo>/node_modules <scratch>/cap134-kill/node_modules`. `<scratch>` is outside the repo.
  - Mutation (a): **given** the copy's gates `timeout-minutes` set to V+1 (76 for V = 75), **when** `npx vitest run test/ci/workflow.test.ts` runs in the copy, **then** the bounded-timeout case fails.
  - Mutation (b): **given** it set to 0, **when** the same runs, **then** that case fails on `toBeGreaterThan(0)`.
  - **And** `npx vitest run test/build/test-totals-ci.test.ts` passes on the unmutated head.
  - Record each output, then `git worktree remove --force <scratch>/cap134-kill`. `git status --porcelain` in the repo is empty.
  - Values below V pass by design: the pin is an upper bound, as in CAP-114. That is not a gap.
- **T6 (criteria 1 and 4, then one commit).** Commit both files in one commit, so no commit is red.
  - `git diff <base> -- .github/workflows/ci.yml` shows exactly `-    timeout-minutes: 45` and `+    timeout-minutes: V`, in the gates job.
  - A `yaml` parse of the head ci.yml gives `jobs.gates["timeout-minutes"] === V` and `jobs.totals["timeout-minutes"] === 5`.
  - `git diff --stat <base>` lists exactly the two files, at 1 insertion and 1 deletion each.
  - The counts are still 11 blocks and 22 `expect(`.
  - `git diff <base> -- src scripts test/build vitest.config.ts package.json package-lock.json` is empty.
- **T7 (criterion 5).**
  - Full reset: `rm -rf node_modules dist coverage`, then `npm ci`.
  - `npm run lint` (or `npx eslint . --ignore-pattern '.claude/'`), `npm run typecheck`, `npm run build`, `node scripts/check-licences.mjs` and `npm audit --audit-level=high` each exit 0.
  - Run the gate in the CAP-099 form from AGENTS.md: `timeout -s KILL 1500`, `<scratch>/vitest.json` outside the repo, no filter.
  - N = 0 with no guard line. `skip-integrity.js` exits 0. `npm test` alone exits 0.
  - The total equals the base total, which the engineer measures at `<base>` and records. Record the wall times too.
- **T8 (owner, before integration).** The Orchestrator puts the exact `git diff <base>` of both files, and the Architect's ruling note id, to Olger Oeselg. He signs O-1 and O-2 by name. Integration waits for that.
- **T9 (merge order).** CAP-134 is on local main before, or in the same push as, the commits for CAP-123 and CAP-129.
  - Rebase the CAP-123 and CAP-129 candidates onto a main that holds CAP-134 before any hosted branch or PR run of them. A branch's CI uses its own ci.yml, so an unrebased branch still meets 45.
  - CAP-130 can integrate in either order.
- **T10 (criterion 6, after the owner's push).** The Orchestrator records on the ticket:
  - the run id;
  - which of CAP-022, CAP-123 and CAP-129 it contains;
  - the macOS unit-step and job times, and the ubuntu unit-step time.
  
  Both gates jobs and `test totals` conclude success. If the macOS job runs over 60 min, the Orchestrator asks BA/PM for the wall-time follow-up. R-123-2 closes on the first green run that contains CAP-123.

## Scope, dropped, floor
- **Reach:** ci.yml:23 and workflow.test.ts:133. Nothing else changes; the "Checked" list above names every reader.
- **Dropped:**
  - changing the totals job's 5 or its pin;
  - a per-leg or per-step timeout;
  - an exact-equality pin (`toBe(V)`) in place of the bound;
  - a new test case;
  - any change to vitest.config.ts, the heavy-file list, maxWorkers, sharding, skips or test timeouts (Security/NFR 441193c1);
  - editing ADR-0016 (the Architect's).
- **Floor:**
  - red first, then green;
  - both kill mutations (V+1 and 0) fail the case;
  - no case is added, removed, skipped or filtered;
  - the counts stay 11 and 22;
  - the owner signs O-1 and O-2 on the exact diff before integration;
  - the gate runs unfiltered;
  - the token stays `contents: read`;
  - merge order before or with CAP-123.

## Owner items
O-1 (ci.yml:23, 45 to V) and O-2 (workflow.test.ts:133, `<= 45` to `<= V`). Olger Oeselg signs both by name on the exact diff, against the Architect's recorded ruling on V.
