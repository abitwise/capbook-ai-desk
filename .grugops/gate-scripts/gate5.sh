#!/usr/bin/env bash
# gate5.sh: gate4 + a CI-mode light check (owner 2026-12-15 "gate script: yes"; CAP-154 F1 lesson): every test file that reads GITHUB_ACTIONS runs again with GITHUB_ACTIONS=true, one core, no coverage; non-zero exit FAILs the gate
# gate4.sh: gate3 + T2 record (tier, node -v, cold fixture cache, AGENTS.md ab3d3e92) + calibration n/bytes diff (CAP-151 G1 option a, note 2a960fd4 ctx cap151-qe)
# gate3.sh: one core (owner 2026-12-14: keep 1 core, note after 0a78bc8b); same as gate2.sh
# usage: gate3.sh <worktree> <label>   (one AGENTS.md gate under the CAP-112 suite lock)
# vs gate.sh: exits 1 on FAIL (was always 0); pins HEAD and fails if the worktree moves or is dirty;
# writes the current step to $O/status so "what is it doing" is one cat away.
set -u
# one CPU core for this script and every process it starts (owner, note 9ee91abd)
taskset -p -c 0 $$ >/dev/null || { echo "taskset failed"; exit 5; }
export PATH=/home/olger/.nvm/versions/node/v26.14.0/bin:$PATH
W=$1; LB=$2
O=/tmp/claude-1000/s/316987055407/scratchpad/b46/gate-$LB; mkdir -p "$O"
L=/tmp/claude-1000/-home-olger-projects-public-capbook-ai-desk/capdesk-suite.lock
if ! mkdir "$L" 2>/dev/null; then echo "LOCK HELD: $(cat $L/owner 2>/dev/null)"; exit 3; fi
trap 'rm -r "$L"' EXIT
printf 'context orchestrator gate %s\npid %s\nstart %s\n' "$LB" "$$" "$(date -u +%FT%TZ)" > "$L/owner"
cd "$W" || exit 4
fail=0
H0=$(git rev-parse HEAD)
[ -z "$(git status --porcelain --untracked-files=no)" ] || { echo "DIRTY worktree at start"; exit 6; }
echo "head $H0"
# T2 only for now: a tree without scripts/gate-tier.mjs is always T2 (AGENTS.md); T1 lands with CAP-154.
echo "tier T2 node $(node -v)"
FC="$O/fixture-cache"; rm -rf "$FC"; mkdir -p "$FC"; export CAPDESK_FIXTURE_CACHE_DIR="$FC"
step() { local n=$1; shift; local t0=$(date +%s); echo "$LB $n started $(date -u +%T) at $H0" > "$O/status"; "$@" > "$O/$n.log" 2>&1; local rc=$?; echo "$n rc=$rc $(( $(date +%s)-t0 ))s"; [ $rc = 0 ] || fail=1; return $rc; }
step lint npm run lint
step typecheck npm run typecheck
step vitest timeout -s KILL 5400 node --max-old-space-size=4096 node_modules/vitest/vitest.mjs run --maxWorkers=1 --coverage --coverage.reportOnFailure=true --reporter=default --reporter=./test/helpers/skip-guard.ts --reporter=json --outputFile="$O/vitest.json"
N=$(node -e 'const j=require(process.argv[1]);process.stdout.write(String(j.numPendingTests+j.numTodoTests))' "$O/vitest.json" 2>/dev/null) || N=UNKNOWN
T=$(node -e 'const j=require(process.argv[1]);process.stdout.write(j.numPassedTests+"/"+j.numTotalTests+" files "+j.testResults.length)' "$O/vitest.json" 2>/dev/null)
echo "tests $T N=$N"
node -e 'const j=require(process.argv[1]);const r=j.testResults.map(t=>[((t.endTime-t.startTime)/1000).toFixed(1),t.name.replace(process.cwd()+"/","")]).sort((a,b)=>b[0]-a[0]);require("fs").writeFileSync(process.argv[2],r.map(x=>x.join("\t")).join("\n")+"\n");console.log("file-times sum "+r.reduce((s,x)=>s+ +x[0],0).toFixed(0)+"s top10: "+r.slice(0,10).map(x=>x[1].split("/").pop()+" "+x[0]).join(", "))' "$O/vitest.json" "$O/file-times.tsv" 2>/dev/null || echo "file-times UNKNOWN - verify"; [ "$N" = 0 ] || fail=1
grep -q "a skipped test is a failure (owner ruling R5)" "$O/vitest.log" && { echo "guard line present"; fail=1; }
step skipreg node tools/grugops/skip-integrity.js .grugops/test-skips.md --skip-count "$N"
step build npm run build
step licences node scripts/check-licences.mjs
# npm test repeats the vitest step: skipped by default (owner 2026-12-14, "skip npm test now"; CAP-149 wording signed). SINGLE_RUN=0 brings it back.
[ "${SINGLE_RUN:-1}" = 1 ] || step npmtest env NODE_OPTIONS=--max-old-space-size=4096 timeout -s KILL 5400 npm test -- --maxWorkers=1
grep -E "All files" "$O/vitest.log" | head -1
echo "fixture-cache entries after run: $(find "$FC" -type f | wc -l) (cold start)"
# calibration n/bytes lines vs the reference (CAP-103/CAP-094); a change FAILs until the reference is re-based by the Orchestrator
CR=/tmp/claude-1000/s/316987055407/scratchpad/b46/calib-ref/calib.txt
grep -oE '[^│]*n [0-9]+, [0-9]+ bytes' "$O/vitest.log" | sed -E 's/^.*(CAP-[0-9]+)/\1/' | sort -u > "$O/calib.txt"
if [ ! -s "$O/calib.txt" ]; then echo "calib lines 0 (UNKNOWN - verify)"; fail=1
elif diff "$CR" "$O/calib.txt" > "$O/calib.diff"; then echo "calib $(wc -l < "$O/calib.txt") lines identical to reference"
else echo "CALIB DRIFT vs reference: see $O/calib.diff"; fail=1; fi
CIF=$(git ls-files 'test/*.test.ts' | xargs -r grep -l GITHUB_ACTIONS 2>/dev/null | sort | tr '\n' ' ')
echo "cimode files: ${CIF:-none}"
if [ -n "$CIF" ]; then step cimode env GITHUB_ACTIONS=true timeout -s KILL 900 node --max-old-space-size=4096 node_modules/vitest/vitest.mjs run $CIF --maxWorkers=1 --reporter=default; grep -E "Test Files|Tests " "$O/cimode.log" | sed 's/^/cimode /'; fi
H1=$(git rev-parse HEAD); [ "$H1" = "$H0" ] || { echo "HEAD MOVED during gate: $H0 -> $H1"; fail=1; }
[ -z "$(git status --porcelain --untracked-files=no)" ] || { echo "worktree changed during gate"; fail=1; }
echo "$LB done $(date -u +%T) fail=$fail" > "$O/status"
[ $fail = 0 ] && echo "GATE $LB PASS" || echo "GATE $LB FAIL"
exit $fail
