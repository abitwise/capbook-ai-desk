---
id: 20261130T190837Z-software-engineer-decision-b1ad9326
kind: decision
by: software-engineer
at: 2026-11-30T19:08:37.423Z
verified_by: 
confidence: high
refs:
  - CAP-102
  - CAP-099
supersedes: 
seal: sha256:6516c04c4ba02a9f8b611be926b2bab627d84c4c4dc5ce3726029681c73bdead
---

CAP-102 Software Engineer (senior), subtask cap-102-dev. Branch grugops/ticket-to-pr-CAP-102 from local main 898d3c3, in an isolated worktree. Not pushed, no workflow run. Followed the Tech Lead plan (note 20261130T184027Z-tech-lead-decision-767627f6) T1 to T10, red first, one commit per step, with one recorded order change (below). Inputs read per Workflow 16: the CAP-102 ticket, the TL note, CAP-099 notes 6c6c6489 (TL), d48bf37b (engineer), 38a854e3 (QE), fe3a2acf (Security/NFR), and owner note f620ae8d item 11. Host Linux, Node 26.12.1, vitest 5.1.2, uid 1000.

## Heads
- Final head: 2657e1dde3e3fb97daafa38f5f36211cc6882ba6 (owner sign-off pending, E-1 to E-4).
- Head before the sign-off commit: a7c12aaf8b8da291d0b11a0cdb3d2eb259a8884e. It passes the full gate on its own (below). If the owner declines E-1 to E-4, drop 2657e1d whole; R-3a then falls back to criterion 8B (not built).

## Commits (red/green counts from the named file runs)
- dc76788 T1 red: test/helpers/planted-vitest.ts (the CAP-099 runPlanted pattern with args, env and read options) and test/build/skip-guard-name.test.ts. Red: 4 failed (criterion 1, 2 (a), 2 (b), 2 (c): child exit 0), 2 passed (criterion 3, control (k)).
- 9fdd698 T2: R-2 in test/helpers/skip-guard.ts. skip-guard-name 6/6. skip-guard.test.ts, skip-guard-qe.test.ts, no-skip.test.ts, orphan-tests.test.ts unedited and green, 108/108 with the new file (criterion 4). Mutation: forcing the filenamePattern test off turns control (k) red alone (1 failed, 5 passed); reverted.
- 5e00710 T3 red: test/build/no-empty-registration.test.ts with an empty form list. Red: 9 failed (the 6 planted forms, the two-line table call, the self-scan case, the extension case), 5 passed (the 4 negatives and the scan of test/).
- 72048f2 T4: the two forms. 14/14; the scan of test/ finds 0 hits; own text not reported.
- 12407ec T5 red: test/build/test-totals.test.ts. Red: the file fails to load, "Cannot find module '../../scripts/check-test-totals.mjs'" (1 file failed, 0 tests ran).
- 266ca48 T6: scripts/check-test-totals.mjs and the total write in skip-guard.ts. test-totals 12/12. Mutation: the write disabled turns criteria 5 and 7 red (2 failed, 10 passed); reverted.
- a7c12aa T10: R-4 title and comment in test/cli/doctor.test.ts. doctor.test.ts 41/41.
- 2657e1d T7 + T8 + T9, labelled OWNER SIGN-OFF PENDING: test/build/test-totals-ci.test.ts (criterion 8), .github/workflows/ci.yml, and E-1 to E-4. T7 red against the old ci.yml: 5 failed, 3 passed of 8 (matrix, step order and permissions passed); green 8/8 here.

## Order change (recorded)
The plan's order is T7 red, T8, T9, T10. I committed T10 before T7, and put T7, T8 and T9 into one final commit. Why: T8 (ci.yml) turns the existing E-1 to E-4 tests red, and T7 is red until T8, so any commit holding T7 alone or T8 without E-1 to E-4 would leave the head before the sign-off commit red. With this order a7c12aa passes the full gate, and dropping 2657e1d drops exactly the mechanism-A wiring (T7's test, the ci.yml change and the E-lines), which is what a declined sign-off removes anyway. Criterion 12 does not list criterion 8 among the red-first items; T7's red run is recorded above, uncommitted.

## Mechanisms as built
- R-2: in onTestRunStart, `namePattern` = vitest.getGlobalTestNamePattern() only when there is no tag filter, no spec testLines/testIds/testNames/testNamePattern/testTagsFilter, and vitest.filenamePattern is empty. In onTestRunEnd a filtered run skips a test only when mode is not "run" and its fullName does not match namePattern (String.prototype.match, as vitest). The `filtered` rule is unchanged; the spec check was hoisted into a const so both fields use it.
- R-3a: when GITHUB_ACTIONS === "true" the guard writes `{"total": N}\n` to test-total.json in vitest.config.root, N = every test of allTests() over all modules (skips and todos included), before the guard lines and exit code. scripts/check-test-totals.mjs: matrixLegs(ciText) reads the `- { node: "...", os: ... }` lines; checkTotals(dir, legs) reads <dir>/test-total-<node>-<os>/test-total.json; fails closed on no legs, a missing records dir, an unexpected record dir, a missing record, an unparseable file, a total that is not a non-negative integer; output lines `  node <n> / <os>: <total|missing|unreadable>`; all equal gives one stdout line `check-test-totals: all 5 legs report N tests`.
- Criterion 5's proof: child `vitest run --config <child> --coverage` with env {PATH, HOME, CI: "true", GITHUB_ACTIONS: "true"}: exit non-zero, the guard line, `  skipped: planted.test.ts > planted computed`, and test-total.json = {"total": 2}. One difference from npm test, named: the child config sets `coverage: { enabled: false }` (the shared helper), which `--coverage` turns back on, but the repo's coverage include and 80% threshold are not in the child (they would find no src/ in the temp root). A control shows no total is written without GITHUB_ACTIONS.
- R-3b: two regex literals run over the whole text (match index mapped to its line): `/\b(?:it|test|describe)(?:\s*\.\s*[\w$]+)*?\s*\.\s*each\s*\(\s*\[\s*\]\s*,?\s*\)/g` and `/\bdescribe\s*\(\s*(?:"[^"\n]*"|'[^'\n]*'|`[^`\n]*`)\s*(?:,\s*undefined\s*)?,?\s*\)/g`.
- One fix inside T1 before it was committed (amended, not a separate commit): the helper's planted header spells the vitest module name from a fragment, because test/build/orphan-tests.test.ts read the literal import line as a helper that registers tests outside the include.

## Action pins (resolved from the official release tags, `git ls-remote --tags` and `gh api repos/actions/<name>/commits/<tag>`; both are the latest release, published 2026-10-07; the tags are lightweight, no ^{} line)
- actions/upload-artifact v7.0.2 = cf430e030ddbb5b0abf93d22962f4752f3646cd9. Inputs at that tag (action.yml read): name, path, if-no-files-found, retention-days, overwrite (default false; set true so a single-leg re-run replaces its record), runs on node24.
- actions/download-artifact v8.0.2 = 9000827ccba6bdab643e8b6fd33ac0654aef8333. pattern `test-total-*`, path `totals`, merge-multiple left at its default false (one directory per artifact, the layout checkTotals reads).
- Unchanged: actions/checkout v7.0.1 3d3c42e5aac5ba805825da76410c181273ba90b1, actions/setup-node v7.1.0 949feb2413d6458794dcd2491c4babbbce0c15c1 (reused in totals, node-version "24.11.0" literal).
- Workflow permissions stay `contents: read`; no job permissions. Whether the artifact actions run under it is `UNKNOWN - verify` on the first CI run (Security/NFR).

## Existing test file edits (criterion 11), each declared
- test/cli/doctor.test.ts:711 (R-4, owner-signed f620ae8d item 11). Old `"criterion 23: names that are not UTF-8 are FILE_UNTRACKED with U+FFFD, ordered by raw bytes",` new `"criterion 23: names that are not UTF-8 are FILE_UNTRACKED with U+FFFD, one error per name",`. A title only; the body still asserts 2 names give 2 FILE_UNTRACKED errors and 1 name gives 1, which is all it could ever observe.
- test/cli/doctor.test.ts:747, comment only. Old `// The 66 FE one comes first: the same runs on a book holding only it.` new `// With only 66 FE left, doctor reports one error, equal to one of the two above; the two are identical, so the order is not observable here (read-walk.test.ts proves it).`
- E-1 test/ci/workflow.test.ts:45-46. Before: title `has exactly one job, gates, that the matrix fans out`, `expect(jobs.map(([id]) => id)).toEqual(["gates"]);`. After: title `has exactly two jobs: gates, that the matrix fans out, and totals`, `expect(jobs.map(([id]) => id)).toEqual(["gates", "totals"]);`. Still an exact list.
- E-2 test/ci/workflow.test.ts:107-110. Before `["actions/checkout", "actions/setup-node"]`; after `["actions/checkout", "actions/setup-node", "actions/upload-artifact"]`. The 40-hex check on the next lines covers the new action; checkout credentials check unchanged.
- E-3 test/ci/workflow-hardening.test.ts:77. Before `expect(steps.slice(2).every((s) => s["uses"] === undefined)).toBe(true);`; after `expect(steps.slice(2).filter((s) => s["uses"] !== undefined).map((s) => String(s["uses"]).split("@")[0])).toEqual(["actions/upload-artifact"]);` (prettier-wrapped over 6 lines). The claim (checkout and setup node first, before every run step) holds; the one later action is named exactly.
- E-4 test/ci/workflow-hardening.test.ts:104-114, the step-name list: `"upload test total"` inserted after `"unit"` (new line 116). Still an exact ordered list.
- E-1 to E-4 sit alone with T7 and T8 in 2657e1d and need the owner's sign-off by name before merge. No other existing assertion changed: `git diff 898d3c3 -- test` shows `-` lines only in those four places and the two doctor lines; test/build/skip-guard.test.ts, skip-guard-qe.test.ts, no-skip.test.ts and orphan-tests.test.ts are untouched. vitest.config.ts is untouched.

## Gate (uid 1000)
- Head before the sign-off commit, a7c12aa (detached checkout of the same worktree): npm ci 0; npm run lint 0; npm run typecheck 0; npm run build 0; node scripts/check-licences.mjs ok, 0; `timeout -s KILL 600 node --max-old-space-size=4096 node_modules/vitest/vitest.mjs run --coverage --coverage.reportOnFailure=true --reporter=default --reporter=./test/helpers/skip-guard.ts --reporter=json --outputFile=<scratch>/vitest.json` exit 0, 241 files, 6434 total, 6434 passed, 0 failed, numPendingTests 0, numTodoTests 0, lines 98.64%; N = 0; skip-integrity --skip-count 0 "No findings.", 0; npm test alone exit 0, 6434 passed, no guard line.
- Final head 2657e1d: npm ci 0; lint 0; typecheck 0; build 0; licences ok, 0; the same vitest command exit 0, 242 files, 6442 total, 6442 passed, 0 pending, 0 todo, lines 98.64%; N = 0; skip-integrity "No findings.", 0; npm test alone exit 0, 6442 passed (second run; see below).
- Load flake, recorded: at load average 20 to 30 (another agent's full suite running in parallel), the pre-existing test test/cli/doctor.test.ts:920 ("the install list shape ... INSTALL_DRIFT naming install.json only", default 5 s timeout, not touched by this ticket) timed out once in the first a7c12aa JSON run and once in the first final-head npm test. Alone it takes 1.4 s. Each was re-run after the other suite ended and passed; the numbers above are from the clean runs. Not changed here (an existing-test change); a finding for QE.
- No retry, repeats or run-until-green in any new test; no new skip, todo, only, runIf or skipIf; no registry row. No new file holds `--max-old-space-size`. vitest.config.ts and src/ untouched.

## Residuals for Security/NFR (criterion 10)
1. A non-literal list that is empty on every leg: `it.each(rows)` with `rows = []`, or a list filtered to empty everywhere. Neither the total nor the literal check sees it.
2. A platform swap that keeps the count: one test only on Linux and another only on macOS. A count cannot see it; a hash of the sorted full names could (dropped by the TL as beyond "same total").
3. A loop that registers nothing: `for (const x of []) it(...)`.
4. Aliases outside criterion 9's names: `test.for([])`, `it.for([])`, `suite("g")`, `suite.each([])`, a renamed import (`import { it as t }`), and a `describe` whose name is not a string literal (`describe(name)`).
5. A leg that fails before its upload step skips the totals job (needs: gates); that leg is red, so the run is red, but the totals job reports nothing for that run.
6. R-2 depends on vitest's internal `filenamePattern`; if an upgrade drops it, the rule applies to file plus -t as well (stricter); control (k) goes red and names it.
7. Developer runs with `.only` plus -t now count the other tests the pattern matches (CI refuses `.only` anyway).
8. `UNKNOWN - verify` until the first CI run after the owner pushes: equal totals on all 5 legs, and the artifact actions under `contents: read`.
