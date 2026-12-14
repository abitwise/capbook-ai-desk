---
id: 20261214T090619Z-orchestrator-decision-7cc899e6
kind: decision
by: orchestrator
at: 2026-12-14T09:06:19Z
verified_by: 
confidence: high
refs:
  - CAP-030
  - cap030-tl
  - 483796b2
  - CAP-023
supersedes: 
seal: sha256:a9d94d226a73ef8ce0193fab017c8adbc8da566c9efe797d955aa5d2eb00eb94
---

Routing cap030-tl -> grugops-tech-lead: score and plan CAP-030 (render computed blocks for the M0 kinds) now, so development can start the moment CAP-023 merges. CAP-023 is In UAT at QE 27fc430f / product baa7e488 (not merged; owner answer, E-1..E-5 and the R-023-1 heap probe pending); plan against that branch's code for the concentration block and name what changes if CAP-023 changes before merge. Inputs: BA c8b99993, Architect 483796b2 (ADR-0033 render data and verify modes), ticket Dependencies (CAP-026 either order for the escape functions; CAP-003 related only). Deliver level, sum, files, tests, E-lines, lock-run list, base branch rule (cut from main after CAP-023 merges). Column: stays Ready until CAP-023 merges, then Ready for Dev. Read-only on code; stage only own paths; leave queue files to the Orchestrator.
