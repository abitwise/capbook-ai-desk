---
id: 20261212T115341Z-tech-lead-decision-9c8b2b97
kind: decision
by: tech-lead
at: 2026-12-12T11:53:41.928Z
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
  - 20261212T114754Z-orchestrator-decision-df2db501
  - 20261211T233948Z-ba-pm-decision-eae329d2
  - 20261209T202225Z-tech-lead-decision-0e636550
  - 20261210T214300Z-orchestrator-decision-251cebdf
  - 20261210T230141Z-software-engineer-observation-f690b370
  - 20261209T223718Z-software-engineer-observation-de7e2241
  - 20261210T231002Z-qe-e2e-decision-02131819
  - 20261211T233151Z-orchestrator-observation-df946fbf
  - 20261211T222611Z-orchestrator-observation-6ea716ee
  - ci-run:48891722946
  - ci-run:48862680404
  - ci-run:48970410030
  - memory-bank/plans/tickets/CAP-139.md
supersedes: 
seal: sha256:7eca598a90eb3674fb52784f6377eb8291edb07032e3c1e0ca328f18e91074a8
---

# Tech Lead (cap139-tl): CAP-139 scored and planned. Mid (grugops-software-engineer-mid), sum 3, XS. Base local main 6b9d6a58; no line drift; expected T 10_000 for E-1 to E-4; 2 local full-suite runs, 0 at the base

Tech Lead, task cap139-tl, 2026-12-12. Read directly:
- CAP-139, BA/PM eae329d2 (context ci-macos-timeouts4-ba) and the owner start note df2db501 (this context);
- the CAP-138 model: this role's plan 0e636550, the go and waivers 251cebdf, engineer notes fc31278d, de7e2241 and f690b370, QE 02131819, batch 44 note 6ea716ee and hosted result df946fbf;
- AGENTS.md (local-run rules, gate form) and the complexity rubric;
- the 2 test sources at local main 6b9d6a58, `gh run list --branch main`, and the CAP-138 run JSONs still on disk.

The criteria live in the ticket and are not restated here. No Architect note exists and none is needed: this is the CAP-135/137/138 pattern (F2 0). I made no test run.

## Base: local main 6b9d6a58 (checked)
- `git diff 36ccca3a 6b9d6a58` over test, src, scripts, vitest.config.ts, tsconfig.json, package.json, package-lock.json and .github is empty. So the base is the code hosted run 48891722946 tested (323 files, 8804 tests, both legs).
- The same diff against 11d6eb11 (batch 44 gated head) and against 0850cff5 (CAP-138 candidate) is also empty, with tools and .grugops/test-skips.md added to the paths. Outside memory-bank and .grugops/context, 0850cff5 to 6b9d6a58 changes only AGENTS.md (the local-run rules text) and .grugops/queue files. No test reads either: the tests that name AGENTS.md write synthetic fixture content.
- policy.test.ts and compute-golden.test.ts are also unchanged from 0bb05a4d, the tree of CAP-138's base runs. Of src, config and package files, only CAP-138's 5 other test files differ there.
- If local main moves before the cut, cut from it and repeat this check.

## Line drift: none
Every call line, close line, describe range, last-change commit (git blame) and old text in the ticket's Scope matches 6b9d6a58:
- E-1: policy.test.ts 1039/1122 (00a2d3d9), describe 1038-1123.
- E-2: 1126/1148 (00a2d3d9), describe 1125-1236. Line 1234 is CAP-135's `    10_000,`.
- E-3: 774/798 (00a2d3d9), describe 773-824.
- E-4: compute-golden.test.ts 137/150 (c2e664bd), describe 116-151.

Each old text occurs once in its file. Each close is the first two-space `  });` after its call. Each describe is top-level with no options and closes `});`, so nothing inherits a timeout. vitest.config.ts sets no testTimeout or hookTimeout. compute-golden.test.ts already closes 5 calls with `  }, 10_000);` (lines 79, 113, 164, 185, 197; CAP-135), the same form as here.

## Hosted inputs
- `gh run list --branch main` at 11:51Z: run **48970410030** on f029a24e (the owner's push of 2026-12-12) is `in_progress`. Its code tree equals the base, so it is a later hosted run on main, an input to criterion 2 once it finishes (R-139-3).
- Every completed run after it is already in the ticket's table (48891722946 newest).

## Sizing inputs (CAP-112 criterion 3), data in hand
- Hosted macOS max (ms): E-1 3005, E-2 3071, E-3 2858, E-4 2514. 2 x hosted: 6010, 6142, 5716, 5028, which all round up to 10000.
- Local single-worker gate-form times already recorded on a code-identical tree for these two files. I read them from the JSONs; no run was made. Values are base1 / base2 / CAP-138 cand, in ms:
  - E-1 311 / 324 / 147
  - E-2 259 / 262 / 130
  - E-3 213 / 224 / 108
  - E-4 260 / 260 / 125
  - All passed, 323 files and 8804 tests in each.
- Local max 324 ms, 2 x = 648. The local term is about a tenth of the hosted term.
- T rises to 15_000 for a call only if:
  - its alone max is over 2500 ms (4 x over 10000); or
  - a max under load is over 5000 ms.
- In-suite single-worker times of 108 to 324 ms put both far away. Expected T is 10_000 for all four. The engineer works the sum from the data and does not assume the result.

## Score
- **F1 0:** 2 test files (test/cli/policy.test.ts, test/cli/compute-golden.test.ts).
- **F2 0:** each file, call, close, old text, form and the T rule are named. The test cases are the ticket's criteria.
- **F3 2:** test integrity. 4 existing-test edits under ADR-0001 gf-arch72.
- **F4 0:** same shape as compute-golden.test.ts:79 (CAP-135 E-8, `  }, 10_000);`) and CAP-138's b945d708.
- **F5 1:** 4 existing tests in one layer (test/cli child-CLI tests), checked by alone runs, gate-form runs and a hang check. No new test or fixture. CAP-137 scored the same span 1 (f7a55db3).
- **F6 0:** test files only. `git diff -- src` stays empty.
- **Sum 3. Level mid, adapter grugops-software-engineer-mid.** Rule 4 fired (sum 0-3 with F3 not 0 gives mid) and rule 7 fired (F3 2: at least mid).

## Local runs, heat-minimised (owner df2db501: AGENTS.md limits unchanged, keep full runs to the minimum)
**Planned local full-suite runs: 2, both at the candidate, 0 at the base.**

1. **One candidate gate-form run (c4 candidate; also a local gate-form run for c2).** Nothing else runs the candidate tree through the gate locally. It is the AGENTS.md gate's own run and the only local proof that the counts stay 323/8804 with N 0 after the edit.
2. **One `npm test -- --maxWorkers=1` at the candidate (c4).** Kept because both c4 and the AGENTS.md gate rule ("`npm test` alone exits 0") ask for it. In content it repeats run 1: the same `vitest run --coverage`, the config reporters with the same skip guard, the same thresholds. Dropping it would change an owner rule, so this plan does not drop it. The Orchestrator may put that to the owner: it would save about 38 min at about 80 °C.

**Why no base run (c2's three local runs and c4's base run).**
- **No base run can change any T.**
  - The hosted maxima set the under-load term for all four (2 x at most 3071 = 6142, which rounds to 10000).
  - A local gate-form run moves a T only if one of the four goes over 5000 ms while its alone max stays at most 2500 ms. That is a gate-to-alone ratio over 2.
  - Under `--maxWorkers=1` pinned to one core, a light case runs with no other test file beside it. CAP-138's 10 cases showed a ratio of at most 1.42 (de7e2241 against fc31278d), and these four ran 108 to 324 ms in-suite.
  - The alone runs (c1) are single-file and cheap, and they catch any alone max over 2500 ms.
- **c2's three runs already exist.** The criterion asks for at least 3 local gate-form runs with the 1-minute load at start, middle and end. It does not ask for new runs, or runs at this base. Each of these ran on a tree where both files, src, config and package files equal the base:
  - **CAP-138 base2** at 0bb05a4d: `--maxWorkers=1`, load 1.42 / 1.29 / 1.37 (de7e2241). The two files ran at 22:20-22:21Z, after the CPU-0 pin at about 21:58Z, so they ran pinned. I inferred that from the file startTime in base2.json and the pin time in de7e2241.
  - **CAP-138 cand** at 0850cff5: the full one-core form, load 0.54 / 2.67 / 2.32 (f690b370).
  - **This ticket's candidate gate run** (run 1 above). A trailing timeout on a passing case does not change its duration.
  - CAP-138 base1 (unpinned, load 1.96 / 1.20 / 1.45) is a fourth, recorded but not counted for the one-core form.
- **c4's base run already exists.**
  - CAP-138 cand (0850cff5) is a gate-form run on a tree equal to this base in every path the suite reads: exit 0, 323 files, 8804 tests, N 0, no guard line, registry clean (f690b370, QE 02131819).
  - Batch 44 ran the full gate twice more on the same code tree at 11d6eb11, pinned and single-worker: 323/8804 both times (6ea716ee).
  - Hosted 48891722946 passed 323/8804 on both legs at 36ccca3a.
- **This rests on reading the criteria, not on a waiver, but it moves evidence across tickets.** The Orchestrator confirms it before dispatch, as in 251cebdf (delegation ecadf64c), and QE checks it.
  - If the Orchestrator declines, the fallback is at most 2 more full runs: one base gate-form run (c4 base, also a c2 run) and, only if the CAP-138 runs are rejected for c2 too, one more gate-form run.
  - Neither run can change a T, for the reason above.

Artifacts reused, sha256 at planning (in /tmp/capdesk-cap138-runs):

| Artifact | sha256 |
|---|---|
| gate1w/base2.json | c98859a64bb09fc8c66eed94a6fcc52dc91474418766e025deea6d8936d630bf |
| gate1w/load-base2.log | 480d3e5836deed236664a094e24597caab9ccfd96923f7874fd66bf6392ebfad |
| cand/gate.json | 02ef59794f16b7e3a2dee37939c7739179a1ba34863a13cf460d4327f65d3c81 |
| cand/load-gate.log | 0af0c6c0a8e3ce3d320f0a76f750dafd6542deb6d02263ee6f6b94f85149c09e |
| gate1w/base1.json | 915aec108cf2a41795929ab4aa4d03ebabe85a1f315ae29135980bb3ccc49a8f |
| gate1w/load-base1.log | b840f9f813890b185c491c6d3687de96c7027c8f0ee9a9544163f7adc8d401f1 |

/tmp can be cleared by a reboot. If they are gone or a hash differs, the numbers in this note and in de7e2241/f690b370 stay the record. The engineer stops and reports to the Orchestrator and does not re-run the base on their own.

**Not full runs (single-file, each under `taskset -c 0`):**
- 10 alone runs for c1. In-suite the two files take about 6 s and 9 s, so expect a few minutes in total.
- 1 hang-check file run for c5.

**Outside this plan, flagged to the Orchestrator.** The integration batch gate runs twice by owner practice (8f71eed0): 2 gate-form runs plus 2 `npm test` runs, 4 more full runs, about 2.5 h for batch 44. That is the largest heat item left for this ticket. It is the owner's practice to set, not this plan's.

## Where
- Branch `grugops/ticket-to-pr-CAP-139`, worktree `/tmp/capdesk-cap139`, cut from local main at the cut (6b9d6a58 now): `git worktree add -b grugops/ticket-to-pr-CAP-139 /tmp/capdesk-cap139 <main>`.
- Scratch `/tmp/capdesk-cap139-runs`, outside the repo.
- Node v26.14.0 via `PATH=/home/olger/.nvm/versions/node/v26.14.0/bin:$PATH` in every script (the default node is below the floor). Record `node -v`, `npm -v`, `uname -a`. Run `npm ci --ignore-scripts` as in CAP-138.

## Lock and bounds (as in CAP-138, unchanged)
- Every alone, hang, gate-form and `npm test` run holds `L=/tmp/claude-1000/-home-olger-projects-public-capbook-ai-desk/capdesk-suite.lock`:
  - take it with `mkdir "$L"`;
  - write `$L/owner` (context cap-139, task, pid, start, planned end, phase);
  - release it with `rm -r "$L"` in an EXIT trap.
- If `mkdir` fails, read `$L/owner`, stop and report. There is no wait loop, and the engineer never removes another session's lock.
- At planning (11:51Z) no lock existed and `pgrep -af vitest` showed nothing.
- Before each phase, `pgrep -af vitest` shows nothing the engineer did not start.
  - Alone runs need a 1-minute load under 4 and no other vitest (c1). A foreign vitest there means stop and report, not wait.
  - During full runs a foreign vitest is recorded. Extra load only raises a time.
- Every vitest process runs under `taskset -c 0`. Full runs also use `--maxWorkers=1` and `timeout -s KILL 5400`, and take the 15 s load sampler from CAP-138, killed in the trap.
- File runs use `taskset -c 0 timeout 300 node --max-old-space-size=4096 node_modules/vitest/vitest.mjs run <file> --reporter=json --outputFile=<scratch>/...`, without coverage.
- A full run (about 37-38 min, per f690b370) is longer than the tool limit. It runs as a background script that the engineer waits on.
- At hand-back, `pgrep -af 'vitest|loadavg'` prints nothing.

## Window
One lock hold of about 85 min:
- alone runs, a few min;
- edits, no lock needed;
- hang check, under 1 min;
- the two full runs, about 75 min. The engineer may pause between them so the machine cools. No criterion depends on the gap.

The Orchestrator holds every other full-suite or gate run while the lock is held.

## Dev tasks
- **T1 Setup and base.**
  - Create the worktree and run `npm ci` under Node v26.14.0.
  - Repeat the Base check (36ccca3a and 0850cff5, the paths above). Record the 4 call and close lines and old texts.
  - Copy the 6 reused artifacts into `<scratch>/reuse/` and check the sha256 values above.
  - Read every hosted run on main finished since 48891722946 (48970410030 at least, if done), both legs, with `gh api` job logs and the CAP-138 parser, which skips `(node:<pid>) Warning:` lines. Record the 4 cases' times.
  - Stop and ask the Tech Lead on any line difference, a missing or changed artifact, or one of the four timing out on a hosted leg (true duration unknown, so the rule cannot be worked).
  - One of the four above 5000 ms is not a stop: its T is 15_000 (R-139-3).
  - Any other undeclared light case at 2500 ms or more is a finding for the Orchestrator and BA/PM (owner Q3). It is not added here.
- **T2 Alone runs at the base (c1).** Lock held, load under 4, no edit yet. Each of the 2 files runs 5 times.
  - Given each JSON, then every case passes.
  - The note records each of the 4 calls' durations per run, the max per call, the load at the start and end of each run, the Node version and the OS.
- **T3 T per call, worked through the CAP-112 criterion 3 sum.** Inputs:
  - the T2 alone max;
  - the local gate-form maxima: the 3 reused runs, plus T6's run when it ends;
  - the ticket's table;
  - every later finished hosted run (T1).

  The note shows the sum for each line, with the run each maximum came from. If a call's T would exceed 60000, it gets no timeout and comes back to the Tech Lead as a finding.
- **T4 Edits: one commit per E-line, in order E-1, E-2, E-3, E-4, trailing-argument form with the literal T (`10_000`).**
  - Each call's close `  });` becomes `  }, <T>);`. The call is found by its old text and the first two-space close after it. No line moves, so every base line number holds.
  - Commit subjects carry `<file>:<base call line>`, the gap QE noted on CAP-138:
    - `test(CAP-139): E-1 policy.test.ts:1039 timeout 10_000 (owner sign-off pending)`
    - `test(CAP-139): E-2 policy.test.ts:1126 timeout 10_000 (owner sign-off pending)`
    - `test(CAP-139): E-3 policy.test.ts:774 timeout 10_000 (owner sign-off pending)`
    - `test(CAP-139): E-4 compute-golden.test.ts:137 timeout 10_000 (owner sign-off pending)`

    Use the worked T if it differs.
  - Given `npx prettier --check` and `npx eslint` on each changed file, then both exit 0 with no reflow.
- **T5 Hang check on E-2 (c5).**
  - Make a temporary uncommitted edit: `    await new Promise(() => {});` as the first line of E-2's body (after line 1126).
  - With the lock held, run policy.test.ts alone and **unfiltered** (no `-t`): `taskset -c 0 timeout 300 node --max-old-space-size=4096 node_modules/vitest/vitest.mjs run test/cli/policy.test.ts --reporter=default --reporter=json --outputFile=<scratch>/hang.json`.
  - Given that run, then E-2 fails with a TestTimeoutError after T ms, plus or minus 2 s, and every other case of the file passes (exit 1). Running unfiltered closes the gap QE had to rerun on CAP-138.
  - Record the output, revert with `git checkout -- test/cli/policy.test.ts`, and confirm `git status` is clean.
- **T6 Candidate full runs (c4, and c2's own-ticket run).** Lock held.
  - (a) One gate-form run (AGENTS.md form with `taskset -c 0`) with the sampler.
    - It exits 0 with 323 files and 8804 tests, N = 0 and no guard line, and `node tools/grugops/skip-integrity.js .grugops/test-skips.md --skip-count "$N"` exits 0.
    - 0 TestTimeoutErrors.
    - The note records the 4 cases' durations and the load at start, middle and end.
  - (b) `taskset -c 0 timeout -s KILL 5400 npm test -- --maxWorkers=1` exits 0 with the same counts.
  - (c) `npm run lint`, `npm run typecheck` and `npm run build`, each under `taskset -c 0`. No lock needed.
- **T7 Diff checks (c3).**
  - `git diff <base> -- test` has 4 hunks, one at each E-line's close, each adding exactly one timeout.
  - `git diff -w` shows nothing else.
  - `git diff <base> -- src scripts vitest.config.ts package.json package-lock.json .github` is empty.
  - 4 timeouts are added, for 4 lines awaiting signature.
- **T8 Records and hand-back.**
  - One software-engineer observation in context cap-139, holding:
    - the c1 table;
    - the T sums;
    - the reuse record: hashes and which run counts for c2 and c4 base;
    - the final old and new text of each line;
    - the lock record and the run evidence.
  - The owner list reads "CAP-139 E-1..E-4", always with the ticket prefix.
  - Release the lock, leave no background process, and hand back to the Orchestrator.

## After dev (not engineer tasks)
- QE checks the ticket, including the reuse for c2 and c4 base.
- The owner signs each of CAP-139 E-1 to E-4 by name before merge (gf-arch72). With a partial signature, the CAP-112 Split rule drops the unsigned commits, and one commit per line makes each drop clean.
- The Orchestrator lands it. Criterion 6 is read from the first hosted run after the owner pushes. Per df2db501, the survey covers every hosted run on main since the last surveyed one.

## Dropped
- The options-object form. The trailing form is what this file pair already uses (compute-golden.test.ts:79 and others; policy.test.ts:1234 in E-2's describe).
- Timeouts at `describe` level or global, and any vitest.config.ts change (owner Q3).
- retry, skip, only and the runIf/skipIf family.
- Making any test cheaper, and any src change.
- New base gate-form runs: no T can move, and the evidence exists on a code-identical tree (above).
- A local light-case survey: the Orchestrator's hosted survey is the survey of record (6716f64b, df2db501).
- Hang checks on lines other than E-2: c5 names E-2 only.
- The R-139-1 band (40 to 50%).

## Floor
- No expect, literal, fixture, table row, loop bound, title or existing timeout changes.
- The candidate gate runs unfiltered, with 0 skipped.
- A hang still fails at T (T5).
- T is never above the rule or 60000.
- Each of CAP-139 E-1 to E-4 carries the owner's name before merge.
- The lock and the AGENTS.md bounds hold (`taskset -c 0` on every vitest run), and nothing runs in the background at hand-back.
- Synthetic data only.

## Board
CAP-139 moves from Ready to Ready for Dev. Ready goes from 2/8 to 1/8, and Ready for Dev from 0/6 to 1/6.

UNKNOWN - verify:
- the result of hosted run 48970410030 (in progress at planning);
- that the two policy/compute-golden files ran pinned in CAP-138 base2 (inferred from timestamps);
- whether the reused /tmp artifacts survive until the cut;
- whether the Orchestrator accepts the reuse for c2 and c4 base.
