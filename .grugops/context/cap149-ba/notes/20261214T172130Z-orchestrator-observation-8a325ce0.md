---
id: 20261214T172130Z-orchestrator-observation-8a325ce0
kind: observation
by: orchestrator
at: 2026-12-14T17:21:30Z
verified_by: 
confidence: high
refs:
  - AGENTS.md
  - vitest.config.ts
  - package.json
  - gate.sh
  - e9017e94
supersedes: 
seal: sha256:3ef2e0e50c293601b87016b522676ffa580b7dc837f318c75e169d350795a061
---

Owner request, chat 2026-12-14, verbatim: "so let's optimize: 1) do we have test suite that can run subset of tests? If yes then implement ; 2) No point to run twice, we could add coverage report into ordinary full run or skip it ; 3) Analyze runtime - 38 minutes, how many tests we have, how much time each takes, how to improve the speed? The tests should take few milliseconds each imho."

Measured by the Orchestrator from gate-b47r1c/vitest.json (batch 47 at eb430dec, one core, --maxWorkers=1):
- 365 files and 9396 tests. The sum of file times is 2252 s; vitest wall time is 2360 s.
- Per test: p50 1.2 ms, p90 82 ms, p99 8.1 s, max 245 s. 173 tests over 1 s account for 2022 s, which is 90% of the total.
- **Heavy project:** 18 files, 120 tests, 1826 s (81%).
- **Light project:** 347 files, 9276 tests, 426 s (about 7 min).
- The top 10 files take 74% of the time:
  - parse-work-calibration-p4b-2: 406 s
  - parse-work-calibration-p4b: 380 s
  - positions-import-heap: 274 s
  - instruments-heap: 166 s
  - parse-work-p4b-qe: 159 s
  - prices-heap: 78 s
  - positions-diff-heap: 72 s
  - parse-work-write: 52 s
  - compute-heap: 44 s
  - parse-work-calibration: 42 s

**The gate runs the full suite twice.** In the gate, the vitest gate form runs with `--coverage`, and then `npm test` runs `vitest run --coverage` again. The second run is a pure duplicate of the first.

Subsets already exist: vitest projects `light` and `heavy` (vitest.config.ts HEAVY_TEST_FILES), so `--project light` works. `vitest related` and `--changed` are also available, but they follow the import graph only. Tests that spawn dist/ as a child miss that graph.

Routing:
- cap149-ba (BA/PM) cuts the tickets.
- cap150-tl (Tech Lead) analyses the heavy files: why each is slow, and what could make them faster without losing what they guard (NFR-15, ADR-0001 heavy-child harness, parse-work calibration).
