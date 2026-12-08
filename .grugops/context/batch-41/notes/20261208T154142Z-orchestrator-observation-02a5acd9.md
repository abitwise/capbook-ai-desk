---
id: 20261208T154142Z-orchestrator-observation-02a5acd9
kind: observation
by: orchestrator
at: 2026-12-08T15:41:42.101Z
verified_by: 
confidence: high
refs:
  - CAP-123
  - CAP-129
  - CAP-130
  - CAP-134
  - batch-41
  - 7154b40d
supersedes: 
seal: sha256:8cd5d9929c78c7857301d9159ecd0da7052900ce5aaaabe157f66a14c012b08b
---

Batch 41 integration gate, Orchestrator, 2026-12-08.

Branch grugops/integration-batch-41 (worktree /tmp/capdesk-batch41) cut from local main c2b08a12; no-ff merges, no conflicts: e0d68220 CAP-130 (0eea5955), 54d528b3 CAP-123 (bda7fcb3), 52112aaf CAP-129 (fbfede7a), 7154b40d CAP-134 (30da8043). npm ci under Node v26.14.0: 0 EBADENGINE. CI-order gate twice under Node v26.14.0:
- b41-1: lint 0, typecheck 0, vitest 937 s 8799/8799 N=0, skip-integrity 0, build 0, licences 0, npm test alone 920 s, all exit 0.
- b41-2: same, vitest 911 s 8799/8799 N=0, npm test 922 s.
8799 = 8770 + 2 (CAP-123) + 27 (CAP-129). Coverage 98.16 / 94.69 / 98.94 / 98.69. ci.yml gates timeout-minutes 75, totals 5.
Local main fast-forwarded to 7154b40d under the owner's acceptances (49065b73, f3a70209, 995bc25d), signatures (fc6ad74f, 6abf196c, 5d183f56) and combined-batch approval. Owner pushes; hosted CI decides CAP-022, CAP-123, CAP-129, CAP-130, CAP-134 (criterion 6: macOS job under 75 min, times recorded; 60-min trigger) and CAP-017's release.
