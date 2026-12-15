---
id: 20261214T231515Z-qe-e2e-observation-b4bce559
kind: observation
by: qe-e2e
at: 2026-12-14T23:15:15.523Z
verified_by: 
confidence: high
refs:
  - CAP-154
  - ADR-0035
  - 97cda017
  - 7ea2a147
supersedes: 
seal: sha256:c9ea6d8687948f10858e73d0a9e6cbea21b348bad4462d0d4aaaea1010b7865e
---

CAP-154 PR-3: the exact commands. **NOT RUN by QE.** The suite lock is held by the Orchestrator's gate queue until about 03:00Z. These are measurement runs, not gates (OI-1 is unsigned). They follow AGENTS.md lines 83 to 85 and 94 to 98: `taskset -c 0`, one worker, the 5400 s kill bound and the suite lock. Run them on the fixed head, after F1 (verdict note) is fixed. `<H>` below is that head with the QE file merged in. Today it would be 7ea2a147.

Setup, in a throwaway worktree (never git stash):
```
cd /home/olger/projects/public/capbook-ai-desk
git worktree add --detach /tmp/capdesk-cap154-pr3 <H> && cd /tmp/capdesk-cap154-pr3 && taskset -c 0 npm ci
SC=/tmp/claude-1000/s/316987055407/scratchpad/pr3; mkdir -p $SC
L=/tmp/claude-1000/-home-olger-projects-public-capbook-ai-desk/capdesk-suite.lock
mkdir "$L" || { cat "$L/owner"; exit 1; }      # on failure: stop and report; no wait loop
echo "cap154 PR-3 $(date -u +%FT%TZ)" > "$L/owner"; trap 'rm -rf "$L"' EXIT
RUN() { /usr/bin/time -f 'wall %e s' taskset -c 0 timeout -s KILL 5400 node --max-old-space-size=4096 node_modules/vitest/vitest.mjs run --maxWorkers=1 --coverage --coverage.reportOnFailure=true --reporter=default --reporter=./test/helpers/skip-guard.ts --reporter=json --outputFile=$1/vitest.json > $1/run.log 2>&1; echo "vitest exit=$?" | tee -a $1/run.log; }
NCOUNT() { node -e 'const j=require(process.argv[1]);process.stdout.write(String(j.numPendingTests+j.numTodoTests))' $1/vitest.json; }
```
(a) **T1, trigger not fired** (criteria 1 and 4). The ticket diff against main fires the fixed triggers (vitest.config.ts and gate-tier.mjs), so the base is the ticket head and HEAD is one docs-only commit on top. This stands in for a later ticket after CAP-154 merges:
```
echo "pr3" >> docs/pr3-probe.md && git add docs/pr3-probe.md && git -c user.name=qe -c user.email=qe@example.invalid commit -qm "pr3 docs-only"
mkdir -p $SC/t1q && node scripts/gate-tier.mjs --base <H> > $SC/t1q/tier.json && X=$(node scripts/gate-tier.mjs --base <H> --exclude-list)   # expect all 5 in X
env -u GITHUB_ACTIONS CAPDESK_T1_EXCLUDE="$X" CAPDESK_FIXTURE_CACHE_DIR="$HOME/.cache/capdesk-test-fixtures" bash -c "$(declare -f RUN); RUN $SC/t1q"
N=$(NCOUNT $SC/t1q); node tools/grugops/skip-integrity.js .grugops/test-skips.md --skip-count "$N"; echo "registry exit=$?"
```
(b) **T1, trigger fired.** It adds a harmless comment to yaml.ts, which is a closure member of all 5:
```
echo "// pr3 trigger" >> src/core/model/yaml.ts && git commit -qam "pr3 trigger"
mkdir -p $SC/t1f && node scripts/gate-tier.mjs --base <H> > $SC/t1f/tier.json && X=$(node scripts/gate-tier.mjs --base <H> --exclude-list)   # expect empty
env -u GITHUB_ACTIONS CAPDESK_T1_EXCLUDE="$X" CAPDESK_FIXTURE_CACHE_DIR="$HOME/.cache/capdesk-test-fixtures" bash -c "$(declare -f RUN); RUN $SC/t1f"
```
(c) **T2, cold** (criterion 6). Reset to the ticket head first:
```
git checkout -q --detach <H> && mkdir -p $SC/t2 && mkdir $SC/t2/fixture-cache && ls -A $SC/t2/fixture-cache | wc -l   # record 0
env -u CAPDESK_T1_EXCLUDE -u GITHUB_ACTIONS CAPDESK_FIXTURE_CACHE_DIR=$SC/t2/fixture-cache bash -c "$(declare -f RUN); RUN $SC/t2"
```
Record for each run, per AGENTS line 98:
- the tier, `node -v`, the wall time, the file and test counts, and the per-file times from vitest.json;
- N, the registry exit, and the `All files` Lines figure;
- the fixture-cache hit, miss, corrupt and store-failed counts. These are inert until CAP-153 merges.

Expected counts, from QE's lists:
- T2 and the fired T1 run 379 files at 97cda017, plus gate-tier-qe at <H>, so 380;
- the quiet T1 runs 5 fewer files.
For T1, check that every HEAVY_TEST_FILES entry not in X appears in vitest.json.

(d) **Criterion 10's red runs.** Each mutant is applied in this throwaway worktree, then restored with `git checkout -- <file>`.
- M-c10a: in `src/core/model/yaml.ts` line 82, `PARSE_WORK_MAX = 144179200` becomes `288358400`. The selector runs all 5, and T1 must go red on the calibration set.
- M-c10b: a behavioural change in `src/core/positions/version.ts` `parseVersion`. The selector runs exactly p4b and p4b-children, as S06 already shows; T1 must go red there.
- M-c10c: an NFR-15 command-path mutant under `src/cli/`. The selector excludes all 5, as S03 shows; T1 must go red in a non-gated heavy file.
Each mutant must also be red at base under the full run. The selector half of all three is already verified (S03, S04 and S06 in the runs note). The vitest half needs the lock.
