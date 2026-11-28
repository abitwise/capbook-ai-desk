---
id: 20261128T222956Z-orchestrator-decision-290bfa30
kind: decision
by: orchestrator
at: 2026-11-28T22:29:56.610Z
verified_by: 
confidence: high
refs:
  - CAP-057
  - src/core/book/input-file.ts
supersedes: 
seal: sha256:5363bb330e8da66af471886f46c7aab051dbd8f2b6206f319cc40918a87eef10
---

Routing decision (Orchestrator), 2026-11-28: Security/NFR returned PASS_WITH_RISKS for CAP-057 at 94d6f99 (20261128T222914Z-security-nfr-observation-d3ebd84f; risks in 20261128T222919Z-security-nfr-decision-43608123) and recommends fix F1 (medium) in this PR: the returned Buffer is a subarray of a 1 MiB+1 allocUnsafe buffer, so bytes.buffer can expose an earlier input file (measured). Decision: fix F1 now rather than carry accepted risk R1, because the fix is one line plus one test and the first callers (CAP-017, CAP-033) would otherwise inherit the condition. CAP-057 stays In Security/NFR. Engineer subtask cap-057-f1 (grugops-software-engineer-mid) on grugops/ticket-to-pr-CAP-057: return an exact-size copy and add a test that the backing store equals the data length; then Security/NFR confirms F1 closed (cap-057-sec2). R2-R4 stay as accepted risks for the owner at accept.
