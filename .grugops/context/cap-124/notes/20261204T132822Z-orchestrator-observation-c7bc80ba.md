---
id: 20261204T132822Z-orchestrator-observation-c7bc80ba
kind: observation
by: orchestrator
at: 2026-12-04T13:28:22.897Z
verified_by: 
confidence: high
refs:
  - CAP-124
  - UAT-124
supersedes: 
seal: sha256:ba9228dd57fa26d0b436c59bf94e87acd514c4f0a2886c194056120d4598c917
---

Hosted acceptance passed after Olger pushed main at 51a16c4. GitHub Actions run 47337015073 concluded success on all five matrix legs plus test totals. All five job logs show 296 test files and 8358 passed tests; the comparison reported all five legs at 8358. Pinned Node 24.11.0 / Ubuntu passed read-memory.test.ts (179 ms). Both macOS jobs passed all 15 doctor-seam tests. On Node 24.x / macOS, the two install cases took 5259 ms and 5228 ms. Node/npm: Ubuntu 24.11.0 / 11.6.1, Ubuntu and macOS 24.23.0 / 11.21.3, Ubuntu and macOS 26.14.0 / 11.21.3. Accept and close CAP-124 with owner approval 189eb218, local merge record 1eb20fa0, and push-triggered CI evidence https://github.com/abitwise/capbook-ai-desk/actions/runs/47337015073.
