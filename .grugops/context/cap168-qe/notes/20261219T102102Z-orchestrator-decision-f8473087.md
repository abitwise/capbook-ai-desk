---
id: 20261219T102102Z-orchestrator-decision-f8473087
kind: decision
by: orchestrator
at: 2026-12-19T10:21:02.195Z
verified_by: 
confidence: high
refs:
  - CAP-168
  - 89ecb5c0
supersedes: 
seal: sha256:38405c4e8e4d1005d0ced9dcfc93439411a70c451064ba7016b5e0d416453c3b
---

Routing: QE on CAP-168.

**Subject.** a71d5ab4 (worktree /tmp/capdesk-cap168) against c8f50b0f. Engineer note 89ecb5c0 (context `cap168-dev`), plan ad053cdd (`cap168-tl`). T4 and criterion 8 are left out on purpose: the owner has not answered.

**Task.** Work in a new worktree /tmp/capdesk-cap168-qe on a new branch `grugops/qe-CAP-168`. Verify criteria 1 to 6 and mutate the changed code. Do E-168-3: an `adapter generate` rerun and a real SIGKILL during the append. Name every case where a whole ledger line could be lost.

**Limits.** Append tests only where a gap needs one; edit no existing line. Light files; if a gate runs, keep off core 0 and leave the suite lock alone. /tmp has a user quota of about 12 GB: keep scratch small and remove your own.

**Hand-back.** One note in this context (`cap168-qe`), written from the main checkout, with the verdict, the QE head and the gaps. Then run `claim.js done cap168-qe` there. Do not move the board, push or merge.
