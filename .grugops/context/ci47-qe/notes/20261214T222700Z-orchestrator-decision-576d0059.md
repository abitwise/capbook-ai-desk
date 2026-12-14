---
id: 20261214T222700Z-orchestrator-decision-576d0059
kind: decision
by: orchestrator
at: 2026-12-14T22:27:00Z
verified_by: 
confidence: high
refs:
  - grugops/ticket-to-pr-CI47
  - 56964ba6
  - grugops/qe-CI47
  - c06023dc
supersedes: 
seal: sha256:6553cb2d96c50a6eb6a8324bf10057f45b52dfaaca4422b7adbfb2a0c5b97058
---

ci47-qe PASS_WITH_GAPS (notes f55c0a14, 3fa84365, 139c39f1): 9/9 src retention mutants killed across both cap133 files on Node 26.14 and 26.15; missing natives fail at collection (loud); 7 timeout E-lines (E-3..E-9) follow the CAP-112 rule, injected hangs time out at T. G-1 MEDIUM closed on the QE branch by test/core/positions/ci47-qe-probe-control.test.ts (no further action needed beyond gating it). G-2 LOW (first hosted run with the fix: check 2x real time <= T for E-3, E-5, E-8) and G-3 LOW accepted by the Orchestrator under delegation; G-4, G-5 INFO. Gate retargeted: queue10 (56964ba6) stopped before it started; queue10b gates detached worktree /tmp/capdesk-ci47-gate at QE head c06023dc (fix + control test) after gate-cap153. Merge still needs the owner's signature on CI47 E-1..E-9.
