---
id: 20261212T135303Z-qe-e2e-observation-e87bc1d9
kind: observation
by: qe-e2e
at: 2026-12-12T13:53:03.874Z
verified_by: 
confidence: high
refs:
  - CAP-139
  - CAP-112
  - CAP-138
  - ADR-0001
  - gf-arch72
  - NFR-13
  - 20261212T134409Z-software-engineer-observation-b546a052
  - 20261212T115341Z-tech-lead-decision-9c8b2b97
  - 20261212T115443Z-orchestrator-decision-b8b133bb
  - ci-run:48970410030
  - ci-run:48891722946
  - ci-run:48862680404
  - branch:grugops/ticket-to-pr-CAP-139
  - commit:18df47f7
  - test/cli/policy.test.ts
  - test/cli/compute-golden.test.ts
supersedes: 
seal: sha256:d98e4f40bed7318c92013ce3c80c2f83f668fd7e22acf60a151c8ac109e5f6bb
---

# QE (cap139-qe): CAP-139 evidence at 18df47f7. Diff, AST, reuse hashes, recorded JSONs, 41 fresh hosted job logs, survey, 2 single-file runs and 4 hang checks

QE/E2E, task cap139-qe, 2026-12-12. Branch `grugops/ticket-to-pr-CAP-139`, head 18df47f7, worktree /tmp/capdesk-cap139. Base 53729770, where the engineer cut. Its test, src, scripts, vitest.config.ts, package, lock and .github trees equal 36ccca3a's, 0449d6ff's and f029a24e's: `git diff --stat` is empty for each. They also equal current local main b6f33182's. Scripts and outputs are in /tmp/claude-1000/s/303344377090/scratchpad/qe139/ (`calls.mjs`, `cases.mjs`, `parse.mjs`, `pick.sh`, `survey.mjs`, `qe-runs.sh`, `hosted4.tsv`, `runs/`). Fresh hosted logs are in `qe139-logs/` beside it. Node v26.14.0. The criteria live in the ticket and are not restated here.

## c3: what changed (git, AST)
- `git diff --stat 53729770 HEAD` covers 2 files, 4 insertions and 4 deletions, and touches only `test/cli/policy.test.ts` and `test/cli/compute-golden.test.ts`.
- `git diff -w -U0` shows exactly 4 lines `-  });` and 4 lines `+  }, 10_000);`, and nothing else.
- `git diff 53729770 HEAD -- src scripts vitest.config.ts package.json package-lock.json .github tsconfig.json tsconfig.build.json` prints 0 lines.
- 4 commits, one hunk each:
  - ff73dde4 E-1 changes line 1122;
  - 18439932 E-2 changes line 1148;
  - aaa529a9 E-3 changes line 798;
  - 18df47f7 E-4 changes compute-golden line 150.

  Each subject names its E-line and `<file>:<base call line>`, which closes CAP-138's subject gap.
- TypeScript AST, matching each call by exact title. At the base, each of the four `it` calls has no third argument and no options object. At the candidate, its only extra argument is `10_000`. Start and end lines are unchanged: E-1 1039-1122, E-2 1126-1148, E-3 774-798, E-4 137-150. Each sits in exactly one top-level `describe` with no options (1038-1123, 1125-1236, 773-824, 116-151). So the timeout belongs to the named call and no other.
- Count of `10_000` per file: policy.test.ts goes from 1 to 4, compute-golden.test.ts from 5 to 6. So 4 timeouts were added, for 4 lines that await the owner's signature. `vitest.config.ts` sets no testTimeout or hookTimeout, and no test calls `vi.setConfig`.
- git blame at the base: E-1, E-2 and E-3 last changed in 00a2d3d9, E-4 in c2e664bd.
- Line drift: each old call text sits on 1039, 1126, 774 and 137 at all 15 table heads and at f029a24e. E-4 is absent before c2b08a12.

## Reuse (b8b133bb)
All 6 sha256 values match the plan's table, both in /tmp/capdesk-cap138-runs and in /tmp/capdesk-cap139-runs/reuse:

| Artifact | sha256 prefix |
|---|---|
| base2.json | c98859a6 |
| load-base2.log | 480d3e58 |
| cand/gate.json | 02ef5979 |
| cand/load-gate.log | 0af0c6c0 |
| base1.json | 915aec10 |
| load-base1.log | b840f9f8 |

Content, recomputed by `cases.mjs`: 323 files, 8804 tests, 8804 passed, 0 pending, 0 todo, success true and 0 timeout failures in each. Load start and end match f690b370 and de7e2241. The mid sample is within 0.07, depending on which sample counts as the middle.

## c1, c2: recorded JSONs recomputed
| Run | E-1 | E-2 | E-3 | E-4 |
|---|---|---|---|---|
| alone 1-5 at base (policy 41/41, compute-golden 9/9 each) | 147 137 141 146 141 | 117 113 116 116 114 | 99 100 100 100 99 | 117 117 120 122 117 |
| CAP-138 base1 / base2 / cand (gate form) | 311 / 324 / 147 | 259 / 262 / 130 | 213 / 224 / 108 | 260 / 260 / 125 |
| CAP-139 cand gate run | 177 | 139 | 117 | 141 |

- The alone runs ran at head 53729770 with a clean status, finishing at 11:56:50Z. The first edit commit came after them, and the hang phase was at 18df47f7 from 12:06Z. The load was 0.36 to 1.52 with no foreign vitest (`phase.log`).
- `phaseA.sh`, `phaseB.sh` and `phaseC.sh` show `taskset -c 0` on every vitest, npm test, lint, typecheck and build command. The full runs also used `--maxWorkers=1` and `timeout -s KILL 5400`.

## Hosted: 41 job logs fetched fresh with `gh api --allow-escape-sequences .../actions/jobs/<id>/logs`
- Coverage: the 15 macOS and 14 Ubuntu legs of the ticket's table, both legs of run 48970410030, and the 8 Node 24 and Node 26 legs of 47398530766 and 47337015073, which are older than the table.
- `gh run list --branch main`: there is no run after 48970410030.
- Parser: the CAP-138 parser, which skips `(node:` warning lines. Parsed case rows plus 323 file lines equal the raw count of lines ending in `ms`. Macs: 1347 + 323 = 1670 (48970410030), 1760 + 323 = 2083 (48891722946), 1835 + 323 = 2158 (48862680404). Ubuntus: 816 + 323 = 1139 and 462 + 323 = 785.
- **All 120 cells of the ticket's duration table, both legs and all 4 cases, equal my extraction exactly**, including "-", "n/r" and "abs".
- Run 48970410030 (f029a24e, success):
  - macOS job 150619686265: E-1 980, E-2 867, E-3 748, E-4 930. 323/8804, vitest 1307.06 s, 0 TestTimeoutError.
  - Ubuntu job 150619686024: 600, 507, 460, 606. 323/8804, 2272.10 s, 0 TestTimeoutError.
  - Both equal b546a052.
- macOS vitest time is 2644.66 s in 48891722946 and 2836.46 s in 48862680404, as the ticket says.
- On the 8 older legs, the four cases peak at 2033 ms (E-2, 47398530766, Node 26, macOS). So none of the four reached 2500 ms in any hosted run before the table either.

## c2: T sums (CAP-112 c3: max(4 x alone, 2 x under load), up to the next 5000, 10000 to 60000)
| E | Alone max | Local gate max | Hosted max (run) | 4 x alone | 2 x load | T |
|---|---|---|---|---|---|---|
| E-1 | 147 | 324 | 3005 (48891722946 macOS) | 588 | 6010 | 10000 |
| E-2 | 117 | 262 | 3071 (48891722946 macOS) | 468 | 6142 | 10000 |
| E-3 | 100 | 224 | 2858 (48862680404 macOS) | 400 | 5716 | 10000 |
| E-4 | 122 | 260 | 2514 (48862680404 macOS) | 488 | 5028 | 10000 |

Run 48970410030 is at most 980 ms, and no Ubuntu leg is above 1562 ms, so no maximum moves. T = 10_000 for each line, as committed.

## c4: candidate artifacts (/tmp/capdesk-cap139-runs/cand, read)
- `gate.log`: 323 passed (323), 8804 passed (8804), 2295.77 s. `gate.json`: 0 pending, 0 todo, so N = 0. The guard text "the test run reported skipped or todo tests" appears in none of gate.log, gate.err, npmtest.log or npmtest.err. `gate.skipreg.log` reads "No findings." The phase log records skipreg_rc=0.
- 0 TestTimeoutError lines in gate.log and npmtest.log.
- `npmtest.log`: 323/8804, 2236.29 s. All files show 98.69 % line coverage.
- lint, typecheck and build each logged rc=0, with no output beyond the npm banner.
- The candidate gate load samples were 1.17 at the start, 3.15 at the end and 4.64 at the peak. A foreign vitest overlapped part of the run (b546a052).
- The base counts are reused from CAP-138's candidate run, the same code tree: 323/8804, N 0.

## QE runs (lock held 13:50:48Z to 13:51:58Z)
- Preflight: lock absent, no stop notice, 0 foreign vitest, load 0.18, Tctl 33.9 °C.
- Script: `qe-runs.sh`, with `mkdir` lock, owner file and EXIT trap.
- Each command was `taskset -c 0 timeout -s KILL 5400 node --max-old-space-size=4096 node_modules/vitest/vitest.mjs run <file> --reporter=default --reporter=json --outputFile=<qe139/runs>/...`. No full suite ran.

| Run | Result | E times (ms) | Wall |
|---|---|---|---|
| candidate `test/cli/policy.test.ts` (worktree, unedited) | 41/41 | E-1 136, E-2 112, E-3 100 | 5 s |
| candidate `test/cli/compute-golden.test.ts` | 9/9 | E-4 124 | 9 s |
| hang, scratch `git archive` of 18df47f7 (worktree untouched; diff in `runs/hang-edit.diff`), `await new Promise(() => {});` first in E-1, E-2 and E-3, policy.test.ts unfiltered | rc 1, 3 failed, 38 passed | E-1 10002, E-2 10006, E-3 10011, each `TestTimeoutError: Test timed out in 10000ms.` | 35 s |
| hang, same edit in E-4, compute-golden.test.ts unfiltered | rc 1, 1 failed, 8 passed | E-4 10009, `TestTimeoutError: Test timed out in 10000ms.` | 20 s |

- Peak Tctl was 65.4 °C.
- After the runs: worktree status clean at 18df47f7, scratch tree removed, lock released, `pgrep -af 'vitest|loadavg'` empty.

## Survey (AST join; template and `.each` titles matched by pattern; options passed as an identifier read)
- Light rows at 2500 ms or more, joined to source at the base 53729770 (test tree equal to 0449d6ff's):

  | Run | macOS rows | Undeclared on macOS | Ubuntu rows | Undeclared on Ubuntu |
  |---|---|---|---|---|
  | 48891722946 | 87 | 2: policy.test.ts:1039 (3005) and :1126 (3071) | 46 | 0 |
  | 48862680404 | 99 | 2: policy.test.ts:774 (2858) and compute-golden.test.ts:137 (2514) | 64 | 0 |
  | 48970410030 | 48 | 0 | 61 | 0 |
  | 48658231538 | 52 | 0 | 62 | 0 |
  | 48407933820 | 78 | 0 | 59 | 0 |
  | 48383898881 | 87 | 0 | 49 | 0 |

  All of these rows joined, and the counts equal the ticket's and b546a052's.
- At the candidate: 0 undeclared on all 12 legs.
- R-139-1 band, undeclared at 2000 to 2500 ms:
  - 48891722946 macOS: cap008-doctor-qe2:198 2451, doctor:164 2419, unknowns:71 2358, cap015-qe2:233 2174, policy:1013 2020, policy:912 2006.
  - 48862680404 macOS: the 8 calls the ticket names.
  - 48407933820: cap015-qe2:233 at 2491.

  All as the ticket says.
- New: 48970410030 has 0 undeclared light cases at 2000 ms or more on either leg.
