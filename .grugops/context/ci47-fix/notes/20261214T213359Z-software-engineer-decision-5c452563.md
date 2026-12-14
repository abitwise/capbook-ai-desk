---
id: 20261214T213359Z-software-engineer-decision-5c452563
kind: decision
by: software-engineer
at: 2026-12-14T21:33:59.553Z
verified_by: 
confidence: high
refs:
  - CAP-133
  - CAP-128
  - CAP-112
  - ci run 49354768609
supersedes: 
seal: sha256:170e966694336f9cd726712405316a23469b89c3103e2fe092c6a71892b8a116
---

**ci47-fix diagnosis and fix (software-engineer, senior).** Branch `grugops/ticket-to-pr-CI47` at 56491ec7, worktree /tmp/capdesk-ci47, cut from local main d816f7c8. Test-only, 4 files, no src change.

**1. CAP-133 GC-reachability tests: the test depends on V8 timing. No src retention.**
- Heap snapshot at a failing head read (Node 26.15.0, coverage on), retainer path: `(GC roots) -> (Handle scope) -> closure by -> context -> entries (Array) -> TrackedEntry`. `by` is the per-key indexer closure inside `indexMaster` (`src/core/positions/import.ts:101`). Its context chains to `indexMaster`'s `entries` parameter, and it does not hold readMaster's result object. That matches the CI shape exactly: `{ master: 0, entries: 1 }`, and 1200 in the QE file.
- A Handle-scope root on a hot closure is a pending V8 background compile job (Maglev/TurboFan, OSR included). The job holds the function it compiles until the main thread installs the code. On a loaded hosted runner the job is still pending at planScoped's head read. On a quiet local core it has already been installed. So the result depends on timing. No JS-level reference exists (frames, closures held by live objects, module scope, globals, caches).
- **Fix:** both files' `exposeGc()` now returns a function that first calls `%FinalizeOptimization()`, then `gc()`. That function waits for every concurrent compile job and installs it. It is reached the same way as `gc`: `v8.setFlagsFromString("--allow-natives-syntax")` at run time, then compiled through `vm.runInNewContext`. The query then counts only references the program holds. The call sites, markers, counts, expectations and result-equality checks are unchanged.
- **Rejected:** a src rewrite of `indexMaster` to avoid the hot closure. It is whack-a-mole against the JIT: any hot closure over master data reopens it, and the scope is not a src defect. A runtime `--no-concurrent-recompilation` has no effect, because the dispatchers are fixed at isolate start (checked with `--trace-opt`). A vitest project with execArgv would be a vitest.config.ts change, which is out of scope under CAP-133 criterion 3 for other files.
- **Risk (extends R-133-1):** `%FinalizeOptimization` is a V8 test-only runtime function. If a later Node drops it, `exposeGc` throws a SyntaxError at collection. The file then fails loudly and closed, never passes silently.

**2. cap128 macOS timeouts: the CAP-112 rule.** The CAP-112 survey (`scripts/survey-timeouts.mjs` parse+join, threshold 2500) on run 49354768609 macOS finds 6 undeclared calls in the two cap128 files at 50% or more of the default. The two that timed out are among them. Each gets a trailing declared timeout. T = max(4 x alone max, 2 x hosted max), rounded up to the next 5000, at least 10000.

**Not fixed here (finding for the Orchestrator/BA):** the same survey also finds 2 more UNDECLARED calls outside cap128. `test/cli/run-faults.test.ts:96` (2506 ms) and `test/core/book/cap060-gap2.test.ts:123` (3220 ms) are new ticket candidates. `doctor.test.ts:164` (2631 ms) is CAP-144 E-5, already signed and on its branch. `core/run/manifest.test.ts` is AMBIGUOUS, the known R-140-2 class (60_000).
