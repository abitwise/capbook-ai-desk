---
id: 20261213T235033Z-tech-lead-decision-cf5ec7f3
kind: decision
by: tech-lead
at: 2026-12-13T23:50:33.766Z
verified_by: 
confidence: high
refs:
  - CAP-144
  - cap144-tl
  - CAP-143
  - CAP-140
  - CAP-112
  - CAP-024
  - ADR-0001
  - gf-arch72
  - NFR-13
  - EPIC-001
  - R-144-1
  - R-144-3
  - R-144-4
  - 20261213T234550Z-orchestrator-decision-6def0f44
  - 20261213T233250Z-ba-pm-decision-b0c462a8
  - 20261213T233630Z-orchestrator-decision-dd43863e
  - 20261213T231115Z-tech-lead-decision-20c40909
  - 20261213T231200Z-orchestrator-decision-14022920
  - 20261213T222830Z-orchestrator-observation-de47744d
  - 20261213T232505Z-qe-e2e-decision-0063b480
  - ci-run:49172645409
  - test/cli/policy.test.ts
  - test/core/compute/inputs.test.ts
  - test/cli/run.test.ts
  - test/cli/doctor.test.ts
  - memory-bank/plans/tickets/CAP-144.md
supersedes: 
seal: sha256:cfb74c2da234349ac90d2c1d257a8a7d73f871d6dbc07be20c499cbb8ff721ae
---

# Tech Lead (cap144-tl): CAP-144 scored and planned. Mid (grugops-software-engineer-mid), sum 5, XS. Base local main e906931a; no line drift; expected T 10_000 for all 5; 2 local full-suite runs, both at the candidate, 0 at the base. Fold of CAP-143 as E-6: level and sum unchanged, full runs stay 2

Tech Lead, task cap144-tl, 2026-12-13. Read directly:
- CAP-144 (BA/PM b0c462a8, context batch-46) and the Orchestrator routing 6def0f44 (this context);
- the CAP-143 plan 20c40909 and the Orchestrator's acceptance 14022920 (context cap-143), CAP-143.md;
- the open fold question dd43863e, batch 46 gate note de47744d and QE survey 0063b480 (context batch-46);
- AGENTS.md (local-run rules, gate form, suite lock), the complexity rubric, the F1/F5 scores of CAP-135, CAP-138, CAP-139 and CAP-140;
- the 4 test files at local main e906931a, `test/helpers/{run-book,compute-book,book,doctor}.ts`, `vitest.config.ts`.

The criteria live in the ticket and are not restated here. No Architect note exists and none is needed: this is the CAP-135/137/138/139/140/143 pattern (F2 0). I made no test run. Tool runs: `gh run list` (read-only), one `node` read of the two batch 46 JSONs, and `prettier` on scratch copies.

## Base: local main e906931a (checked at 23:47Z)
- Blobs equal 0d40c24b's: `test/cli/policy.test.ts` 9f02d1f7, `test/core/compute/inputs.test.ts` 03366135, `test/cli/run.test.ts` 90da02bb, `test/cli/doctor.test.ts` 3bc8a6fb (and, for a fold, `test/core/positions/cap015-qe2.test.ts` c342f0e3).
- `git diff 13df09c3 e906931a` and `git diff 633230d0 e906931a`, each over `test src scripts vitest.config.ts tsconfig.json tsconfig.build.json package.json package-lock.json .github tools .grugops/test-skips.md`, are empty. So the base code equals batch 46's gate tree and origin/main (hosted 49172645409).
- grugops/planning (07755798) is one planning commit ahead of main; no code differs.
- If local main moves before the cut, cut from it and repeat this check. Stop and ask the Tech Lead if a blob differs.

## Line drift: none
- E-1 `policy.test.ts`: `it(` on 912 (async, 0 params), close `  });` on 940, describe 911-979. Other closes in the file already read `  }, 10_000);` (798, 1122, 1148).
- E-3 `inputs.test.ts` 31, close 39; E-2 41, close 47; describe 20-48 (also holds line 21, R-144-1, untouched).
- E-4 `run.test.ts` 41, close 81; describe 40-101.
- E-5 `doctor.test.ts` 164, close 173; describe 108-209. `const TIMEOUT = 30_000;` on 55; 16 calls pass `TIMEOUT` in the multi-line form.
- vitest.config.ts sets no testTimeout or hookTimeout. None of the 4 files is on `HEAVY_TEST_FILES` (policy-heap.test.ts is, a different file).

## Form, checked
Trailing argument with the literal: each of the 5 closes `  });` becomes `  }, 10_000);`. No line is added, so no call moves. I applied the 5 replacements to scratch copies of the base files and piped each through `npx prettier --stdin-filepath <path>` (Prettier 3, no config file, Node v26.14.0): all 4 print unchanged, so there is no reflow. A numeric third argument keeps Prettier's one-line test-call layout; an identifier such as `TIMEOUT` would not, which is why doctor.test.ts's other calls are multi-line. E-5 takes the literal per the Scope.

## Hosted inputs
- `gh run list --branch main --limit 5` at 23:47Z: the newest run is 49172645409 (13df09c3, success). No run after it. origin/main is 13df09c3.
- The ticket's table is current. The engineer reads any run on main that finishes before the cut (T1).

## Sizing inputs (CAP-112 criterion 3), data in hand
Local one-core gate-form times on a code-identical tree: batch 46's two gate runs at 633230d0 (de47744d). Read from the JSONs; no run made. Both 9084/9084, 0 pending, 0 todo.

| Run | JSON sha256 | E-1 | E-2 | E-3 | E-4 | E-5 |
|---|---|---|---|---|---|---|
| b46r1 | 86479f92650ecb507733297426093280c10766b88abf45948d136a9bfbb8eb01 | 128 | 166 | 168 | 209 | 246 |
| b46r2 | 4cbfb971295fdd27462b3ebf8f1519e9d649750037dff24fe4b8a9e4d97aea92 | 128 | 168 | 172 | 208 | 251 |

- Paths: `/tmp/claude-1000/s/316987055407/scratchpad/b46/gate-b46r1/vitest.json` and `.../gate-b46r2/vitest.json` (same hashes as 20c40909 recorded). The scratchpad is shared and a reboot clears it; if a file is gone or a hash differs, this table is the record.
- In-suite file times (b46r1): policy 2.8 s (41 tests), inputs 0.5 s (3), run 1.5 s (26), doctor 13.3 s (47).
- Under-load term from the hosted maxima: E-1 2 x 3255 = 6510, E-2 2 x 3126 = 6252, E-3 2 x 2904 = 5808, E-4 2 x 2829 = 5658, E-5 2 x 2604 = 5208. Each rounds up to 10000.
- T reaches 15_000 only if a call's alone maximum is over 2500 ms (c1) or a maximum under load over 5000 ms. In-suite local times are 128 to 251 ms. Expected T is 10_000 for all 5. The engineer works the sum from the data and does not assume the result.

## Score
- **F1 1:** 4 test files (policy, inputs, run, doctor).
- **F2 0:** files, calls, closes, old text, exact new text, form and the T rule are named. The test cases are the ticket's criteria.
- **F3 2:** test integrity. 5 existing-test edits under ADR-0001 gf-arch72.
- **F4 0:** same shape as `policy.test.ts:798/1122/1148` and CAP-140's `approval-qe.test.ts` close (`}, 10_000);`).
- **F5 2:** 5 existing tests across two layers (test/cli and test/core/compute), checked by alone runs, a gate-form run and a hang check. No new test or fixture. CAP-135 and CAP-138 scored this span 2; CAP-139 and CAP-140 scored 1 for a single layer.
- **F6 0:** test files only; `git diff -- src` stays empty.
- **Sum 5. Level mid, adapter grugops-software-engineer-mid.** Rule 5 fired (sum 4-7) and rule 7 fired (F3 2: at least mid).

## Local runs
**Case A, the AGENTS.md limits hold. Planned local full-suite runs: 2, both at the candidate, 0 at the base.**
1. **One candidate gate-form run** (c4; also this ticket's own c2 load run) with the 15 s load sampler.
2. **One `npm test -- --maxWorkers=1` at the candidate** (c4 and the AGENTS.md gate rule).

**Why no base run.**
- **c4's base counts:** batch 46's gate at 633230d0, 340 files and 9084 tests, both runs (de47744d); hosted 49172645409 shows the same. Criterion 4 accepts a recorded gate run on a code-identical tree.
- **c2's load runs:** the candidate run (own) plus b46r1 and b46r2 (reused). **They can stand in as they did for CAP-143** (14022920): the tree is code-identical (the same 633230d0 tree), they are one-core gate form, and the gap is the same (no start, middle and end load sampled). They cannot change T: the hosted maxima set the under-load term, and the five ran 128 to 251 ms in them. The Orchestrator confirms the reuse for this ticket before dispatch, as it did for CAP-143.
- **If the Orchestrator declines:** no extra run is planned, because none can change T; at most 2 more candidate gate-form runs (about 40 min each) if it still wants three.

**Not full runs (single-file, each under `taskset -c 0`, lock held):** 5 alone runs of each of the 4 files at the base (c1; 20 file runs, about 90 s of test time in all, doctor the longest at about 13 s) and 1 hang-check run of policy.test.ts (c5; about 15 s).

**Case B, the owner allows no local test runs.** Criteria 1, 4 and 5 cannot be met from hosted data. Dropping them is a requirement change for BA/PM and the owner, so the Orchestrator does not dispatch.

## Where
- Branch `grugops/ticket-to-pr-CAP-144`, worktree `/tmp/capdesk-cap144`, cut from local main at the cut (e906931a now): `git worktree add -b grugops/ticket-to-pr-CAP-144 /tmp/capdesk-cap144 main`. Neither exists yet.
- Scratch `/tmp/capdesk-cap144-runs`, outside the repo.
- Node v26.14.0 via `PATH=/home/olger/.nvm/versions/node/v26.14.0/bin:$PATH` in every script. Record `node -v`, `npm -v` and `uname -a`. Run `npm ci --ignore-scripts`.

## Lock and bounds
- Every alone, hang, gate-form and `npm test` run holds `L=/tmp/claude-1000/-home-olger-projects-public-capbook-ai-desk/capdesk-suite.lock`. Take it with `mkdir "$L"`, write `$L/owner` (context cap-144, task, pid, start, planned end, phase) and release it with `rm -r "$L"` in an EXIT trap. If `mkdir` fails, read `$L/owner`, stop and report. No wait loop; never remove another session's lock.
- At planning (23:46Z) the lock was held by `cap128-dev3 pid 857443 npmtest at 3f113aeb since 2026-12-13T23:16:03Z`. Load average 1.78 / 1.85 / 1.94.
- Before each phase, `pgrep -af vitest` shows nothing the engineer did not start. For alone runs (c1: load under 4, no other vitest) a foreign vitest means stop and report. During full runs a foreign vitest is recorded; it only raises a time.
- Every vitest process runs under `taskset -c 0`. Full runs also use `--maxWorkers=1` and `timeout -s KILL 5400`, with the 15 s load sampler as in CAP-139 and CAP-140, killed in the trap.
- File runs: `taskset -c 0 timeout 300 node --max-old-space-size=4096 node_modules/vitest/vitest.mjs run <file> --reporter=json --outputFile=<scratch>/...`, no coverage.
- A full run (about 40 min) is longer than the tool limit, so it runs as a background script the engineer waits on.
- At hand-back, `pgrep -af 'vitest|loadavg'` prints nothing of the engineer's.

## Window
One lock hold of about 90 min: alone runs about 3 min; the edit, no lock needed; hang check under 1 min; the two full runs about 80 to 90 min. The engineer may release the lock between phases.

## Dev tasks
- **T1 Setup and base.**
  - Create the worktree and run `npm ci --ignore-scripts` under Node v26.14.0.
  - Repeat the Base check: the 4 blobs, and the empty diffs against 633230d0 and 13df09c3 over the paths above. Record each call line, close line and old text.
  - Copy b46r1's and b46r2's `vitest.json` into `<scratch>/reuse/` and check the sha256 values above.
  - Read every hosted run on main finished after 49172645409, both legs: `gh api --allow-escape-sequences repos/{owner}/{repo}/actions/jobs/<id>/logs`, ANSI codes stripped. Record each leg's time for E-1 to E-5 where listed.
  - Stop and ask the Tech Lead on a line or blob difference, a changed artifact hash, or one of the five timing out on a hosted leg (true duration unknown, so the rule cannot be worked).
  - One of the five above 5000 ms on a hosted leg is not a stop: its T becomes 15_000 by the rule (R-144-4).
  - Any other undeclared light case at 2500 ms or more is a finding for the Orchestrator and BA/PM (owner Q3). It is not added here.
- **T2 Alone runs at the base (c1).** Lock held, load under 4, no other vitest, no edit yet. Each of the 4 files runs 5 times.
  - Given each JSON, then every test in the file passes (policy 41, inputs 3, run 26, doctor 47), and each of E-1 to E-5 is present once by exact title.
  - The note records each call's duration per run, each call's maximum, the load at the start and end of each run, the Node version and the OS.
- **T3 T, worked through the CAP-112 criterion 3 sum, one T per call.** For each call: alone maximum (T2), maximum under load over the ticket's table, the T1 hosted runs, b46r1, b46r2 (if confirmed) and T6's gate run when it ends. The note shows max(4 x alone, 2 x load), rounded up to the next 5000, clamped to 10000-60000, with the run each maximum came from. If T would exceed 60000, no timeout is added to that call and it comes back to the Tech Lead as a finding.
- **T4 Edit: one commit, trailing-argument form with the literal T (`10_000` expected).**
  - Replace the close `  });` with `  }, 10_000);` at policy.test.ts 940, inputs.test.ts 39 and 47, run.test.ts 81 and doctor.test.ts 173. Find each by its old text and the first `  });` at call depth after it.
  - Commit subject (use the worked T if it differs): `test(CAP-144): E-1..E-5 timeout 10_000 on 5 light calls (owner sign-off pending)`.
  - Given `npx prettier --check` and `npx eslint` on the 4 files, then both exit 0 with no reflow.
- **T5 Hang check on E-1 (c5).**
  - Make a temporary uncommitted edit: insert `    await new Promise(() => {});` as the first line of E-1's body (new line 913, after `async () => {`). Nothing else changes.
  - With the lock held, run the file alone and **unfiltered** (no `-t`): `taskset -c 0 timeout 300 node --max-old-space-size=4096 node_modules/vitest/vitest.mjs run test/cli/policy.test.ts --reporter=default --reporter=json --outputFile=<scratch>/hang.json`.
  - Given that run, then E-1 fails with a TestTimeoutError after T ms, plus or minus 2 s; the other 40 tests pass (exit 1).
  - Record the output, revert with `git checkout -- test/cli/policy.test.ts`, and confirm `git status` is clean. No `git stash`.
- **T6 Candidate full runs (c4, and c2's own load run).** Lock held.
  - (a) One gate-form run (AGENTS.md form with `taskset -c 0`) with the sampler. It exits 0 with 340 files and 9084 tests, N = 0, no guard line, and `node tools/grugops/skip-integrity.js .grugops/test-skips.md --skip-count "$N"` exits 0. 0 TestTimeoutErrors. The note records the five durations and the load at the start, middle and end.
  - (b) `taskset -c 0 timeout -s KILL 5400 npm test -- --maxWorkers=1` exits 0 with the same counts.
  - (c) `npm run lint`, `npm run typecheck` and `npm run build`, each under `taskset -c 0`. No lock needed.
  - Base counts for c4: batch 46 gate at 633230d0 (340/9084, de47744d), named as the source in the note. If another ticket merges to main before the cut, the base and its counts move with it; repeat T1's check.
- **T7 Diff checks (c3).**
  - `git diff <base> -- test` has 5 hunks, one in each of the 5 calls, each changing exactly `  });` to `  }, 10_000);`. `git diff -w` shows nothing else; doctor.test.ts line 55 stays `const TIMEOUT = 30_000;`.
  - `git diff <base> -- src scripts vitest.config.ts package.json package-lock.json .github` is empty.
  - 5 timeouts added, for 5 lines awaiting signature.
- **T8 Records and hand-back.**
  - One software-engineer observation in context cap-144 holding the c1 table, the per-call T sums, the reuse record (hashes and which runs count for c2), the base-count source for c4, the final old and new text, the lock record and the run evidence.
  - The owner list reads "CAP-144 E-1" to "CAP-144 E-5", always with the ticket prefix.
  - Release the lock, leave no background process, and hand back to the Orchestrator.

## Fold delta (CAP-143 joins as E-6, only if the owner says yes to dd43863e)
If the fold happens, this plan absorbs CAP-143's plan 20c40909 and no further Tech Lead pass is needed. The score stays sum 5, mid: F1 stays 1 (5 files), and F5 stays 2 (test/cli plus test/core, now also test/core/positions). The base adds `test/core/positions/cap015-qe2.test.ts` at blob c342f0e3 (unchanged at e906931a; E-6's hosted maximum is still 2913 ms from run 48060265482, since 49172645409 macOS gave its highest row 1496 ms per 0063b480, so T is 10_000 from 2 x 2913 = 5826). T1 adds the blob and 28-row checks. T2 adds 5 alone runs of that file (about 3.4 s each) with all 28 rows recorded. T3 adds one T for the `.each` from its largest row. T4 adds a **second commit**, `test(CAP-144): E-6 cap015-qe2.test.ts:233 timeout 10_000 (owner sign-off pending)`, inserting the new line `    10_000,` after line 244 as in 20c40909 T4. It is a separate commit so that, if the owner does not sign E-6 (R-143-1, the cancelled-run evidence), it drops by one revert. T5 adds CAP-143's hang check (only the `quantity "NaN"` row hangs, 20c40909 T5). T6 is unchanged: one gate-form run and one `npm test` cover all 6 calls. That is the saving: 2 full runs (about 80 to 90 min of lock) instead of 4 across two tickets, and one owner round. T7 becomes 6 hunks and 6 timeouts; the cap015-qe2 hunk adds one line, so every later line in that file, E-28 included, moves down by one (R-143-3). The owner list becomes "CAP-144 E-1" to "CAP-144 E-6". The CAP-143.md edit and its board move are the Orchestrator's or BA/PM's, not this role's. Without the fold, both tickets stand and each keeps its own 2 full runs at its own candidate.

## After dev (not engineer tasks)
- QE checks the ticket, including the c2 reuse.
- The owner signs "CAP-144 E-1" to "CAP-144 E-5" by name before merge (gf-arch72). R-144-3 (a slow leg counts) is settled by those signatures. Without a name on a line, the CAP-112 Split rule drops that line.
- The Orchestrator lands it. Criterion 6 is read from the first hosted run after the owner pushes.

## Dropped
- The options-object form. The trailing form is what policy.test.ts and the house pattern use.
- Reusing `doctor.test.ts`'s `TIMEOUT` for E-5 (30000 is above the rule).
- Timeouts at `describe` level or global, and any vitest.config.ts change (owner Q3).
- retry, repeats, skip, only and the runIf/skipIf family.
- Making the tests cheaper, and any src change.
- Base gate-form runs: no T can move, c4's base counts are recorded on a code-identical tree, and c2's evidence exists there.
- Hang checks on E-2 to E-5: criterion 5 names E-1; the same form on each is shown by the c3 diff.
- A local light-case survey: the Orchestrator's per-run survey is of record.
- The R-144-1 band (2000-2499 ms), `inputs.test.ts:21` included.

## Floor
- No expect, literal, fixture, golden, loop bound, title, describe or existing timeout changes.
- The candidate gate runs unfiltered, with 0 skipped.
- A hang still fails at T (T5).
- T is never above the rule or 60000.
- Each of E-1 to E-5 carries the owner's name before merge.
- The lock and the AGENTS.md bounds hold (`taskset -c 0` on every vitest run), no `git stash`, and nothing runs in the background at hand-back.
- Synthetic data only.

## QE's question: should a new light test that spawns the CLI declare a timeout at merge? (0063b480, via b0c462a8)
Not this ticket's scope, and not a Tech Lead decision: a rule for every new light test is a suite-wide convention under ADR-0001 gf-arch72 (a declared timeout counts as an assertion) and owner Q3 (one ticket per run; no global timeout). It goes to the Architect and the owner. Facts for them:
- None of CAP-024's 3 new calls spawns the CLI. E-2 and E-3 call init, compute and readSelectionId in-process (test/helpers/book.ts `makeBook`, compute-book.ts). E-4 runs the CLI in-process through `run()` from src/cli/main.ts (test/helpers/run-book.ts `start`). Only E-5 spawns the built CLI (`runDoctor`, spawnSync), and it is not new. So a "spawns the CLI" rule would have caught none of the three.
- Locally the three ran 166 to 209 ms in-suite on one core (b46r1/b46r2), against 2829 to 3126 ms on their first hosted macOS leg, a ratio of x14 to x19. A merge-time rule keyed to local times would not have flagged them either.
- So the options are: (a) keep the per-run survey (CAP-112) and one ticket per run, as now (R-144-2: 7 tickets so far); (b) a blanket rule that every new light test declares `10_000` when written, signed with its ticket's test-integrity review; (c) a global timeout, which owner Q3 ruled out. The Tech Lead names them and does not pick one.

## Definition of Ready and start
- DoR met: BA/PM's check (b0c462a8) stands. Its open inputs are answered: no hosted run after 49172645409 at 23:47Z (T1 reads any later one at the cut), and the fold is planned both ways above.
- Start: owner delegation 4e367a7d covers it, as for CAP-143. P2 stands as BA/PM suggested. Dispatch waits for the suite lock (Orchestrator), and the fold answer only changes T1 to T7 as stated.

## Board
CAP-144 moves from Ready to Ready for Dev. Ready goes from 6/8 to 5/8, and Ready for Dev from 5/6 to 6/6 (full). A fold would take CAP-143 out of Ready for Dev and free one place.

UNKNOWN - verify:
- whether the owner folds CAP-143 (dd43863e);
- whether the Orchestrator accepts b46r1 and b46r2 for this ticket's c2 without recorded load values (accepted for CAP-143 in 14022920);
- any hosted run on main that finishes before the cut;
- when the suite lock frees (held by cap128-dev3 since 23:16:03Z).
