---
id: 20261206T074145Z-orchestrator-decision-cbaec926
kind: decision
by: orchestrator
at: 2026-12-06T07:41:45.794Z
verified_by: 
confidence: high
refs:
  - CAP-127
  - UAT-CAP-127
  - CAP-126
  - 20261205T223152Z-qe-e2e-observation-55f7a010
  - 20261205T222915Z-software-engineer-observation-bf9cc914
  - 20261205T211350Z-orchestrator-decision-8f71eed0
supersedes: 
seal: sha256:39422bd3e6dee97c9e0c97343167128d97322cfd22d17a56df5b52b2aa70177b
---

Owner Olger replied "1. approve ; 2. b" after seeing the exact diff of candidate 4b50a68ae3ed50d34f7c8797d5751eceeb6cf12a, which is one commit on main 43bc461. (1) He approved O-1, the added check-latest: true line in the totals job's setup-node in .github/workflows/ci.yml, and O-2, the S6 title and exact expected value in test/build/test-totals-ci.test.ts. This is the named acceptance for local integration, following the CAP-124 and CAP-125 pattern. QE passed the candidate in note 55f7a010. (2) He chose option b: CAP-127 waits and ships with CAP-126 in one integration batch, batch 39, after CAP-126's start condition, no earlier than 2026-12-07T19:40:00Z. Under owner practice 8f71eed0, that batch is cut from local main, gated twice, local main is fast-forwarded, and only main is pushed. Criterion 6, the hosted totals job showing check-latest: true and the same node version as both gates jobs, stays open until that push. CAP-127 moves from Ready for UAT to In UAT and stays there until hosted CI passes.
