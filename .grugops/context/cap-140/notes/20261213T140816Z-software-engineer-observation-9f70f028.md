---
id: 20261213T140816Z-software-engineer-observation-9f70f028
kind: observation
by: software-engineer
at: 2026-12-13T14:08:16.825Z
verified_by: 
confidence: high
refs:
  - CAP-140
  - CAP-112
  - NFR-13
  - ADR-0001
  - gf-arch72
  - 20261213T101942Z-tech-lead-decision-f9884538
  - 20261213T110500Z-orchestrator-decision-8cd2aab2
  - 20261213T124730Z-orchestrator-decision-3a2d3b33
supersedes: 
seal: sha256:ff6ab8a96747924a5f0845e5a3f7511e95f4e803d2ebd5306bb2331329d6deb8
---

# Engineer (cap140-dev): CAP-140 implemented on grugops/ticket-to-pr-CAP-140 at cda8e3d2; T 10_000 for E-1 and E-2; criteria 1 to 5 met locally, 6 waits for a hosted run; Ready for Dev to In Review

Software engineer (grugops-software-engineer-mid), task cap140-dev, 2026-12-13. Plan f9884538, reuse acceptance 8cd2aab2, dispatch 3a2d3b33. I followed the plan; the one deviation is the base commit (below). No src, config or package change.

## Branch, base and setup
- Branch `grugops/ticket-to-pr-CAP-140`, worktree `/tmp/capdesk-cap140`, cut from local main f891394a (the plan said 7e3a7bbf or later). Two commits, one per E-line: a7ab1111 (E-1) and cda8e3d2 (E-2). Not pushed, not merged.
- Base check at f891394a: `git diff cd783ec0 f891394a -- test src scripts vitest.config.ts tsconfig.json tsconfig.build.json package.json package-lock.json .github tools .grugops/test-skips.md` is empty. So the code is the tree hosted run 49029758105 tested. Each call line, close line, describe range and old text matches the ticket (E-1 865/897, describe 854-983; E-2 908/915, describe 872-960); each old text occurs once.
- Scratch `/tmp/capdesk-cap140-runs`. Node v26.14.0, npm 11.21.3, Linux oeselg-dev 7.0.0-42-generic x86_64. `npm ci --ignore-scripts` ran under `taskset -c 0`.
- Reuse (8cd2aab2): the six artifacts exist and every sha256 equals the plan's table (copied to `<scratch>/reuse/c139` and `c138`). No base run was made.
- Hosted: `gh run list --branch main` shows 49029758105 (cd783ec0) still the newest run. No later hosted run, so R-140-3 does not apply.

## c1 alone runs at the base (before any edit)
Each file 5 times, `taskset -c 0 timeout 300 node --max-old-space-size=4096 vitest run <file> --reporter=json`, under the suite lock, no foreign vitest in any run (0 FOREIGN lines). 1-minute load at run start 0.42 to 0.97, at end 0.55 to 1.27 (`alone.log`). All 45 and 41 cases passed in every run.

| Call | run1 | run2 | run3 | run4 | run5 | max |
|---|---|---|---|---|---|---|
| E-1 approval-qe.test.ts:865 | 174 | 181 | 167 | 167 | 170 | 181 |
| E-2 compute.test.ts:908 | 122 | 114 | 116 | 116 | 118 | 122 |

## c2 T worked through the CAP-112 criterion 3 sum
T = the larger of 4 x the alone maximum and 2 x the maximum under load, rounded up to the next multiple of 5000, at least 10000, at most 60000.

| Call | 4 x alone max | Max under load | 2 x load | Round up | T |
|---|---|---|---|---|---|
| E-1 | 4 x 181 = 724 | 3132, hosted macOS run 49029758105 | 6264 | 10000 | **10_000** |
| E-2 | 4 x 122 = 488 | 2517, hosted macOS run 49029758105 | 5034 | 10000 | **10_000** |

Local gate-form (one-core, `--maxWorkers=1`) times, all 323 files and 8804 tests passed, E-1 / E-2 in ms:

| Run | Tree | E-1 | E-2 | Counts for c2 |
|---|---|---|---|---|
| This ticket, candidate cda8e3d2 (`cand/gate.json`) | the candidate | 168 | 116 | yes (own run) |
| CAP-139 candidate (reuse) | 18df47f7 | 185 | 126 | yes (reused, 8cd2aab2) |
| CAP-138 candidate (reuse) | 0850cff5 | 167 | 120 | yes (reused, 8cd2aab2) |
| CAP-138 base2 (pinned, inferred) | 0bb05a4d | 371 | 272 | recorded, not counted |

The local maxima (371 at most) are under the hosted maxima, so no local time moves a T. Neither call reaches the 15_000 rule (alone max under 2500, under-load max under 5000). Both T are within 10000 to 60000. Load samples (15 s, `cand/load-gate.log`): gate run start 1.02, middle 1.54, end 2.44, max 3.79; `npm test` run start 2.19, middle 1.80, end 2.41. Reused runs' loads are in f690b370 and b546a052 (not re-measured).

## c3 only timeouts change
- `git diff cd783ec0 HEAD -- test` has 2 hunks (E-1 at line 897, E-2 at line 915), each exactly `-  });` / `+  }, 10_000);`. `git diff -w` shows the same 4 lines and nothing else. No line moved, no Prettier reflow.
- `git diff cd783ec0 HEAD -- src scripts vitest.config.ts package.json package-lock.json .github` is empty (0 bytes). 2 timeouts added, for 2 lines awaiting the owner's signature.
- Final text, E-1 `test/cli/approval-qe.test.ts`: the call at 865 is unchanged; close line 897 `  });` became `  }, 10_000);`. E-2 `test/cli/compute.test.ts`: the call at 908 is unchanged; close line 915 `  });` became `  }, 10_000);`.
- `npx prettier --check` and `npx eslint` on each changed file: exit 0, 0 findings.

## c4 gate and counts
Base counts source: hosted run 49029758105 on the same code tree, 323 files and 8804 tests on both legs (no local base run).
- **Gate-form run** (AGENTS.md form, `taskset -c 0`, `--maxWorkers=1`, coverage, skip-guard reporter, `timeout -s KILL 5400`): 2026-12-13 12:49:08 to 13:29:49Z, 2441 s, exit 0. 323 files passed, 8804 tests passed, 0 failed, N (pending + todo) = 0, no guard line (the 22 "guard" matches in the log are test titles), 0 TestTimeoutError. `node tools/grugops/skip-integrity.js .grugops/test-skips.md --skip-count 0` exit 0, "No findings."
- **`taskset -c 0 timeout -s KILL 5400 npm test -- --maxWorkers=1`**: 13:29:49 to 14:07:12Z, 2243 s, exit 0, 323 files and 8804 tests passed, 0 TestTimeoutError.
- `npm run lint`, `npm run typecheck`, `npm run build` (each under `taskset -c 0`): exit 0, 0, 0.
- Coverage (informational): statements 98.16%, branches 94.69%.

## c5 hang check on E-1
Temporary uncommitted edit `    await new Promise(() => {});` after line 865 (`hang-edit.diff`), `approval-qe.test.ts` run alone and unfiltered (`taskset -c 0 timeout 300 ... --reporter=default --reporter=json`): exit 1. E-1 failed with `TestTimeoutError: Test timed out in 10000ms.`, JSON duration 10013 ms (T plus 13 ms). The other 44 cases passed. Reverted with `git checkout -- test/cli/approval-qe.test.ts`; `git status` is clean (the revert also runs in the script's EXIT trap). Output in `hang.out`, `hang.json`.

## Lock and process record
Every alone, hang and full run held `/tmp/claude-1000/-home-olger-projects-public-capbook-ai-desk/capdesk-suite.lock` (mkdir, owner file, released by an EXIT trap). The lock was free at each start. No foreign vitest during the alone runs. At hand-back: no lock, `pgrep -af 'vitest|loadavg'` prints nothing, `git status` in the worktree is clean. Every vitest ran under `taskset -c 0`.

## Owner list
The owner signs by name before merge (ADR-0001 gf-arch72): CAP-140 E-1 (`test/cli/approval-qe.test.ts:865`, commit a7ab1111) and CAP-140 E-2 (`test/cli/compute.test.ts:908`, commit cda8e3d2). With a partial signature the CAP-112 Split rule drops the unsigned commit; one commit per line keeps that clean.

## Left for later (not engineer tasks)
- Criterion 6: the first hosted run after the owner pushes (macOS and Ubuntu times of the 2 calls, 0 TestTimeoutErrors).
- QE checks the ticket, including the reuse for c2. The Orchestrator lands it.

Not checked: no base-tree gate-form run (c4's base counts are the hosted run's, as the criterion allows); the two reused runs' loads and sha256 are from the plan and f690b370/b546a052, not re-measured; Ubuntu and macOS hosted behaviour after the edit is untested until criterion 6; the `/tmp/capdesk-cap140*` run files vanish on a reboot, so this note is the record.
