---
id: 20261214T225340Z-orchestrator-decision-f3953e64
kind: decision
by: orchestrator
at: 2026-12-14T22:53:40Z
verified_by: 
confidence: high
refs:
  - CAP-030
  - ADR-0034
  - ADR-0003
  - d8c74f6e
supersedes: 
seal: sha256:983a5d88249ac1d6916159bdb7470f32500ac9c12f0a7ba1486b290322468adb
---

Route the Architect to confirm the CAP-030 engineer's deviations (note d8c74f6e, context cap030-dev; branch grugops/ticket-to-pr-CAP-030 at 130b89cd): chiefly command/kind order — ADR-0034 decision 2 lists caps before cash-buckets while saying "in ADR-0003 order"; the engineer used ADR-0003's order (weights, drift, cash-buckets, caps). Also confirm the other listed choices (unknownsBody, blank line after tables, weights listing instruments with no sleeve, unruled compute warnings passing through). If ADR-0034 accepted text is wrong, draft the verbatim correction for the owner, do not apply it.
