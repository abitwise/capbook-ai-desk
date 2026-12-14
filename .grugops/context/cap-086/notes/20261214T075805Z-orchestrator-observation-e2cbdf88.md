---
id: 20261214T075805Z-orchestrator-observation-e2cbdf88
kind: observation
by: orchestrator
at: 2026-12-14T07:58:05Z
verified_by: 
confidence: high
refs:
  - CAP-086
  - grugops/integration-batch-47
  - d6361379
supersedes: 
seal: sha256:19c30186f4612e539f0c2a363ada5b385b18d2b0ba8c74ee8717cd1cab5ba6b1
---

Integration batch 47 opened: branch grugops/integration-batch-47 in /tmp/capdesk-b47, cut from main f77493e4 (planning fast-forward done before the batch opened), with grugops/qe-CAP-086 e79ff211 merged clean at 44a7596e (auto-merged docs/commands.md and src/core/book/writer.ts); npm ci done. Planning fast-forwards to main now wait until the batch closes. Gate: a background script waits for the overnight candidate chain (CAP-145 gate, ends about 09:05Z) to exit, then runs CAP-145's run-heap.test.ts alone under the lock, then gate.sh b47r1 and b47r2 sequentially (each takes the lock itself). Output: /tmp/claude-1000/s/316987055407/scratchpad/lockchain/next.out. CAP-128 can join only if the owner accepts it before the batch gate starts; otherwise it goes in batch 48.
