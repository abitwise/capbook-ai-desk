---
id: 20261205T214352Z-orchestrator-decision-e0ecac9a
kind: decision
by: orchestrator
at: 2026-12-05T21:43:52.857Z
verified_by: 
confidence: high
refs:
  - CAP-125
  - UAT-CAP-125
  - ADR-0016
  - NFR-13
  - 20261204T194618Z-orchestrator-decision-beae948b
  - 20261205T214317Z-qe-e2e-observation-8031adc0
  - 20261205T202743Z-orchestrator-observation-63a9aa2c
  - https://github.com/abitwise/capbook-ai-desk/actions/runs/47569299649
supersedes: 
seal: sha256:bafbc7096c16b1844386423d90d39c3d3735dc37e1931f4167da25ffb03a89c1
---

Close CAP-125 Ready for UAT → In UAT → Done, following the CAP-124 precedent. The named acceptance is owner Olger's sign-off on O-1 through O-5 at 9e35f6a (beae948b). Its condition, two full local runs on that exact SHA, was met (notes 4f9577e3 and 0face96d). The change was merged no-ff into batch 38 as 8aa3317, and the combined head 43bc461 passed the CI-order gate twice (note 63a9aa2c). On the owner's in-session direction, local main was fast-forwarded to 43bc461 and only main was pushed. Hosted run 47569299649 at 43bc4611d232941ede1f7bc7aabaf844192f98f7 succeeded with exactly three jobs. Node 26.x ubuntu and macos each passed 8454 of 8454 tests across 304 files, and the totals job reported "all 2 legs report 8454 tests". QE (note 8031adc0) passed the change after integration. All criteria and O-1 through O-5 match the diff, test blocks are preserved, check-test-totals.mjs, package.json, engines and the lockfile are unchanged, and no Node 24 reference remains in .github. Lean Definition of Done holds, and the merge was owner-directed. Recorded non-blocking items: the totals job lacks check-latest (it ran on a cached 26.13.1, which does not matter for the JSON comparison), and roadmap.md line 47 is out of date. Accepted risk: routine hosted CI no longer covers Node 24, which is the owner's decision under ADR-0016, with Node 24 tested on demand.
