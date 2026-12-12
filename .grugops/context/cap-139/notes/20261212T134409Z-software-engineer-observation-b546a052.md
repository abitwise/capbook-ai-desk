---
id: 20261212T134409Z-software-engineer-observation-b546a052
kind: observation
by: software-engineer
at: 2026-12-12T13:44:09.125Z
verified_by: 
confidence: high
refs:
  - CAP-139
  - CAP-138
  - CAP-135
  - CAP-112
  - ADR-0001
  - gf-arch72
  - NFR-13
  - EPIC-001
  - R-139-3
  - 20261212T115341Z-tech-lead-decision-9c8b2b97
  - 20261212T114754Z-orchestrator-decision-df2db501
  - 20261212T115443Z-orchestrator-decision-b8b133bb
  - 20261210T230141Z-software-engineer-observation-f690b370
  - ci-run:48970410030
  - branch:grugops/ticket-to-pr-CAP-139
  - commit:18df47f7
  - commit:ff73dde4
  - commit:18439932
  - commit:aaa529a9
  - memory-bank/plans/tickets/CAP-139.md
supersedes: 
seal: sha256:a527859220ffe7a1da5131867c1a3c899433369ec53f92b5e78b0a5f31d75ea3
---

# Software Engineer (cap139-dev): E-1 to E-4 applied at T = 10_000, one commit each; hang check, candidate gate run, `npm test`, lint, typecheck, build and diff checks all green

Software Engineer (mid), task cap139-dev, 2026-12-12. Plan: 9c8b2b97. Owner start: df2db501. Reuse accepted: b8b133bb. Branch `grugops/ticket-to-pr-CAP-139`, worktree `/tmp/capdesk-cap139`, cut from local main 53729770 (planning HEAD; `test/`, `src/`, `scripts/`, config and package files equal 36ccca3a's, 11d6eb11's and 0850cff5's: `git diff --stat` over those paths is empty). Head is now 18df47f7 (4 commits). Nothing pushed, main untouched. Node v26.14.0, npm 11.21.3, Linux 7.0.0-42-generic x86_64. `npm ci --ignore-scripts` done. Scratch `/tmp/capdesk-cap139-runs` (`phaseA.sh`, `phaseB.sh`, `phaseC.sh`, `alone/`, `cand/`, `hosted/`, `reuse/`).

## Limits kept
- Every vitest run under `taskset -c 0`. Full runs under `--maxWorkers=1` and `timeout -s KILL 5400`, one at a time, under the suite lock (`mkdir`, `owner` file, EXIT trap; owner files `owner-A.txt`, `owner-B.txt`, `owner-C.txt`). No lock was taken by anyone else. No stop notice found. Lock released after each phase; no wait loop.
- Only 2 full-suite runs, as planned: one gate-form run and `npm test -- --maxWorkers=1`. 0 base runs. No test edit beyond the four E-lines. No removed or relaxed assertion.
- Foreign vitest: 0 at each phase start except the last. A vitest from another session in another repository (the grugops project, `.../scratchpad/suite-wt`, pid 2138951, unpinned on CPUs 0-23, started about 12:28Z) overlapped the second half of the gate run and the start of `npm test` (`foreign=3` processes in the log at `npmtest start`). It is not this repo's lock, so it is recorded, not a stop. It only adds load, and both runs passed. Gate-run load peaked at 4.64.
- At hand-back no vitest, sampler or watch process of mine is running (`pgrep` checked); the lock directory is gone.

## T1 Base and reuse
- Base check at 53729770: every call line, close line and old text matches the Scope; each old text occurs once; each close is `  });`; line 1234 is `    10_000,`. No drift.
- The 6 reused artifacts were copied to `reuse/` and their sha256 values equal the plan's table, all 6:
  - gate1w/base2.json c98859a6..., gate1w/load-base2.log 480d3e58..., cand/gate.json 02ef5979..., cand/load-gate.log 0af0c6c0..., gate1w/base1.json 915aec10..., gate1w/load-base1.log b840f9f8...
  - Their content: 323 files, 8804 tests, all passed, 0 skipped, for base1, base2 and CAP-138's candidate.
- Hosted run 48970410030 (main f029a24e, same code tree), read after it finished (success, both legs, 323 files, 0 TestTimeoutError lines). macOS job 150619686265 (vitest 1307 s), Ubuntu job 150619686024 (2272 s):

| Case | macOS ms | Ubuntu ms |
|---|---|---|
| E-1 `policy.test.ts:1039` | 980 | 600 |
| E-2 `policy.test.ts:1126` | 867 | 507 |
| E-3 `policy.test.ts:774` | 748 | 460 |
| E-4 `compute-golden.test.ts:137` | 930 | 606 |

  None is near 5000 ms, so no T rises. Logs in `hosted/mac.log`, `hosted/ubu.log`.
- Order note (a deviation, harmless): the plan reads the hosted run before the edits. The run was still going, so I applied and committed the four edits at the expected T 10_000, ran the hang check, then read the run when it finished. The values above leave T at 10_000, so no commit changed.

## Criterion 1: alone runs at the base (5 per file, `taskset -c 0`, `--reporter=json`, no coverage, load under 4)
Node v26.14.0, Linux 7.0.0-42-generic. Every case passed in every run: policy.test.ts 41/41 (file 2.7 s), compute-golden.test.ts 9/9 (file 7.3 s). No foreign vitest. 1-minute load at start and end per run: policy 0.36 to 0.41, 0.50 to 0.54, 0.85 to 1.02, 1.09 to 1.08, 1.39 to 1.52; compute-golden 0.41 to 0.50, 0.54 to 0.85, 1.02 to 1.09, 1.08 to 1.39, 1.52 to 1.52 (`phase.log`).

| E | Case | run 1 / 2 / 3 / 4 / 5 (ms) | Max |
|---|---|---|---|
| E-1 | policy.test.ts:1039 | 147 / 137 / 141 / 146 / 141 | 147 |
| E-2 | policy.test.ts:1126 | 117 / 113 / 116 / 116 / 114 | 117 |
| E-3 | policy.test.ts:774 | 99 / 100 / 100 / 100 / 99 | 100 |
| E-4 | compute-golden.test.ts:137 | 117 / 117 / 120 / 122 / 117 | 122 |

## Criterion 2: T per call (CAP-112 criterion 3 sum)
T = larger of (4 x alone max) and (2 x max under load), rounded up to the next multiple of 5000, at least 10000, at most 60000.

Local gate-form, single-worker times (ms), all passing, 323 files and 8804 tests each:

| Run | Tree | Load 1-min start / mid / end (max) | E-1 | E-2 | E-3 | E-4 |
|---|---|---|---|---|---|---|
| CAP-138 base1 (unpinned, recorded, not counted for one-core) | 0bb05a4d | 1.96 / 1.20 / 1.45 (2.89) | 311 | 259 | 213 | 260 |
| CAP-138 base2 | 0bb05a4d | 1.42 / 1.29 / 1.37 (3.02) | 324 | 262 | 224 | 260 |
| CAP-138 candidate (one-core gate form) | 0850cff5 | 0.54 / 2.67 / 2.32 (3.63) | 147 | 130 | 108 | 125 |
| This ticket's candidate gate run (one-core gate form) | 18df47f7 | 1.17 / 2.57 / 3.15 (4.64; foreign vitest overlapped) | 177 | 139 | 117 | 141 |

(base2 and the CAP-138 candidate ran on trees whose two test files, `src/`, config and package files equal this base; accepted as LOW reuse by the Orchestrator, b8b133bb.)

| E | Alone max (5 runs) | Local gate max | Max under load (hosted, run) | 4 x alone | 2 x under load | T |
|---|---|---|---|---|---|---|
| E-1 | 147 | 324 | 3005 (run 1, 48891722946) | 588 | 6010 | 10_000 |
| E-2 | 117 | 262 | 3071 (run 1) | 468 | 6142 | 10_000 |
| E-3 | 100 | 224 | 2858 (run 2, 48862680404) | 400 | 5716 | 10_000 |
| E-4 | 122 | 260 | 2514 (run 2) | 488 | 5028 | 10_000 |

Hosted run 48970410030 (macOS 748 to 980 ms) is below every hosted maximum in the table. T = 10_000 for all four; none above the rule or 60000; no call goes back to the Tech Lead.

## Criterion 3: the edits (one commit per E-line)
Form: trailing argument `10_000`. Each old text occurred once; found with `apply-edit.mjs` by old text and the first `  });` after it. No line moved.

| E | Commit | File and call line | Close | Old text of the close | New text |
|---|---|---|---|---|---|
| E-1 | ff73dde4 | test/cli/policy.test.ts:1039 | 1122 | `  });` | `  }, 10_000);` |
| E-2 | 18439932 | test/cli/policy.test.ts:1126 | 1148 | `  });` | `  }, 10_000);` |
| E-3 | aaa529a9 | test/cli/policy.test.ts:774 | 798 | `  });` | `  }, 10_000);` |
| E-4 | 18df47f7 | test/cli/compute-golden.test.ts:137 | 150 | `  });` | `  }, 10_000);` |

Each subject reads `test(CAP-139): E-n <file>:<base call line> timeout 10_000 (owner sign-off pending)`. Old texts of the calls (unchanged): E-1 `it("A, B, then A: dry run and apply, one entry writing policy.yaml and state.yaml, then C as 0003", async () => {`; E-2 `it("a hand edit to policy.yaml only: show answers from the head version file", async () => {`; E-3 `it("validate with and without <file> names the instrument and the sleeve", async () => {`; E-4 `it("criterion 9: the no-cash-sleeve book equals its golden", async () => {`.

Diff checks at the candidate against base 53729770 (`git diff main HEAD`):
- `-- test`: 2 files, 4 insertions and 4 deletions; 4 hunks, at the close lines of E-3 (795), E-1 (1119), E-2 (1145) and E-4 (147).
- `git diff -w -U0 -- test`: exactly 4 removed `  });` and 4 added `  }, 10_000);`; no expect, literal, fixture, table row, loop bound, title or existing timeout changed. 4 timeouts added, for 4 lines awaiting signature.
- `git diff -- src scripts vitest.config.ts package.json package-lock.json .github`: 0 lines.
- `git diff --check`: exit 0. `npx prettier --check` and `npx eslint` on both files: exit 0, no reflow.

## Criterion 5: hang check on E-2 (done, unfiltered)
Temporary uncommitted edit `await new Promise(() => {});` as the first line of E-2's body (`hang-edit.diff`). Command: `taskset -c 0 timeout 300 node --max-old-space-size=4096 node_modules/vitest/vitest.mjs run test/cli/policy.test.ts --reporter=default --reporter=json --outputFile=hang.json` (no `-t`). Result: exit 1, 15 s wall; E-2 failed with `TestTimeoutError: Test timed out in 10000ms.` at 10011 ms (T = 10000, inside plus or minus 2 s); the other 40 cases of the file passed (40 passed, 1 failed of 41). Reverted with `git checkout -- test/cli/policy.test.ts`; `git status` clean. Output in `hang.log`, `hang.json`.

## Criterion 4: candidate gate-form run, `npm test`, lint, typecheck, build
- Gate form (AGENTS.md form with `taskset -c 0`, `--maxWorkers=1`, no filter, with the 15 s load sampler): exit 0, 323 files, 8804 tests, 8804 passed, 0 failed, N = 0 (skipped plus todo), no guard line, `node tools/grugops/skip-integrity.js .grugops/test-skips.md --skip-count 0` exit 0 ("No findings."), 0 TestTimeoutError lines. Wall 2296 s (vitest 2295.77 s). Counts equal the base (CAP-138 cand 0850cff5, same tree: 323 / 8804; hosted 48891722946 and 48970410030: 323 files). stderr (`gate.err`) holds only the YAML "Keys with collection values" Node warnings.
- `taskset -c 0 timeout -s KILL 5400 npm test -- --maxWorkers=1` (with coverage): exit 0, 323 files, 8804 passed, 2237 s (vitest 2236.29 s), the coverage threshold met (All files: 98.69 lines). Start load 3.05; a foreign vitest ran at the start (above).
- `npm run lint` exit 0, `npm run typecheck` exit 0, `npm run build` exit 0 (each under `taskset -c 0`).
- Worktree `git status` clean at the end (`dist/` and `coverage/` ignored).

## Light-case survey against declared timeouts (report item)
- **Local candidate gate run** (single-worker, not hosted macOS): AST join of every light-file case (`survey.mjs`, CAP-138's script). 8686 light assertions; 24 reached 2500 ms or more; 23 joined and all declare a timeout (call or `describe`), 1 did not join (`yaml-key-passes-linear.test.ts` L6 `.each`; read in source, trailing `60_000`). At 2000 ms or more: 31 cases, 0 undeclared, 4 unjoined `.each` rows, all read in source as declared (`yaml-key-passes-linear` L6 and L7 `60_000`, `cap129-command-listings` `120_000`). Rows in `cand/survey.tsv`, `cand/survey2000.tsv`. The 4 cases here are not in it (117 to 177 ms).
- **Hosted macOS run 48970410030** (a title-only join, so rougher than the Orchestrator's survey of record): 162 rows at 2000 ms or more; 48 light rows at 2500 ms or more: 36 joined and declared; 12 not joined (template or `.each` titles, and parse-work.test.ts:347), read in source: `cap129-command-listings` (`120_000`), `cap129-scan-parity` (`60_000`), `yaml-key-passes-linear` L6 and L7 (`60_000`), `compute.test.ts:347` `.each` (`10_000`), `parse-work.test.ts:347` (`60_000`). 0 undeclared light case at 2500 ms or more. Rows in `hosted/survey-mac.tsv`. The Orchestrator's own survey stays the record.
- The R-139-1 band (2000 to 2500 ms) was not looked at: out of scope.

## Other
- R-139-3: no hosted run after the table put any of the four above 1000 ms.
- ci run 48970410030 on f029a24e is the "later hosted run on main" for criterion 2; it changes no T.

## Owner sign-off and next steps
The owner list reads "CAP-139 E-1..E-4". Not signed: each of E-1 to E-4 is a merge item (ADR-0001 gf-arch72). A partial signature drops the unsigned commits by CAP-112's Split rule (one commit per line, so each drops cleanly). Criterion 6 needs a hosted run on pushed main (the owner pushes). The ticket moves In Development to In Review with this note (planning commit on `grugops/planning`, not fast-forwarded to main).

Not checked: criterion 6 (hosted run after the merge); the owner's signatures; a base gate-form run (reused CAP-138 runs, accepted LOW by b8b133bb); the hosted survey beyond a title-only join of run 48970410030 (the Orchestrator's survey is of record); whether the foreign vitest's overlap raised any local time (it can only raise one, and no case is near T).
