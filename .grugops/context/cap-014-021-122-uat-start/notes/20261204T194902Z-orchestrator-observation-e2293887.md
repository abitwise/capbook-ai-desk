---
id: 20261204T194902Z-orchestrator-observation-e2293887
kind: observation
by: orchestrator
at: 2026-12-04T19:49:02.271Z
verified_by: 
confidence: high
refs:
  - CAP-014
  - CAP-021
  - CAP-121
  - CAP-122
  - CAP-112
  - EPIC-001
  - UAT-CAP-014
  - UAT-CAP-021
  - UAT-CAP-121
  - UAT-CAP-122
supersedes: 
seal: sha256:add39bfad1d9f0efeba53410a32deb37f78dd8b42e57b1a2fa464dc8d38376da
---

Batch 37 hosted acceptance passed on owner-pushed 18da678. GitHub Actions run 47398530766 concluded success on attempt 2. Four passing attempt-1 jobs were retained and Node 24.x/macOS passed on the same-commit retry (job 145295853250); the previously timed-out scan test passed in 3669 ms. Each successful job passed all 8454 in 304 files, no skip guard report, the 28 fixture tests, both CAP-021 criterion-13 child cases, and both CAP-122 test files. Test totals job 145317598463 confirmed all five at 8454. Install evidence: 145270391719 Ubuntu v24.11.0/npm 11.6.1 had exactly the approved min-release-age warning and succeeded. Ubuntu v24.23.0/npm 11.21.3 (145270391678), macOS v24.23.0/npm 11.21.3 (145295853250), Ubuntu v26.14.0/npm 11.21.3 (145270391663), and macOS v26.14.0/npm 11.21.3 (145270391779) installed without that warning. This meets CAP-121 criterion 9 and closes CAP-014, CAP-021, CAP-121 and CAP-122 from In UAT to Done. CAP-112 retains the original transient timeout evidence. https://github.com/abitwise/capbook-ai-desk/actions/runs/47398530766
