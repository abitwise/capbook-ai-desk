---
id: 20261213T154500Z-orchestrator-decision-1606978b
kind: decision
by: orchestrator
at: 2026-12-13T15:45:00Z
verified_by: 
confidence: high
refs:
  - CAP-024
  - CAP-039
  - CAP-041
  - CAP-136
  - 20261213T110904Z-ba-pm-decision-7c97a76f
supersedes: 
seal: sha256:0ed832e78caabce7771058d3b320b18b904a225049b7a93e411d9f2b7a611951
---

# Orchestrator: merge-order condition between CAP-136 and CAP-024, CAP-039 and CAP-041

CAP-136 (Ready, P3; BA/PM 7c97a76f) adds the ADR-0016 rule 2 test of every layout name the core creates. Condition, which also applies to CAP-039 and later CAP-041: whichever of CAP-136 and that ticket merges second adds the other's names to the CAP-136 test. That covers `runs/<NNNN>-<workflow>/manifest.yaml` for CAP-024 and the `src/core/adapters` Claude Code file set for CAP-039. The engineer of the second ticket to merge carries this as a task, and the Tech Lead plan checks it at dispatch.
