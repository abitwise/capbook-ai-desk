---
id: 20261213T151000Z-orchestrator-decision-5fc66696
kind: decision
by: orchestrator
at: 2026-12-13T15:10:00Z
verified_by: 
confidence: high
refs:
  - CAP-023
  - CAP-128
  - 20261213T105721Z-architect-design-decision-2abdd2f9
  - 20261213T110201Z-ba-pm-decision-378e9c46
supersedes: 
seal: sha256:0f3c270efcc5e081379dd06ff5254cae02175afc07728fc5d391255241c4e97d
---

# Orchestrator: dispatch condition for CAP-023 from the CAP-128 R1 ruling

CAP-128 was ruled R1 (Architect 2abdd2f9; BA/PM fold 378e9c46): `readMaster` will refuse a master that repeats an id. CAP-023's plan does not change, because `readHeldInstruments` passes the refusal through. Condition for the CAP-023 engineer: add no test that pins which entry wins on a repeated instrument id. The two tickets can merge in either order. The engineer reads this note at dispatch.
