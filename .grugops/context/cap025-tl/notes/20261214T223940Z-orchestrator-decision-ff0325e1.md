---
id: 20261214T223940Z-orchestrator-decision-ff0325e1
kind: decision
by: orchestrator
at: 2026-12-14T22:39:40Z
verified_by: 
confidence: high
refs:
  - CAP-025
  - CAP-145
  - S24-1
  - S24-2
  - ADR-0030
supersedes: 
seal: sha256:7cf29a9883f65039feca2a2fb9fddf63b61995f32f5e18f1dce5a06e10c21ad1
---

Route the Tech Lead to score and plan CAP-025 (run lifecycle: one open run, abandon and finish outcome; M, P1, in Ready). Its only build dependency, CAP-145 (shared open-run check, RUN_NOT_OPEN, run-manifest writer self-check S24-1), merged into local main in batch 48 (39210dba; hosted CI pending). S24-2 binds this ticket; the Orchestrator enforces S24-1 at dispatch. Plan against current local main.
