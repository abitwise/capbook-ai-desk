---
id: 20261215T074500Z-orchestrator-decision-56050bbc
kind: decision
by: orchestrator
at: 2026-12-15T07:45:00Z
verified_by: 
confidence: high
refs:
  - CAP-090
  - CAP-091
  - c06023dc
  - 58d2da61
  - fac2c8d9
  - c7e3c48a
supersedes: 
seal: sha256:dbc5c581e753a246bff1730e95098413ee7f9f4ffa51d6ef784ddb1273842e86
---

Owner signature recorded, verbatim: "CI47 E-1..E-9 signed – Olger; CAP-090 accept – Olger" (2026-12-15).

- The CI47 edits to existing tests, E-1..E-9 (note c7e3c48a, ctx ci47-fix), are signed. qe-CI47 at c06023dc (QE PASS_WITH_GAPS; G-1 closed by a control test; G-2 and G-3 LOW accepted) may merge.
- CAP-090 is accepted in UAT (pack memory-bank/plans/uat/UAT-CAP-090.md). qe-CAP-090 at fac2c8d9 may merge.
- Integration batch 49 = local main + grugops/qe-CI47 c06023dc + grugops/qe-CAP-091 58d2da61 (accepted earlier, "CAP-091 accept – Olger") + grugops/qe-CAP-090 fac2c8d9. It gets one T2 gate (gate4: cold fixture cache, calibration diff) at the batch tip, queued after the CAP-154 PR-3 driver frees the suite lock. On PASS, local main fast-forwards to the batch tip. The owner pushes. Green hosted CI on both legs moves batch 47/48/49 tickets to Done. G-2 follow-up: check that 2× the hosted real time is at most T for E-3, E-5 and E-8.
