---
id: 20261214T215800Z-orchestrator-decision-05d253f8
kind: decision
by: orchestrator
at: 2026-12-14T21:58:00Z
verified_by: 
confidence: high
refs:
  - grugops/ticket-to-pr-CI47
  - 56964ba6
  - CAP-133
  - CAP-128
supersedes: 
seal: sha256:a006dc8fd2c0c117d2f8e31a19b80b4b611df1b76e611dea9ef8f11ad02044a3
---

Route QE on the CI47 test-only fix at 56964ba6 (context ci47-fix notes 5c452563, fdd31d51, c7e3c48a, ffd71ccf). Break it: (1) confirm the drained-gc exposeGc still detects real master/entry retention (mutations a, c, d, h plus any new one QE devises); (2) confirm the cap128 timeouts follow the CAP-112 rule from the measured times and hide no hang; (3) check the %FinalizeOptimization path fails loudly, not silently, when the native is unavailable; (4) trial merge onto local main. Single-file runs only, taskset -c 0; the suite lock is held by the gate queue.
