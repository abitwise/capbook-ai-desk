---
id: 20261208T143224Z-orchestrator-decision-6abf196c
kind: decision
by: orchestrator
at: 2026-12-08T14:32:24.745Z
verified_by: 
confidence: high
refs:
  - CAP-129
  - E-1
  - E-2
  - E-3
  - d3746247
supersedes: 
seal: sha256:6666bbc9fb08d524154cfa11676fb75a30973e77122ece3e5dac16fe981c39bc
---

Owner sign-off by name, recorded verbatim by the Orchestrator on 2026-12-08: "sign O-11 and E-1..E-3 - Olger".

Olger Oeselg signs CAP-129 existing-test edits E-1 (test/core/book/cap009-qe-scan-passthrough.test.ts :110 comment, :111 and :127 toBe(3) -> toBe(1)), E-2 (test/core/book/cap009-cap082.test.ts: open-fault map and openSync wrapper, resets, title "locate" -> "open", open faults on s1/s2, :198 toBe(3) -> toBe(1)) and E-3 (test/cli/cap008-doctor-qe.test.ts: swapAtOpen hook and reset, armSwap `when` parameter, :185 :187 :203 :218 :243 to the open swap) at candidate fbfede7a, as declared in d3746247 and audited in QE 3d98a893. CAP-129 is clear for integration (accept f3a70209).
