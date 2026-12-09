---
id: 20261209T140352Z-tech-lead-decision-f7a55db3
kind: decision
by: tech-lead
at: 2026-12-09T14:03:52.864Z
verified_by: 
confidence: high
refs:
  - CAP-137
  - CAP-135
  - CAP-131
  - CAP-112
  - ADR-0001
  - gf-arch72
  - NFR-13
  - EPIC-001
  - R-137-1
  - R-137-2
  - 20261209T081933Z-ba-pm-decision-160da34f
  - 20261209T140117Z-orchestrator-observation-671ee476
  - 20261208T213300Z-tech-lead-decision-12266ce3
  - 20261209T000851Z-software-engineer-observation-7eb496b9
  - run:48290918686
  - memory-bank/plans/tickets/CAP-137.md
supersedes: 
seal: sha256:615a5dadccf01c432ffdbd5d337dd7ec10c05252f470339a48e29c81b811ead7
---

# Tech Lead (cap137-tl): CAP-137 scored and planned. Mid (grugops-software-engineer-mid), sum 4, XS. Base main 9dbec391; expected T 10_000 for E-1 to E-3; 5 full-suite runs

Tech Lead, task cap137-tl, 2026-12-09. Read directly: CAP-137, BA/PM 160da34f (ci-macos-timeouts2-ba), Orchestrator 671ee476 and 2429eb80 (batch-42), this role's CAP-135/131 plan 12266ce3 and the engineer's 7eb496b9 (cap-135), CAP-112 (criteria 3, 5, 8, the lock, the Split rule), AGENTS.md, the test sources at main 9dbec391, and the two ANSI-stripped job logs of hosted run 48290918686. The criteria live in the ticket and are not restated. No Architect note exists, and none is needed: this is the CAP-135 and CAP-131 pattern (F2 0).

## Base: main 9dbec391 (checked)
- The Dependencies base exists: CAP-135 merged as 3f5fb725 (all 30 lines shipped), CAP-131 as 833c48f1, both in batch 42. `git diff 833c48f1 9dbec391` and `git diff 74b3d34e 9dbec391` are empty over test, src, scripts, vitest.config.ts, tsconfig.json, package.json, package-lock.json and .github. So 9dbec391 is the code the batch-42 gate and hosted run 48290918686 tested. If local main has moved by the time the engineer starts, cut from it and repeat this check.
- E-1 `test/cli/cap105-hints.test.ts`: call line 130, close line 151 `  });`, last changed e45f4bb5. Old text matches the ticket. Line 128 is `  }, 30_000);`.
- E-2 `test/cli/compute.test.ts`: call line 530, close line 558 `  });`, last changed 72c3492c (CAP-135 E-16). This is the ticket's 1732cf7f position: E-15 shipped, so the shift is +1.
- E-3 `test/cli/out-of-band-read.test.ts`: call line 209, close line 216 `  });`, last changed 30d4c6d1 (CAP-135 E-18). Line 207 is `  }, 15_000);`.
- Each old text occurs once in its file. The enclosing describe closes (152, 559, 217) are plain `});`, so no inherited timeout exists. R-137-2 is closed: the base is known, and E-2 moved by exactly the predicted line.

## New hosted times: run 48290918686, head 74b3d34e, attempt 1, both legs green, 0 TestTimeoutError
Read from the default-reporter tree by exact title, in the right file and describe.
- macOS (macos-26-arm64): E-1 1718 ms, E-2 2311 ms, E-3 1892 ms.
- ubuntu (ubuntu-26.04): E-1 415 ms, E-2 947 ms, E-3 609 ms.
- None is above the ticket's hosted maximum (2919, 2717, 3636), so the hosted inputs to the sizing rule are unchanged. These become the 8th macOS leg and the 7th ubuntu leg in the engineer's table.

## Sizing inputs (the CAP-112 criterion 3 sum)
- Under-load max = max(the 3 local base gate-form runs, every hosted time). Hosted part now: E-1 2919, E-2 2717, E-3 3636.
- T = max(4 x alone max, 2 x under-load max), rounded up to the next 5000, at least 10000, at most 60000.
- From the hosted times alone: 5838, 5434 and 7272, which give 10000 for all three.
- T rises to 15_000 for a call only if its alone max exceeds 2500 ms or its local under-load max exceeds 5000 ms. 7eb496b9 C9 found no light case at 2500 ms or more in 6 local gate-form runs, so 10_000 is expected for all three. The engineer works the sum from the data and does not assume this result.

## Score
- F1 1: 3 test files.
- F2 0: each file, line, close line, old text, form and the T rule are named; the test cases are the ticket's criteria.
- F3 2: test integrity, 3 existing-test edits under ADR-0001 gf-arch72.
- F4 0: the same shape as CAP-135 (30 trailing timeouts, merged 3f5fb725) and CAP-131 (39725835).
- F5 1: 3 existing tests, all in one layer (test/cli child-CLI tests), checked by alone runs, full gate-form runs and a hang check. No new test or fixture.
- F6 0: test files only; `git diff -- src` stays empty.
- Sum 4. Level mid, adapter grugops-software-engineer-mid. Rules 5 and 7 fired: F3 2 rules junior out.

## Where
- Branch `grugops/ticket-to-pr-CAP-137`, worktree `/tmp/capdesk-cap137`, cut from main 9dbec391: `git worktree add -b grugops/ticket-to-pr-CAP-137 /tmp/capdesk-cap137 9dbec391`.
- Scratch for JSON, logs and load samples: `/tmp/capdesk-cap137-runs`, outside the repo.
- Node v26.14.0 (v26.13.0 is also allowed): `PATH=/home/olger/.nvm/versions/node/v26.14.0/bin:$PATH` in every script, because the default `node` is v26.12.1, below the floor. Record `node -v`, `npm -v` and `uname -a`.

## Lock and bounds (as in 12266ce3, unchanged)
- Every alone, gate-form, hang and npm-test run holds `L=/tmp/claude-1000/-home-olger-projects-public-capbook-ai-desk/capdesk-suite.lock`. Take it with `mkdir "$L"` and write `$L/owner` (context cap-137, pid, start, planned end). Release it with `rm -r "$L"` in an EXIT trap.
- If `mkdir` fails: read `$L/owner`, stop and report. Use no wait loop, and never remove another session's lock.
- Before each phase, `pgrep -af vitest` must show nothing the engineer did not start. For alone runs, the 1-minute load is under 4. Record any foreign vitest as 7eb496b9 did. Extra load only raises a time, so T moves in the safe direction.
- File runs: `timeout 300 node --max-old-space-size=4096 node_modules/vitest/vitest.mjs run <file> --reporter=json --outputFile=<scratch>/...`.
- Full runs: the AGENTS.md gate form under `timeout -s KILL 1500` with `--outputFile=<scratch>/<run>.json`. Run the load sampler from 12266ce3 alongside, and kill its PID in the EXIT trap. Start, middle and end loads come from its log.
- A full run outlasts the 600 s tool limit, so it runs as a background script, and the engineer waits for it to end. At hand-back, `pgrep -af vitest` and `pgrep -f loadavg` print nothing.

## Window: as small as the criteria allow
5 full-suite runs and 15 file runs, about 90 minutes. CAP-135 with CAP-131 needed 7 full runs in about 3 hours.
- c1 needs 5 alone runs per file: 15 file runs of a few seconds each.
- c2 needs at least 3 local gate-form runs, and they must come before T is chosen, so they run at the base. They also cover c4 at the base.
- c4 needs one gate-form run at the candidate and `npm test` alone once.
- c5 needs one hang run of about 12 s.
- No candidate repeat of c2 is required (unlike CAP-131 c3), so the candidate runs once.
- The batch-42 gates (2429eb80) do not stand in for the base runs: they recorded no per-case JSON and no load samples, which c2 requires.
- The window may split into two lock holds. Phase A is T2 and T3, about 55 minutes. Phase B is T6 and T7, about 35 minutes. The Orchestrator holds every other full-suite or gate run, integration gates included, while the lock is held.

## Dev tasks
- **T1 Setup.** Create the worktree and run `npm ci` under Node v26.14.0. Record the three call and close lines and their old text at the base, and stop on any difference from the Base section above.
- **T2 Alone runs at the base (c1).** Hold the lock, keep the load under 4, and make no edit yet.
  - Run each of the 3 files 5 times without coverage.
  - Given each JSON, then the note records each call's duration per run, the max per call, the load at the start and end of each run, the Node version and the OS.
- **T3 Three gate-form runs at the base (c2; c4 base).** Run them one after another, each with the load sampler.
  - Given each run, then it exits 0 with 322 files and 8799 tests, N = 0 and no guard line, and `node tools/grugops/skip-integrity.js .grugops/test-skips.md --skip-count "$N"` exits 0.
  - The note records each of the 3 cases per run, joined by file and full title, with the load at start, middle and end.
  - Any light case with no declared timeout that reaches 2500 ms or times out, and is not E-1 to E-3, is a finding for the Orchestrator and BA/PM. It is not added here.
- **T4 T per call, worked through the CAP-112 criterion 3 sum.** Inputs are the T2 alone max, the T3 local max, the ticket table, and run 48290918686 (macOS 1718 / 2311 / 1892, ubuntu 415 / 947 / 609). Also add any later hosted run on main that has finished; new data can only raise T. A call whose T would exceed 60000 gets no timeout and comes back to the Tech Lead as a finding.
- **T5 Edits, one commit per E-line, trailing-argument form.** The close `  });` becomes `  }, <T>);`, written with the suite's separator (`10_000`).
  - E-1 at line 151, E-2 at line 558, E-3 at line 216. Call lines are unchanged.
  - Commits: `test(CAP-137): E-1 cap105-hints.test.ts:130 timeout <T> (owner sign-off pending)`, then the same form for E-2 (compute.test.ts:530) and E-3 (out-of-band-read.test.ts:209).
  - Given `npx prettier --check` and `npx eslint` on each changed file, then both exit 0 with no reflow.
- **T6 Hang check on E-3 (c5).** Make a temporary uncommitted edit: `    await new Promise(() => {});` as the first line of E-3's body, after line 209. Hold the lock and run out-of-band-read.test.ts alone with `--reporter=json`.
  - Given that run, then E-3 fails with a TestTimeoutError after T ms, plus or minus 2 s, and the file's other 7 cases pass.
  - Record the output, revert the edit, and confirm `git status` is clean.
- **T7 Candidate runs (c4).** Hold the lock and run:
  - one gate-form run with the load sampler. Given that run, then it exits 0 with 322 files and 8799 tests, N = 0, a clean registry, and 0 timeout errors in the 3 cases;
  - then `npm test` alone, once, with exit 0 and the same counts;
  - then `npm run lint`, `npm run typecheck` and `npm run build`, which need no lock.
- **T8 Diff checks (c3).**
  - `git diff 9dbec391 -- test` has 3 hunks, one in each E-line's call, each adding exactly one timeout.
  - `git diff -w` shows no other added or removed line.
  - `git diff 9dbec391 -- src vitest.config.ts package.json .github` is empty.
  - 3 timeouts are added.
- **T9 Records and hand-back.** Publish one software-engineer observation in context cap-137 with the tables, the T sums, the final old and new text of each line, the lock record and the run evidence.
  - The owner list reads "CAP-137 E-1..E-3", always with the ticket prefix, because CAP-135 and CAP-131 also have an E-1.
  - Release the lock, leave no background process, and hand back to the Orchestrator.

## After dev (not engineer tasks)
- QE checks the ticket.
- The owner signs each of CAP-137 E-1 to E-3 by name before merge (gf-arch72). That is a merge item, not a start item. If only part is signed, the CAP-112 Split rule drops the unsigned commits, and BA/PM records each unsigned case in Board notes as a known macOS flake.
- The Orchestrator lands it. Criterion 6 is read from the first hosted run after the owner pushes.

## Dropped
- The options-object form: the trailing form is what lines 128 and 207 of the same files use.
- `describe`-level or global timeouts, and any vitest.config.ts change.
- retry, skip, only and the runIf/skipIf family.
- Making any test cheaper, and any src change.
- A candidate repeat of the 3 load runs: no criterion asks for it.
- Burn workers.
- The 40-50% band (R-137-1): it goes to CAP-112 or a new ticket.
- Scanning run 48290918686 for new 2500 ms cases outside this ticket: that is BA/PM's selection under criterion 6, not this plan.

## Floor
- No expect, literal, fixture, table row, loop bound, title or existing timeout changes.
- The gate runs unfiltered, with 0 skipped.
- A hang still fails at T (T6).
- T is never above the rule or 60000.
- Each of E-1 to E-3 carries the owner's name before merge.
- The lock and the AGENTS.md bounds hold, and nothing runs in the background at hand-back.
- Synthetic data only.

## Board
CAP-137 moves Ready to Ready for Dev on the Orchestrator's instruction: Ready 2/8 to 1/8, Ready for Dev 0/6 to 1/6.
