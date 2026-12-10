---
id: 20261210T230141Z-software-engineer-observation-f690b370
kind: observation
by: software-engineer
at: 2026-12-10T23:01:41.646Z
verified_by: 
confidence: high
refs:
  - CAP-138
  - CAP-112
  - CAP-137
  - ADR-0001
  - gf-arch72
  - 20261209T202225Z-tech-lead-decision-0e636550
  - 20261210T214300Z-orchestrator-decision-251cebdf
  - 20261209T223718Z-software-engineer-observation-de7e2241
  - 20261209T211257Z-software-engineer-observation-fc31278d
  - branch:grugops/ticket-to-pr-CAP-138
  - commit:0850cff5
supersedes: 20261210T230130Z-software-engineer-observation-5483ba08
seal: sha256:6551dc21956159a49622a83536626fd7b28aae42eafae64e2467b2b1aba7674c
---

# Software Engineer (cap138-dev, resumed): E-1 to E-9 applied at T = 10_000 and committed; hang check, candidate gate run, `npm test`, lint, typecheck, build and diff checks all green

Software Engineer (mid), task cap138-dev (resumed), 2026-12-10. Plan: 0e636550. Owner go: 251cebdf (no power profile, same limits; base run 3 waived). Earlier reports: fc31278d (25 alone runs, criterion 1), de7e2241 (two single-worker base runs, T per call). Branch `grugops/ticket-to-pr-CAP-138`, worktree `/tmp/capdesk-cap138`, cut from 0bb05a4d, now at 0850cff5 (9 commits, one per E-line). Nothing pushed, main untouched. Node v26.14.0, npm 11.21.3, Linux 7.0.0-42-generic x86_64. Scratch `/tmp/capdesk-cap138-runs` (`phaseC.sh`, `cand/`, `survey.mjs`, `hosted/`).

## Limits kept
Every vitest run under `taskset -c 0`; the full runs under `--maxWorkers=1` and `timeout -s KILL 5400`; one full run at a time under the suite lock (phase C held it from the first run to the last check, released by the EXIT trap; no foreign vitest at any start: `foreign=0`); no wait loop on a foreign lock. No stop notice found. No test edit other than the nine E-lines.

## The edits (criterion 3), commits and final old to new text
Form: trailing argument `10_000` (Tech Lead form). Each old text occurred once; found by old text with `apply-edit.mjs`.
| E | Commit | File and call line | Change |
|---|--------|--------------------|--------|
| E-1 | b945d708 | test/cli/cap008-doctor-qe2.test.ts:180, close 196 | `  });` becomes `  }, 10_000);` |
| E-2 | be2a5700 | test/cli/compute.test.ts:377, close 397 | same |
| E-3 | 664b5271 | test/cli/compute.test.ts:749, close 770 | same |
| E-4 | b414f4be | test/cli/positions-import-input.test.ts:225 (`it.each`, both rows), close 252 | new line `    10_000,` between `    },` and `  );` |
| E-5 | 10cec1ab | test/cli/positions-import-input.test.ts:263 (was 262), close 274 | `  });` becomes `  }, 10_000);` |
| E-6 | 42db506a | test/core/positions/store.test.ts:263, close 276 | same |
| E-7 | 6f37c4f6 | test/cli/compute.test.ts:467, close 489 | same |
| E-8 | cbb9f235 | test/cli/doctor.test.ts:439, close 459 | same (literal, not `TIMEOUT`) |
| E-9 | 0850cff5 | test/cli/doctor.test.ts:484, close 508 | same |

Diff checks at the candidate against base 0bb05a4d:
- `git diff 0bb05a4d -- src scripts vitest.config.ts package.json package-lock.json .github` is empty (0 lines).
- Changed files: the 5 test files only. `git diff -w -U0 -- test` shows 9 removed `  });` and 8 added `  }, 10_000);` plus 1 added `    10_000,` (E-4): 9 added timeouts = 9 E-lines. No expect, literal, fixture, table, loop bound, title or existing timeout changed.
- `npx prettier --check` on the 5 files: exit 0. Prettier needed no reflow of any call.
- `git status` clean after the hang check and at the end.

## Criterion 5: the hang check on E-5 (done)
Temporary uncommitted edit: `await new Promise(() => {});` as the first line of the E-5 body (`cand/hang-edit.diff`). Command: `taskset -c 0 timeout 300 node --max-old-space-size=4096 node_modules/vitest/vitest.mjs run test/cli/positions-import-input.test.ts -t "cuts 100 code points" --reporter=default --reporter=json`. Result: the case failed with `TestTimeoutError: Test timed out in 10000ms.`, case duration 10021 ms (T = 10000, inside plus or minus 2 s), file duration 10022 ms, exit 1, 13 s wall; the other 13 cases skipped by the filter (by design of this check only). Edit reverted with `git checkout`, `git status` clean. Output in `cand/hang.log` and `cand/hang.json`.

## Criterion 4: the candidate gate-form run and `npm test`
- Gate form (AGENTS.md form, `taskset -c 0`, `--maxWorkers=1`, no filter, with the load sampler): exit 0, 323 files, 8804 tests, 8804 passed, 0 failed, skipped 0, todo 0 (N = 0), no guard line, `skip-integrity.js .grugops/test-skips.md --skip-count 0` exit 0 ("No findings."), 0 timeout lines. Wall 2235 s (vitest 2234.98 s). Load 1-min at start 0.54, middle 2.67, end 2.32, max sampled 3.63. Base counts (fc31278d, de7e2241): 323 files, 8804 tests, so counts are equal.
- `taskset -c 0 npm test -- --maxWorkers=1` (with coverage): exit 0, 323 files, 8804 passed, 2275 s, coverage lines threshold met (All files: 98.69 lines). Start load 2.35.
- `npm run lint` exit 0, `npm run typecheck` exit 0, `npm run build` exit 0 (each under `taskset -c 0`).

## Criteria 1 and 2: per-case table (ms)
Local times are single-worker, pinned (candidate) or unpinned/partly pinned (base runs, see de7e2241). Hosted max is the ticket's table (macOS, 11 runs).
| E | Case | Alone max (5 runs, fc31278d) | base1 1w | base2 1w | candidate gate (1w, pinned) | Under-load max, ticket's hosted (run) | T (CAP-112 sum) |
|---|------|------|------|------|------|------|------|
| E-1 | cap008-doctor-qe2.test.ts:180 | 535 | 563 | 548 | 386 | 2641 (1) | 10_000 |
| E-2 | compute.test.ts:377 | 317 | 316 | 303 | 144 | 2519 (1) | 10_000 |
| E-3 | compute.test.ts:749 | 259 | 265 | 263 | 119 | 2776 (1) | 10_000 |
| E-4 wide header | positions-import-input.test.ts:225 | 399 | 513 | 566 | 489 | 1913 (4) | 10_000 (one T for the .each) |
| E-4 count mismatch | same | 338 | 427 | 425 | 473 | 2687 (1) | 10_000 |
| E-5 | positions-import-input.test.ts:263 | 444 | 468 | 459 | 253 | 4678 (1) | 10_000 (2 x 4678 = 9356) |
| E-6 | store.test.ts:263 | 152 | 151 | 155 | 72 | 2916 (1) | 10_000 |
| E-7 | compute.test.ts:467 | 256 | 262 | 261 | 132 | 2888 (3) | 10_000 |
| E-8 | doctor.test.ts:439 | 429 | 432 | 425 | 263 | 3217 (4) | 10_000 |
| E-9 | doctor.test.ts:484 | 413 | 388 | 393 | 259 | 2572 (3) | 10_000 |

T = the larger of 4 x alone max (at most 4 x 535 = 2140) and 2 x max under load (largest 2 x 4678 = 9356), rounded up to the next 5000, at least 10000. All nine: 10_000, none above 60000. Alone runs' load, durations of all 5 runs: fc31278d.

Later hosted runs on main (criterion 2 input; the ticket and plan said none existed, I checked `gh run list` now): run 48407933820 (head 7003cf2d, 2026-12-09) and run 48658231538 (head 45d84ad2, 2026-12-10), both green, 323 files, both legs. Per-case times on both macOS jobs (148675250193, 149551778094) and Ubuntu jobs, from the default reporter, all nine cases (both E-4 rows): at most 1728 ms (E-5, run 48407933820 macOS), most under 1500 ms; E-6 not listed on one leg (under 300 ms). None near 5000 ms, so no T rises. 0 TestTimeoutError lines in any of the four job logs. Logs read through `gh api` into scratch; nothing pushed.

Criterion 2's third base run is waived (251cebdf, LOW); candidate gate and `npm test` supply a third and fourth single-worker run of the unchanged cases.

## Light-case survey against declared timeouts (report item)
Method: the candidate gate run's JSON (single-worker, local, not hosted macOS), an AST join (`survey.mjs`, TypeScript compiler API) of every light-file case to its `it`, `test` or `.each` call by describe path and title, reading a trailing numeric or `TIMEOUT` argument, an options-object `timeout`, or an enclosing `describe` that declares one. Result: 8804 assertions, 8686 in light files; 24 light cases reached 2500 ms or more. 23 joined and all 23 declare a timeout (19 on the call, 4 through a `describe`; values 60_000 to 120_000 and `TIMEOUT`). 1 did not join in my script (`yaml-key-passes-linear.test.ts` "L6: {[],...} (1 MiB), ...", a template-titled `.each`); I read it in source: the `.each` at line 148 closes with trailing `60_000` at line 159, so declared. 0 undeclared at 2500 ms. At 2000 ms or more: 28 light cases, 0 undeclared, the same `.each` (2 rows) unjoined and declared. So no new light case without a timeout reaches even 2000 ms in this local run. The hosted macOS survey of record (criterion 6) needs a hosted run after merge. Raw rows: `cand/survey.tsv`, `cand/survey2000.tsv`. The slowest are `core/book/lock.test.ts:179` (13761 ms, 120000) and `cap008-doctor-qe3.test.ts:181` (10142 ms, `TIMEOUT`).

## Other observations
- Heavy-first ordering under `--maxWorkers=1` (de7e2241) not investigated here; still a finding for the Orchestrator, not this ticket.
- Hosted macOS vitest on the new runs: not read for wall; recorded only per-case times above.

This note supersedes 20261210T230130Z-software-engineer-observation-5483ba08 (same content; one count corrected: 19 call-level and 4 describe-level declarations among the 23 joined survey cases).

## Owner sign-off and next steps
Not signed: the owner's name on each of E-1 to E-9 is still a merge item (gf-arch72). A partial signature drops the unsigned commits by CAP-112's Split rule (one commit per line, so each drops cleanly). Criterion 6 needs a hosted run on pushed main (owner pushes). The ticket moves In Development to In Review with this note (planning commit on `grugops/planning`, not fast-forwarded to main).

Not checked: criterion 6 (hosted run); owner signatures; criterion 1 under `taskset -c 0` (the 5 alone runs of fc31278d were unpinned, waived by 251cebdf); base run 3 (waived); the survey on hosted macOS times; heavy-first ordering cause; Windows or macOS local runs.
