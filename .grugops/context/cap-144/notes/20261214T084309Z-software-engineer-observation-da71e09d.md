---
id: 20261214T084309Z-software-engineer-observation-da71e09d
kind: observation
by: software-engineer
at: 2026-12-14T08:43:09.764Z
verified_by: 
confidence: high
refs:
  - CAP-144
  - CAP-143
  - cap144-dev
  - 0bdee4f7
  - cf5ec7f3
  - 20c40909
  - 14022920
  - ADR-0001
  - gf-arch72
supersedes: 
seal: sha256:f663042e185659105de8a49e42f9635e7cf256ac0f79377dece8106828947ca7
---

# cap144-dev (software-engineer, mid): CAP-144 lock-blocked run list for the Orchestrator; Not checked

Task cap144-dev, 2026-12-14. Every run below is vitest and needs the suite lock `L=/tmp/claude-1000/-home-olger-projects-public-capbook-ai-desk/capdesk-suite.lock` (`mkdir "$L"`, write `$L/owner`, `rm -r "$L"` in an EXIT trap; at 08:42Z held by orchestrator gate-cap145 pid 3327418 since 07:47:38Z). I made none of them. Common bounds: `export PATH=/home/olger/.nvm/versions/node/v26.14.0/bin:$PATH`, `cd /tmp/capdesk-cap144`, scratch `/tmp/capdesk-cap144-runs` (create it), `pgrep -af vitest` shows nothing foreign first, load average under 4 for alone runs, every vitest under `taskset -c 0`. Record `node -v`, `uname -a` and `/proc/loadavg` at the start and end of each run.

## R1. c1, alone runs at the base (criterion 1; 25 file runs, about 4 min)
Base is f77493e4 (the worktree is on the candidate, so `git checkout --detach f77493e4` first, no stash, and `git checkout grugops/ticket-to-pr-CAP-144` after R1). For each file F in `test/cli/policy.test.ts` `test/core/compute/inputs.test.ts` `test/cli/run.test.ts` `test/cli/doctor.test.ts` `test/core/positions/cap015-qe2.test.ts`, and n in 1..5:
`taskset -c 0 timeout 300 node --max-old-space-size=4096 node_modules/vitest/vitest.mjs run F --reporter=json --outputFile=/tmp/capdesk-cap144-runs/c1/<file-stem>-n.json`
Given each JSON: all tests pass (policy 41, inputs 3, run 26, doctor 47, cap015-qe2 32) and each of E-1..E-6 present once by title (E-6: 28 rows of the `.each`). The note then holds per-call durations, the maximum per call (E-6 the largest of its 28 rows' maxima), and the load. A timeout cannot change a duration, so if the Orchestrator would rather skip the checkout, running R1 on the candidate head is equivalent, with that said in the note.

## R2. c5, hang checks at the candidate (criterion 5; 2 file runs, under 1 min each)
Back on the branch. Each with a temporary uncommitted edit, reverted with `git checkout -- <file>`, then `git status` clean; no `-t`:
- E-1: in `test/cli/policy.test.ts` insert `    await new Promise(() => {});` as the first body line of the call at 912 (new line 913). Run `taskset -c 0 timeout 300 node --max-old-space-size=4096 node_modules/vitest/vitest.mjs run test/cli/policy.test.ts --reporter=default --reporter=json --outputFile=/tmp/capdesk-cap144-runs/hang-e1.json`. Expect E-1 fails with a TestTimeoutError after 10000 ms plus or minus 2 s; the other 40 tests pass; exit 1.
- E-6: in `test/core/positions/cap015-qe2.test.ts` make the body `async ({ name, bad }) => {` with `      if (name === 'quantity "NaN"') await new Promise(() => {});` first. Same command on that file, output `hang-e6.json`. Expect only the `quantity "NaN"` row fails, after 10000 ms plus or minus 2 s; the other 27 rows and 4 other tests pass; exit 1.

## R3. c4 and c2, one gate-form run at the candidate (about 40 min)
`taskset -c 0 timeout -s KILL 5400 node --max-old-space-size=4096 node_modules/vitest/vitest.mjs run --maxWorkers=1 --coverage --coverage.reportOnFailure=true --reporter=default --reporter=./test/helpers/skip-guard.ts --reporter=json --outputFile=/tmp/capdesk-cap144-runs/gate/vitest.json`, no filter, with the 15 s `/proc/loadavg` sampler (start, middle, end) killed in the trap. Expect exit 0, 340 files, 9084 tests, 0 skipped and todo, no guard line, 0 TestTimeoutErrors, and `node tools/grugops/skip-integrity.js .grugops/test-skips.md --skip-count "$N"` exit 0 (N = 0). Base counts source: batch 46 gate at 633230d0, 340/9084, de47744d (and hosted 49172645409). Record the six calls' durations from the JSON. c2 reuses b46r1 and b46r2 per 14022920 and cf5ec7f3 (not yet re-hashed: sha256 86479f92... and 4cbfb971... in cf5ec7f3).

## R4. c4, `npm test` at the candidate (about 40 min)
`taskset -c 0 timeout -s KILL 5400 npm test -- --maxWorkers=1`. Expect exit 0 and the same counts.

R3 and R4 can share one lock hold with R1 and R2 (about 90 min in all), in the order R1, R2, R3, R4. Totals: 25 + 2 file runs, 2 full runs. After R1..R3 the T sum (T3) is worked: expected 10_000 for all six unless an alone maximum is over 2500 ms.

## Already done, no lock
prettier --check and eslint on the 5 files, `npm run typecheck`, `npm run lint`, `npm run build`: all exit 0 (artifact note, same context).

Not checked: no test ran, so no alone time, hang behaviour, count or T sum exists yet; the b46r1/b46r2 hashes and the 49172645409 macOS E-6 maximum (1496 ms per 0063b480) are quoted from the Tech Lead's note, not re-read. The fold's owner signature on E-6 and R-143-1 is open.
