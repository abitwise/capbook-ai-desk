---
id: 20261214T082322Z-orchestrator-decision-c89fa408
kind: decision
by: orchestrator
at: 2026-12-14T08:23:22Z
verified_by: 
confidence: high
refs:
  - CAP-083
  - cap083-qe2
  - 9214c81f
  - S83-1
supersedes: 
seal: sha256:5a5253681c5b1a058386b0baf915e47b744afe8ce3650756b37cb202edade42f
---

cap083-sec PASS_WITH_RISKS (9214c81f, 305de6cb). S83-2 and S83-3 INFO noted. S83-1 LOW (reverse order - `<a>`'s listing fails, then `<b>`'s read stops - has no committed test): rather than accept it untested, I take Security's recommendation and route cap083-qe2 -> grugops-qe-e2e before UAT: add the two reverse-order cases (Security's probe: base 201, candidate 202; and the 250+250 bound probe: base 401, candidate 402 if cheap enough single-file) to test/cli/cap083-qe.test.ts on grugops/qe-CAP-083 (from b63492f0), with a seam that fails only the 3rd listing; show red at base f71365a0 and green at the candidate. Compliance: no new data in output, CAP-062 C5 placement unchanged - no Compliance hand-off. Single-file vitest under taskset -c 0 only; do not take the suite lock. CAP-083 stays Ready for UAT; UAT is routed after this. No E-line (QE file is new to this ticket). Board line; stage only your own files; leave queue files from `claim.js done cap083-qe2` to the Orchestrator.
