---
id: 20261205T215654Z-ba-pm-decision-a1aa4fe2
kind: decision
by: ba-pm
at: 2026-12-05T21:56:54.029Z
verified_by: 
confidence: high
refs:
  - CAP-127
  - EPIC-001
  - ADR-0016
  - NFR-13
  - CAP-125
  - CAP-109
  - 20261205T214317Z-qe-e2e-observation-8031adc0
supersedes: 
seal: sha256:461ececa3590341670c1691fa0ac8e08199d1c439a2dac0e1f86f4f94fcd890d
---

CAP-127 cut in Ready (DoR PASS): the CI test totals job's setup-node gains check-latest: true, beside node-version "26.x", so it resolves the latest Node 26 as the gates legs do (ADR-0016). Size XS, priority P3, EPIC-001, no feature. Evidence: QE note 20261205T214317Z-qe-e2e-observation-8031adc0 gap (1); hosted run 47569299649 log on 43bc461: both gates jobs check-latest true, downloaded 26.14.0, node v26.14.0; test totals check-latest false, found in cache 26.13.1, node v26.13.1. On main 43bc461 only test/build/test-totals-ci.test.ts asserts the totals setup-node: CAP-109 S6 (lines 164-167) pins its with as exactly {"node-version":"26.x"}; that value becomes {"node-version":"26.x","check-latest":true}. test/ci/workflow.test.ts and test/ci/workflow-hardening.test.ts read the gates job only; test-totals.test.ts and test-totals-qe.test.ts read the matrix legs only; all unchanged. Scope: two files, one workflow line and one assertion value; no change to scripts/check-test-totals.mjs, package.json, engines or the matrix. Owner items O-1 (workflow line) and O-2 (S6 value), signed on the exact diff before integration as for CAP-125; requested by the owner 2026-12-05 as relayed by the Orchestrator. Security/NFR lane not triggered. 6 criteria: 1 added workflow line with parsed with values, red-first S6 then green, S6 kills removal and false, two-file diff with 13 blocks kept, full gates with total equal to base (8,454), and hosted acceptance after the owner's push: all three jobs success, totals log prints check-latest: true and its node: version equals both legs' in the same run. Independent of CAP-126; both can share one batch.
