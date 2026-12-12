---
id: 20261212T165253Z-orchestrator-observation-51838a75
kind: observation
by: orchestrator
at: 2026-12-12T16:52:53.458Z
verified_by: 
confidence: high
refs:
  - CAP-139
  - branch:grugops/integration-batch-45
  - 20261212T142149Z-orchestrator-decision-75d2af77
supersedes: 
seal: sha256:945e6826dbe26526ad4bcb14a79d1dba74a4b06bad5b8ef1964a844c5a965894
---

# Orchestrator: integration batch 45 (CAP-139) gated twice and landed on local main

Integration batch 45 at 55a92f4c on grugops/integration-batch-45, cut from main d18af559: CAP-139 (18df47f7) merged --no-ff, owner-accepted with E-1..E-4 signed by name (note 20261212T142149Z-orchestrator-decision-75d2af77, context cap-139).
Code diff against d18af559: the four signed timeouts (trailing 10_000) in test/cli/policy.test.ts and test/cli/compute-golden.test.ts, 4 insertions and 4 deletions. Nothing else.
Gate run twice under the suite lock, Node 26.14.0, every process pinned to CPU 0 (taskset -c 0), full-suite runs with --maxWorkers=1 and a 5400 s kill bound (owner rulings ae6bfbfd, 9ee91abd). Each run: lint, typecheck, vitest gate form (exit 0, 323 files, 8804/8804, N = 0, no skip-guard line, 0 TestTimeoutError, coverage statements 98.16 / lines 98.69), skip-integrity, build, licence check, npm test -- --maxWorkers=1 alone (323 files, 8804/8804). Both PASS. Vitest walls 2222 s and 2292 s; npm test 2207 s and 2254 s; 14:22 to 16:52 UTC on 2026-12-12.
The four cases locally: run 1 E-1 144, E-2 125, E-3 105, E-4 129 ms; run 2 153, 133, 112, 139 ms. Slowest case in the two files: compute-golden.test.ts:209 criterion 1 at 6076 and 6433 ms, which declares 120_000 (not in this ticket).
Local main fast-forwarded to 55a92f4c. Next: owner push; then the survey of every hosted run on main since 48970410030, and CAP-139 criterion 6.
