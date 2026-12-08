---
id: 20261208T202933Z-orchestrator-observation-0ff6a3a2
kind: observation
by: orchestrator
at: 2026-12-08T20:29:33.689Z
verified_by: 
confidence: high
refs:
  - CAP-131
  - CAP-112
  - CAP-134
  - CAP-130
  - test/cli/compute.test.ts
  - test/cli/out-of-band-read.test.ts
  - run:48105952872
supersedes: 
seal: sha256:95816940d3c0c15602ca75d00ccaddaa822e109604090dd825150f55160ab3a1
---

Hosted CI run 48105952872 on f95fa7d2 (batch 41: CAP-130, CAP-123, CAP-129, CAP-134): ubuntu-latest PASS, macos-latest FAIL, totals skipped.

macOS failures, both TestTimeoutError at vitest's 5000 ms default, no assertion failure, 8797/8799 passed:
- test/cli/compute.test.ts:267 "only EUR/USD gives FX_NEVER; USD/EUR values the row at 920.00 ..." 5096 ms (green run 48086171265 on c2b08a12: 4346 ms; ubuntu this run 754 ms, before 1115 ms).
- test/cli/out-of-band-read.test.ts:191 "each opensBook, !mutates, !diagnoses command gives the scan warning ..." 5203 ms (green run: 3486 ms; ubuntu this run 626 ms, before 931 ms).

Cause: macOS runner speed, not the batch. The whole macOS vitest run was 2948 s against 2352 s on the green run (+25%); on ubuntu both cases got faster. Neither case declares a timeout; both already ran at 70-87% of the default on macOS when green. This is the G-5 class (CAP-131) on cases CAP-131 scopes out and CAP-112's Linux survey missed (compute.test.ts slowest case 0.58 s on Linux).

Per-leg times (CAP-134 criterion 6): ubuntu job 24m25s (vitest 1427.5 s); macOS job 50m19s (vitest 2948.1 s). Under the 75-minute limit and under the 60-minute review trigger (gf-arch92).
CAP-130 criterion 9: 0 EBADENGINE lines on both legs.

Consequence: no batch-41 ticket closes on this run. Needed: a ticket declaring timeouts on light-lane cases without one whose hosted macOS time is near the default, sized by the CAP-112 rule from hosted durations; each edit needs the owner's name (ADR-0001 gf-arch72).
