---
id: 20261214T213359Z-software-engineer-observation-fdd31d51
kind: observation
by: software-engineer
at: 2026-12-14T21:33:59.595Z
verified_by: 
confidence: high
refs:
  - CAP-133
  - CAP-128
  - CAP-112
  - ci run 49354768609
supersedes: 
seal: sha256:bf9a22e5ebe1f99ce641e37b7b94b98a647771b02a7663b83dec4642ba648c51
---

**ci47-fix evidence: commands as run, results as seen.**
- CI facts (run 49354768609, `gh run view --log`): node v26.15.0 (`check-latest`, 26.x) on both legs. Ubuntu image ubuntu-26.04 20261129.15.1. `npm test` = `vitest run --coverage` with the config's default parallelism. Ubuntu duration 1813.91 s, macOS 2800.61 s. Local node is v26.14.0.
- Repro attempts on Node 26.14, all 4/4 passing: cap133 files alone under `taskset -c 0,1` with `--coverage` (3 runs); with execArgv `--stress-maglev`, `--always-sparkplug`, `--no-maglev`, `--jitless` and `--conservative-stack-scanning` (scratch config, not committed); `--no-maglev --concurrent-recompilation-delay=5000` with low TurboFan thresholds; 3 `yes` CPU hogs on the same 2 cores.
- **Repro on Node 26.15.0** (official tarball in the scratchpad, SHASUMS256 OK, used by path, nvm not touched): both cap133 files, `--coverage`, `taskset -c 0,1`, 10 fresh runs at base d816f7c8. **3 of 40 cases failed with the CI messages**: `{master:0,entries:1}` twice and `[1200]` once. A scratch loop probe (40 armed dry runs per worker, coverage) saw 2 of 200 non-zero samples.
- Heap snapshot (`v8.writeHeapSnapshot` at the first non-zero count, scratch probe) and a BFS over strong edges from the root: `(GC roots) -element:11-> (Handle scope) -internal-> closure by -context-> system/Context -context:entries-> Array -element-> TrackedEntry`.
- Runtime `v8.setFlagsFromString("--no-concurrent-recompilation")` has no effect: `--trace-opt` still shows `ConcurrencyMode::kConcurrent`. `%FinalizeOptimization` and `%WaitForBackgroundOptimization` resolve after a run-time `--allow-natives-syntax` on 26.15.
- **After the fix, on 26.15 with coverage, `taskset -c 0,1`: 20 fresh runs, 80/80 passed** (base: 3/40 failed). On 26.14 with `taskset -c 0`, no coverage: 5 runs, 20/20 passed. Mutations at the fix: (a) globalThis, (c) module-scope entries and (h) a live local across planScoped each fail both files. (d) a `[...entries]` copy fails the QE file only, the known G-1 shape.
- CAP-112 survey: `scripts/survey-timeouts.mjs parse` on the job logs (`gh api --allow-escape-sequences`, macOS job 151885476109, Ubuntu job 151885475450). **The count check MISMATCHES on both legs** (exit 1). The unplaced lines are a multi-line title ending "to that date, doctor is clean", not a cap128 or cap133 row. `join --threshold 2500`: macOS has 109 light rows, ok 84, UNDECLARED 24 (6 calls in cap128 plus doctor:164, run-faults:96 and cap060-gap2:123), AMBIGUOUS 1 (manifest). Ubuntu: 0 UNDECLARED.
- Alone times: both cap128 files 3 times each under `taskset -c 0`, node 26.14, json reporter. After the edit: cap128-qe 50/50 in 29.10 s, cap128-repeated-id 26/26 in 15.78 s. Hang check (a temporary `await new Promise(() => {})`, reverted): E-3 row timed out at 15041 ms (T 15000), E-5 at 10009 ms (T 10000).
- Gates at 56491ec7: `npm run lint` 0, `npm run typecheck` 0, `npm run build` 0, prettier clean on all 4 files, `test/build/heavy-files.test.ts` 4/4.
- Not checked: full suite, gate form and `npm test` (the suite lock belongs to the Orchestrator's queue), macOS (no local mac), and hosted CI with the fix. Whether a future Node 26.x removes `%FinalizeOptimization` is UNKNOWN - verify. If it does, the files fail closed with a SyntaxError.
