---
id: 20261211T222611Z-orchestrator-observation-6ea716ee
kind: observation
by: orchestrator
at: 2026-12-11T22:26:11.295Z
verified_by: 
confidence: high
refs:
  - CAP-138
  - branch:grugops/integration-batch-44
  - 20261211T195249Z-orchestrator-decision-f8f6b9c7
supersedes: 
seal: sha256:227ca148ca223bca72c3d1869df2df9fe2f6e157d1efcc40c01518f05e6c02f8
---

# Orchestrator: integration batch 44 (CAP-138) gated twice and landed on local main

Integration batch 44 at 11d6eb11 on grugops/integration-batch-44, cut from main f1ca9ffd: CAP-138 (0850cff5) merged --no-ff, owner-accepted with E-1..E-9 signed by name (note 20261211T195249Z-orchestrator-decision-f8f6b9c7, context cap-138).
Code diff against f1ca9ffd: the nine signed timeouts (trailing 10_000) in 5 test files, 9 insertions and 8 deletions. Nothing else.
Gate run twice under the suite lock, Node 26.14.0, every process pinned to CPU 0 (taskset -c 0), full-suite runs with --maxWorkers=1 and a 5400 s kill bound (owner rulings ae6bfbfd, 9ee91abd). Each run: lint, typecheck, vitest gate form (exit 0, 323 files, 8804/8804, N = 0, no skip-guard line, 0 TestTimeoutError, coverage statements 98.16 / lines 98.69), skip-integrity, build, licence check, npm test -- --maxWorkers=1 alone (323 files, 8804/8804). Both PASS. Vitest walls 2273 s and 2295 s; npm test 2327 s and 2219 s; the batch ran 19:53 to 22:25 UTC on 2026-12-11.
Slowest case in the 5 changed files: 1172 ms and 1110 ms (doctor.test.ts criterion 28, not one of the nine).
Local main fast-forwarded to 11d6eb11. Next: owner push; then CAP-138 criterion 6 from the first hosted run (no TestTimeoutError on the nine; E-5 on macOS under 5000 ms, else R-138-3).
